-- Tillfälliga möten och inbjudningar till scener (E1.5), referat efter scener, och sanktioner i
-- spelledarens verktyg (E1.13). join_scene går nu in under den aktiva personan och prövar tillträde.

-- =====================================================================
-- Tillfälliga möten
-- =====================================================================

alter table public.place add column closes_at timestamptz,
                         add column host_character_id uuid references public.character (id);
alter table public.event add column kind text not null default 'event' check (kind in ('event', 'meeting'));
alter table public.event_rsvp add column note text not null default '',
                              add column proposed_at timestamptz;
alter table public.event_rsvp drop constraint if exists event_rsvp_status_check;
alter table public.event_rsvp add constraint event_rsvp_status_check
  check (status in ('yes', 'maybe', 'no', 'proxy', 'propose'));

create table public.scene_invite (
  place_id uuid not null references public.place (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  from_persona_id uuid not null references public.persona (id),
  expires_at timestamptz not null,
  primary key (place_id, character_id)
);
alter table public.scene_invite enable row level security;
revoke all on public.scene_invite from anon, authenticated;

-- Får rollpersonen gå in på platsen? Offentliga platser är öppna; ett privat möte bara för värd och gäster.
create or replace function public.can_enter_place(p_character uuid, p_place uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.place pl join public.character c on c.id = p_character and c.chronicle_id = pl.chronicle_id
     where pl.id = p_place and (pl.closes_at is null or pl.closes_at > now())
       and (pl.visibility = 'public'
            or pl.host_character_id = p_character
            or exists (select 1 from public.event e
                         left join public.event_invite i on i.event_id = e.id and i.character_id = p_character
                        where e.place_id = pl.id and e.kind = 'meeting' and e.cancelled_at is null
                          and (e.visibility = 'public' or e.host_character_id = p_character or i.character_id is not null))
            or exists (select 1 from public.scene_invite si where si.place_id = pl.id and si.character_id = p_character
                         and si.expires_at > now())));
$$;

-- Ett möte på en befintlig plats eller på en plats som bara finns för mötet, till exempel taket över garaget.
create or replace function public.create_meeting(
  p_character uuid, p_title text, p_description text, p_place uuid, p_new_place text, p_mood text,
  p_starts timestamptz, p_hours integer, p_visibility text, p_invite uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_persona uuid;
  v_place uuid := p_place;
  v_event uuid;
  v_ev bigint;
  t uuid;
  v_char uuid;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_persona := public.active_persona(p_character);
  if p_starts < now() - interval '5 minutes' or p_hours not between 1 and 12 or p_visibility not in ('public', 'invite') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if v_place is null then
    if p_new_place is null or length(p_new_place) not between 2 and 60 then
      raise exception 'INVALID' using errcode = 'P0001';
    end if;
    insert into public.place (chronicle_id, slug, name, kind, visibility, mood, rules, closes_at, host_character_id)
    values (v_chronicle, 'mote-' || replace(public.uuid_v7()::text, '-', ''), p_new_place, 'temporary',
            case when p_visibility = 'public' then 'public' else 'hidden' end, coalesce(p_mood, ''),
            '{"fredat": false, "tilltrade": "gäster"}', p_starts + make_interval(hours => p_hours), p_character)
    returning id into v_place;
  elsif not public.can_enter_place(p_character, v_place) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.event (chronicle_id, host_character_id, host_persona_id, place_id, title, description, starts_at,
                            ends_at, visibility, kind)
  values (v_chronicle, p_character, v_persona, v_place, p_title, coalesce(p_description, ''), p_starts,
          p_starts + make_interval(hours => p_hours), p_visibility, 'meeting')
  returning id into v_event;
  insert into public.event_rsvp (event_id, character_id, status) values (v_event, p_character, 'yes');
  v_ev := public.new_event(v_chronicle, 'meeting.invited', 'event', v_event, '{}', jsonb_build_object('personaId', v_persona));
  foreach t in array coalesce(p_invite, '{}') loop
    select p.character_id into v_char from public.persona p
      join public.recognition r on r.persona_id = p.id and r.observer_character_id = p_character and r.name_known
     where p.id = t;
    if v_char is not null and v_char <> p_character then
      insert into public.event_invite (event_id, character_id) values (v_event, v_char) on conflict do nothing;
      perform public.emit(v_ev, v_char, null, 'event.invited',
                          jsonb_build_object('host', v_persona, 'title', p_title, 'starts_at', p_starts, 'meeting', true),
                          array[v_persona], 'inbox');
    end if;
  end loop;
  return jsonb_build_object('event_id', v_event, 'place_id', v_place);
end;
$$;

-- Svar på en inbjudan: komma, kanske, inte, skicka ombud eller föreslå en annan tid.
create or replace function public.rsvp_event(p_character uuid, p_event uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.rsvp_event_full(p_character, p_event, p_status, '', null);
end;
$$;

create or replace function public.rsvp_event_full(
  p_character uuid, p_event uuid, p_status text, p_note text, p_proposed timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.event;
  v_persona uuid;
  v_ev bigint;
begin
  select * into e from public.event where id = p_event and cancelled_at is null;
  if e.id is null or not (e.visibility = 'public' or e.host_character_id = p_character
                          or exists (select 1 from public.event_invite i where i.event_id = e.id
                                       and i.character_id = p_character)) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.event_rsvp (event_id, character_id, status, note, proposed_at)
  values (p_event, p_character, p_status, coalesce(p_note, ''), p_proposed)
  on conflict (event_id, character_id) do update
    set status = excluded.status, note = excluded.note, proposed_at = excluded.proposed_at, updated_at = now();
  if p_status in ('propose', 'proxy') and e.host_character_id <> p_character then
    v_persona := public.active_persona(p_character);
    v_ev := public.new_event(e.chronicle_id, 'event.rsvp', 'event', p_event, jsonb_build_object('status', p_status),
                             jsonb_build_object('personaId', v_persona));
    perform public.emit(v_ev, e.host_character_id, null, 'event.answer',
                        jsonb_build_object('from', v_persona, 'title', e.title, 'status', p_status,
                                           'note', coalesce(p_note, ''), 'proposed_at', p_proposed),
                        array[v_persona], 'inbox');
  end if;
end;
$$;

-- Kalendern med möten: platsens id följer med, så att gästen kan gå dit.
drop function public.calendar(uuid);
create function public.calendar(p_character uuid)
returns table (id uuid, title text, description text, starts_at timestamptz, ends_at timestamptz, place_id uuid,
               place text, host text, visibility text, going integer, maybe integer, my_status text, is_host boolean,
               kind text, answers jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.title, e.description, e.starts_at, e.ends_at, e.place_id, pl.name,
         public.persona_label(p_character, e.host_persona_id), e.visibility,
         case when e.visibility = 'public' then (select count(*)::int from public.event_rsvp r where r.event_id = e.id and r.status = 'yes') end,
         case when e.visibility = 'public' then (select count(*)::int from public.event_rsvp r where r.event_id = e.id and r.status = 'maybe') end,
         (select r.status from public.event_rsvp r where r.event_id = e.id and r.character_id = p_character),
         e.host_character_id = p_character,
         e.kind,
         -- Värden ser gästernas svar, under de namn hon känner.
         case when e.host_character_id = p_character then coalesce((
           select jsonb_agg(jsonb_build_object('who', public.persona_label(p_character, public.active_persona(r.character_id)),
                                               'status', r.status, 'note', r.note, 'proposed_at', r.proposed_at))
             from public.event_rsvp r where r.event_id = e.id and r.character_id <> p_character), '[]') end
    from public.event e
    join public.place pl on pl.id = e.place_id
    join public.character c on c.id = p_character and c.chronicle_id = e.chronicle_id
   where public.owns_character(p_character) and e.cancelled_at is null and e.ends_at > now()
     and e.starts_at < now() + interval '30 days'
     and (e.visibility = 'public' or e.host_character_id = p_character
          or exists (select 1 from public.event_invite i where i.event_id = e.id and i.character_id = p_character))
   order by e.starts_at;
$$;

-- Bjud in någon man känner till den plats där man är. Hon får veta var, för att man själv valt att säga det.
create or replace function public.invite_to_scene(p_character uuid, p_scene uuid, p_persona uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_place public.place;
  v_me uuid;
  v_ev bigint;
begin
  select sp.persona_id into v_me from public.scene_participant sp
   where sp.scene_id = p_scene and sp.character_id = p_character and sp.left_at is null;
  if v_me is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character and persona_id = p_persona
                  and name_known) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_to from public.persona where id = p_persona and retired_at is null;
  select pl.* into v_place from public.scene s join public.place pl on pl.id = s.place_id where s.id = p_scene;
  if v_to is null or v_to = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.scene_invite (place_id, character_id, from_persona_id, expires_at)
  values (v_place.id, v_to, v_me, now() + interval '3 hours')
  on conflict (place_id, character_id) do update set from_persona_id = excluded.from_persona_id,
                                                     expires_at = excluded.expires_at;
  v_ev := public.new_event(v_place.chronicle_id, 'scene.invited', 'scene', p_scene, '{}',
                           jsonb_build_object('personaId', v_me));
  perform public.emit(v_ev, v_to, null, 'scene.invited',
                      jsonb_build_object('from', v_me, 'place', v_place.name, 'place_id', v_place.id), array[v_me],
                      'inbox');
end;
$$;

-- Platser som rollpersonen har tillträde till men som inte är offentliga: möten och inbjudningar.
create or replace function public.my_private_places(p_character uuid)
returns table (id uuid, slug text, name text, kind text, is_elysium boolean, mood text, rules jsonb, closes_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select pl.id, pl.slug, pl.name, pl.kind, pl.is_elysium, pl.mood, pl.rules, pl.closes_at
    from public.place pl
   where pl.visibility <> 'public' and public.owns_character(p_character)
     and public.can_enter_place(p_character, pl.id)
   order by pl.name;
$$;

-- =====================================================================
-- Scenen: aktiv persona, tillträde och igenkänning
-- =====================================================================

create or replace function public.join_scene(p_character uuid, p_place uuid, p_hidden boolean default false)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_place public.place;
  v_scene uuid;
  v_persona uuid;
  v_event bigint;
  v_others uuid[];
  r record;
begin
  select * into v_char from public.character where id = p_character for update;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into v_place from public.place where id = p_place and chronicle_id = v_char.chronicle_id;
  -- Ett privat möte finns inte för den som inte är bjuden.
  if v_place.id is null or not public.can_enter_place(p_character, p_place) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_hidden and public.discipline_level(p_character, 'obfuscate') < 2 then
    raise exception 'REQUIREMENT' using errcode = 'P0001';
  end if;
  v_persona := public.active_persona(p_character);

  for r in select sp.scene_id from public.scene_participant sp
            where sp.character_id = p_character and sp.left_at is null loop
    perform public.leave_scene(p_character, r.scene_id);
  end loop;

  select id into v_scene from public.scene
   where place_id = p_place and status = 'open' and room_id is null
   order by created_at desc limit 1
   for update;
  if v_scene is null then
    insert into public.scene (chronicle_id, place_id, pace, host_persona_id)
    values (v_char.chronicle_id, p_place, 'live', v_persona)
    returning id into v_scene;
  end if;

  if v_char.account_id is not null and exists (
       select 1 from public.active_participants(v_scene) ap
         join public.character c on c.id = ap.character_id
        where c.account_id = v_char.account_id) then
    raise exception 'SAME_ACCOUNT_IN_SCENE' using errcode = 'P0001';
  end if;

  insert into public.scene_participant (scene_id, character_id, persona_id, hidden_level)
  values (v_scene, p_character, v_persona, case when p_hidden then 2 else 0 end);

  v_event := public.new_event(v_char.chronicle_id, 'scene.joined', 'scene', v_scene,
                              jsonb_build_object('hidden', p_hidden), jsonb_build_object('personaId', v_persona));

  v_others := '{}';
  for r in select * from public.active_participants(v_scene) where character_id <> p_character loop
    if public.perceives(p_character, v_scene, r.character_id) then
      perform public.raise_recognition(p_character, r.persona_id, 1::smallint, true, false);
      v_others := v_others || r.persona_id;
    end if;
    if not p_hidden then
      perform public.raise_recognition(r.character_id, v_persona, 1::smallint, true, false);
      perform public.emit(v_event, r.character_id, v_scene, 'scene.arrived', jsonb_build_object('persona_id', v_persona),
                          array[v_persona]);
    end if;
  end loop;

  delete from public.scene_invite where place_id = p_place and character_id = p_character;
  perform public.emit(v_event, p_character, v_scene, 'scene.you_entered',
                      jsonb_build_object('place', v_place.name, 'mood', v_place.mood, 'present', to_jsonb(v_others),
                                         'hidden', p_hidden),
                      v_others);
  return v_scene;
end;
$$;

-- =====================================================================
-- Referat
-- =====================================================================

create table public.scene_summary (
  id uuid primary key default public.uuid_v7(),
  scene_id uuid not null references public.scene (id) on delete cascade,
  character_id uuid not null references public.character (id),
  persona_id uuid not null references public.persona (id),
  body text not null check (length(body) between 10 and 4000),
  created_at timestamptz not null default now()
);
alter table public.scene_summary enable row level security;
revoke all on public.scene_summary from anon, authenticated;

-- Ett referat går till dem som var med i scenen och visar den identitet som syntes då.
create or replace function public.write_summary(p_character uuid, p_scene uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_id uuid;
  v_chronicle uuid;
  v_place text;
  v_ev bigint;
  r record;
begin
  select sp.persona_id into v_persona from public.scene_participant sp
   where sp.scene_id = p_scene and sp.character_id = p_character and sp.hidden_level = 0
   order by sp.joined_at desc limit 1;
  if v_persona is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select s.chronicle_id, pl.name into v_chronicle, v_place from public.scene s join public.place pl on pl.id = s.place_id
   where s.id = p_scene;
  insert into public.scene_summary (scene_id, character_id, persona_id, body) values (p_scene, p_character, v_persona, p_body)
  returning id into v_id;
  v_ev := public.new_event(v_chronicle, 'scene.summary', 'scene', p_scene, jsonb_build_object('summary', v_id),
                           jsonb_build_object('personaId', v_persona));
  for r in select distinct sp.character_id from public.scene_participant sp
            where sp.scene_id = p_scene loop
    perform public.emit(v_ev, r.character_id, null, 'scene.summary',
                        jsonb_build_object('author', v_persona, 'place', v_place, 'body', p_body), array[v_persona], 'feed');
  end loop;
  return v_id;
end;
$$;

-- Scener rollpersonen nyss var med i, för att kunna skriva ett referat.
create or replace function public.recent_scenes(p_character uuid)
returns table (scene_id uuid, place text, left_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select sp.scene_id, pl.name, max(coalesce(sp.left_at, now()))
    from public.scene_participant sp
    join public.scene s on s.id = sp.scene_id
    join public.place pl on pl.id = s.place_id
   where sp.character_id = p_character and public.owns_character(p_character)
     and coalesce(sp.left_at, now()) > now() - interval '2 days'
   group by sp.scene_id, pl.name
   order by 3 desc
   limit 10;
$$;

-- Möten som stängt: scenen avslutas och värden påminns om referatet.
create or replace function public.close_meetings()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  p record;
  n integer := 0;
  v_ev bigint;
begin
  for r in select s.id as scene_id, s.chronicle_id, pl.name, pl.host_character_id
             from public.scene s join public.place pl on pl.id = s.place_id
            where s.status = 'open' and pl.closes_at is not null and pl.closes_at <= now() for update of s skip locked loop
    for p in select character_id from public.scene_participant where scene_id = r.scene_id and left_at is null loop
      perform public.leave_scene(p.character_id, r.scene_id);
    end loop;
    update public.scene set status = 'closed', closed_at = now() where id = r.scene_id;
    if r.host_character_id is not null then
      v_ev := public.new_event(r.chronicle_id, 'meeting.closed', 'scene', r.scene_id, '{}',
                               jsonb_build_object('system', 'meeting'));
      perform public.emit(v_ev, r.host_character_id, null, 'meeting.closed', jsonb_build_object('place', r.name), '{}',
                          'notice');
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Sanktioner
-- =====================================================================

create table public.sanction (
  id uuid primary key default public.uuid_v7(),
  account_id uuid not null references public.account (id) on delete cascade,
  kind text not null check (kind in ('warning', 'suspension', 'ban')),
  reason text not null check (length(reason) between 3 and 1000),
  until timestamptz,
  created_by uuid not null references public.account (id),
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid references public.account (id),
  check (kind <> 'suspension' or until is not null)
);
alter table public.sanction enable row level security;
-- Spelaren ser sina egna sanktioner, aldrig vem i spelledningen som gav dem.
revoke all on public.sanction from anon, authenticated;

create or replace function public.account_blocked(p_account uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select case when bool_or(kind = 'ban') then 'infinity'::timestamptz else max(until) end
    from public.sanction
   where account_id = p_account and lifted_at is null and kind in ('suspension', 'ban')
     and (kind = 'ban' or until > now());
$$;

create or replace function public.my_sanctions()
returns table (kind text, reason text, until timestamptz, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select kind, reason, until, created_at from public.sanction
   where account_id = auth.uid() and lifted_at is null and (until is null or until > now())
   order by created_at desc;
$$;

-- =====================================================================
-- Tiden: nattbyte, kapitelskifte och mötena
-- =====================================================================

create or replace function public.advance_time_all()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  v := public.advance_time();
  return v || jsonb_build_object('meetings', public.close_meetings());
end;
$$;

do $$
begin
  -- Samma namn ersätter det tidigare jobbet.
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('advance-time', '*/5 * * * *', 'select public.advance_time_all()');
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.can_enter_place(uuid, uuid)',
    'public.create_meeting(uuid, text, text, uuid, text, text, timestamptz, integer, text, uuid[])',
    'public.rsvp_event(uuid, uuid, text)',
    'public.rsvp_event_full(uuid, uuid, text, text, timestamptz)',
    'public.invite_to_scene(uuid, uuid, uuid)',
    'public.join_scene(uuid, uuid, boolean)',
    'public.write_summary(uuid, uuid, text)',
    'public.close_meetings()',
    'public.account_blocked(uuid)',
    'public.advance_time_all()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.calendar(uuid)', 'public.my_private_places(uuid)', 'public.recent_scenes(uuid)',
                           'public.my_sanctions()'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
