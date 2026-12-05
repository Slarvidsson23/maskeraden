-- Hovet (ämbeten, mandat, påbud, presentation och gästpass), spelledarens verktyg
-- (bifigurer, insyn, bedömningskö, anmälningar) och perception (Obfuscate och Auspex).

-- =====================================================================
-- Bifigurer
-- =====================================================================

alter table public.character alter column account_id drop not null;
alter table public.character add column is_npc boolean not null default false;
alter table public.character add constraint character_owner check (is_npc or account_id is not null);

-- =====================================================================
-- Ställning vid hovet
-- =====================================================================

alter table public.character
  add column court_standing text not null default 'newcomer'
    check (court_standing in ('newcomer', 'guest', 'recognized', 'denied')),
  add column guest_until timestamptz;

create table public.office (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  kind text not null check (kind in ('prince', 'seneschal', 'primogen', 'harpy', 'sheriff', 'keeper')),
  name text not null,
  piece text not null default '',
  scope_clan text,
  sort smallint not null default 0
);
create unique index office_once on public.office (chronicle_id, kind, coalesce(scope_clan, ''));

create table public.mandate (
  id uuid primary key default public.uuid_v7(),
  office_id uuid not null references public.office (id),
  holder_character_id uuid not null references public.character (id),
  holder_persona_id uuid not null references public.persona (id),
  valid_from timestamptz not null default now(),
  revoked_at timestamptz
);
-- Exakt ett verkställande mandat åt gången per ämbete.
create unique index mandate_one_active on public.mandate (office_id) where revoked_at is null;

create table public.edict (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  issuer_label text not null,
  title text not null check (length(title) between 3 and 120),
  body text not null check (length(body) between 3 and 4000),
  effective_from timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.court_case (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  kind text not null default 'presentation' check (kind in ('presentation')),
  subject_character_id uuid not null references public.character (id),
  subject_persona_id uuid not null references public.persona (id),
  claim jsonb not null default '{}',
  status text not null default 'open' check (status in ('open', 'recognized', 'conditions', 'denied', 'withdrawn')),
  decision text,
  decided_by_label text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index court_case_one_open on public.court_case (subject_character_id, kind) where status = 'open';

alter table public.office enable row level security;
alter table public.mandate enable row level security;
alter table public.edict enable row level security;
alter table public.court_case enable row level security;

-- Ämbetena är offentliga. Mandaten (med rollperson-id) läses bara via court_board().
create policy office_read on public.office for select to authenticated using (true);
-- Gällande påbud är offentliga.
create policy edict_read on public.edict for select to authenticated
  using (revoked_at is null and effective_from <= now());
revoke insert, update, delete on public.office, public.mandate, public.edict, public.court_case from anon, authenticated;
revoke select on public.mandate, public.court_case from anon, authenticated;

-- Har rollpersonen ett av ämbetena?
create or replace function public.holds_office(p_character uuid, p_kinds text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mandate m join public.office o on o.id = m.office_id
     where m.holder_character_id = p_character and m.revoked_at is null and o.kind = any (p_kinds)
  );
$$;

-- Hovets bräde: ämbeten och kända innehavare, som personas. Inga rollperson-id.
create or replace function public.court_board()
returns table (office_id uuid, kind text, name text, piece text, scope_clan text, holder_persona_id uuid,
               holder_name text, holder_epithet text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.kind, o.name, o.piece, o.scope_clan, p.id, p.display_name, p.epithet
  from public.office o
  left join public.mandate m on m.office_id = o.id and m.revoked_at is null
  left join public.persona p on p.id = m.holder_persona_id
  where auth.uid() is not null
  order by o.sort, o.name;
$$;

-- Rollpersonens egen ställning och ämbeten.
create or replace function public.my_court(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then jsonb_build_object(
    'standing', c.court_standing,
    'guest_until', c.guest_until,
    'offices', coalesce((select jsonb_agg(o.kind) from public.mandate m join public.office o on o.id = m.office_id
                          where m.holder_character_id = c.id and m.revoked_at is null), '[]'),
    'case', (select jsonb_build_object('id', cc.id, 'status', cc.status, 'decision', cc.decision,
                                       'decided_by', cc.decided_by_label, 'created_at', cc.created_at)
               from public.court_case cc where cc.subject_character_id = c.id
              order by cc.created_at desc limit 1)
  ) end
  from public.character c where c.id = p_character;
$$;

-- Ärenden som en furste eller seneschal kan avgöra. Visar personan som presenterat sig, inte rollpersonen.
create or replace function public.court_inbox(p_character uuid)
returns table (case_id uuid, persona_id uuid, name text, short_desc text, claim jsonb, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select cc.id, p.id, p.display_name, p.short_desc, cc.claim, cc.created_at
  from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
  where cc.status = 'open'
    and public.owns_character(p_character)
    and public.holds_office(p_character, array['prince', 'seneschal'])
  order by cc.created_at;
$$;

-- Begär presentation vid hovet. Nykomlingen får gästpass i tre nätter under tiden.
create or replace function public.request_presentation(p_character uuid, p_claim jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_persona uuid;
  v_case uuid;
  v_event bigint;
  r record;
begin
  select * into v_char from public.character where id = p_character for update;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_char.court_standing = 'recognized' then
    raise exception 'ALREADY_RECOGNIZED' using errcode = 'P0001';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  insert into public.court_case (chronicle_id, subject_character_id, subject_persona_id, claim)
  values (v_char.chronicle_id, p_character, v_persona, p_claim)
  returning id into v_case;
  update public.character set court_standing = 'guest', guest_until = now() + interval '3 days'
   where id = p_character and court_standing in ('newcomer', 'guest');

  v_event := public.new_event(v_char.chronicle_id, 'court.presentation_requested', 'court_case', v_case,
                              jsonb_build_object('persona', v_persona), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'court.guest_pass',
                      jsonb_build_object('nights', 3), '{}', 'feed');
  -- Furste och seneschal (spelare med mandat) får veta att någon väntar.
  for r in select distinct m.holder_character_id from public.mandate m join public.office o on o.id = m.office_id
            join public.character c on c.id = m.holder_character_id
           where m.revoked_at is null and o.kind in ('prince', 'seneschal') and not c.is_npc loop
    perform public.emit(v_event, r.holder_character_id, null, 'court.presentation_waiting',
                        jsonb_build_object('persona_id', v_persona), array[v_persona], 'notice');
  end loop;
  return v_case;
end;
$$;

-- Avgör en presentation. p_by_label är den persona eller det ämbete som beslutar, så som det visas.
create or replace function public.decide_presentation(p_case uuid, p_decision text, p_note text, p_by_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_case public.court_case;
  v_event bigint;
begin
  if p_decision not in ('recognized', 'conditions', 'denied') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into v_case from public.court_case where id = p_case for update;
  if v_case.id is null or v_case.status <> 'open' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.court_case set status = p_decision, decision = p_note, decided_by_label = p_by_label, decided_at = now()
   where id = p_case;
  update public.character
     set court_standing = case p_decision when 'denied' then 'denied' else 'recognized' end,
         guest_until = case p_decision when 'denied' then now() + interval '1 day' else null end
   where id = v_case.subject_character_id;
  v_event := public.new_event(v_case.chronicle_id, 'court.presentation_decided', 'court_case', p_case,
                              jsonb_build_object('decision', p_decision), jsonb_build_object('label', p_by_label));
  perform public.emit(v_event, v_case.subject_character_id, null, 'court.decided',
                      jsonb_build_object('decision', p_decision, 'note', p_note, 'by', p_by_label), '{}', 'notice');
end;
$$;

-- =====================================================================
-- Spelledning: bedömningskö och anmälningar
-- =====================================================================

create table public.report (
  id uuid primary key default public.uuid_v7(),
  reporter_account_id uuid not null references public.account (id),
  observation_id uuid not null references public.observation (id),
  reason text not null check (length(reason) between 3 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.report enable row level security;
-- Spelaren ser sina egna anmälningar. Ingen annan spelare ser att en anmälan finns.
create policy report_read_own on public.report for select to authenticated using (reporter_account_id = auth.uid());
revoke insert, update, delete on public.report from anon, authenticated;

create table public.staff_resolution (
  kind text not null check (kind in ('humanity', 'trace', 'report')),
  ref_id uuid not null,
  note text not null,
  resolved_by uuid not null,
  resolved_at timestamptz not null default now(),
  primary key (kind, ref_id)
);
alter table public.staff_resolution enable row level security;
revoke all on public.staff_resolution from anon, authenticated;

-- =====================================================================
-- Perception: Obfuscate och Auspex
-- =====================================================================

alter table public.scene_participant
  add column hidden_level smallint not null default 0 check (hidden_level between 0 and 5),
  add column seen_by uuid[] not null default '{}';

-- Den dolda får inte veta vilka rollpersoner som sett igenom henne: seen_by är källdata.
revoke select on public.scene_participant from anon, authenticated;
grant select (scene_id, character_id, persona_id, joined_at, left_at, hidden_level) on public.scene_participant
  to authenticated;

create table game_private.perception_check (
  scene_id uuid not null references public.scene (id) on delete cascade,
  observer_character_id uuid not null references public.character (id) on delete cascade,
  hidden_character_id uuid not null references public.character (id) on delete cascade,
  success boolean not null,
  roll jsonb not null default '{}',
  created_at timestamptz not null default now(),
  primary key (scene_id, observer_character_id, hidden_character_id)
);

-- Uppfattar observatören målet i scenen just nu?
create or replace function public.perceives(p_observer uuid, p_scene uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_observer = p_target or not exists (
    select 1 from public.scene_participant sp
     where sp.scene_id = p_scene and sp.character_id = p_target and sp.left_at is null
       and sp.hidden_level > 0 and not (p_observer = any (sp.seen_by))
  );
$$;

create or replace function public.discipline_level(p_character uuid, p_discipline text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((disciplines ->> p_discipline)::int, 0) from public.character_sheet where character_id = p_character;
$$;

-- Den dolda blir synlig för alla som inte redan såg henne.
create or replace function public.reveal_in_scene(p_character uuid, p_scene uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sp public.scene_participant;
  v_chronicle uuid;
  v_event bigint;
  r record;
begin
  select * into v_sp from public.scene_participant
   where scene_id = p_scene and character_id = p_character and left_at is null for update;
  if v_sp.scene_id is null or v_sp.hidden_level = 0 then
    return;
  end if;
  update public.scene_participant set hidden_level = 0, seen_by = '{}'
   where scene_id = p_scene and character_id = p_character and left_at is null;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'scene.revealed', 'scene', p_scene, '{}',
                              jsonb_build_object('personaId', v_sp.persona_id));
  for r in select * from public.active_participants(p_scene) where character_id <> p_character loop
    if not (r.character_id = any (v_sp.seen_by)) then
      perform public.raise_recognition(r.character_id, v_sp.persona_id, 1::smallint, true, false);
      perform public.emit(v_event, r.character_id, p_scene, 'scene.revealed',
                          jsonb_build_object('persona_id', v_sp.persona_id), array[v_sp.persona_id]);
    end if;
  end loop;
  perform public.emit(v_event, p_character, p_scene, 'scene.you_revealed', '{}', '{}');
end;
$$;

-- Göm sig i en scen. Obfuscate kan inte tas i bruk inför andras ögon: bara när ingen annan ser en.
create or replace function public.hide_in_scene(p_character uuid, p_scene uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_level int := public.discipline_level(p_character, 'obfuscate');
begin
  if v_level < 1 then
    raise exception 'REQUIREMENT' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.scene_participant
                  where scene_id = p_scene and character_id = p_character and left_at is null) then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.active_participants(p_scene) ap
              where ap.character_id <> p_character and public.perceives(ap.character_id, p_scene, p_character)) then
    raise exception 'OBSERVED' using errcode = 'P0001';
  end if;
  update public.scene_participant set hidden_level = least(v_level, 2), seen_by = '{}'
   where scene_id = p_scene and character_id = p_character and left_at is null;
end;
$$;

-- Spara ett upptäcktsprov (regelmotorn har avgjort det). Bara den som lyckas får en observation.
create or replace function public.record_detection(
  p_scene uuid, p_observer uuid, p_hidden uuid, p_success boolean, p_roll jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_chronicle uuid;
  v_event bigint;
begin
  insert into game_private.perception_check (scene_id, observer_character_id, hidden_character_id, success, roll)
  values (p_scene, p_observer, p_hidden, p_success, coalesce(p_roll, '{}'))
  on conflict do nothing;
  if not found or not p_success then
    return;
  end if;
  update public.scene_participant set seen_by = array_append(seen_by, p_observer)
   where scene_id = p_scene and character_id = p_hidden and left_at is null and not (p_observer = any (seen_by))
  returning persona_id into v_persona;
  if v_persona is null then
    return;
  end if;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'perception.noticed', 'scene', p_scene, '{}',
                              jsonb_build_object('characterId', p_observer));
  perform public.raise_recognition(p_observer, v_persona, 1::smallint, true, false);
  perform public.emit(v_event, p_observer, p_scene, 'perception.noticed_hidden',
                      jsonb_build_object('persona_id', v_persona), array[v_persona]);
end;
$$;

-- Par som ska prövas: observatörer med Auspex och dolda deltagare som inte prövats i scenen.
create or replace function public.pending_detections(p_scene uuid)
returns table (observer_character_id uuid, hidden_character_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select o.character_id, h.character_id
  from public.scene_participant o
  join public.scene_participant h on h.scene_id = o.scene_id and h.character_id <> o.character_id
  where o.scene_id = p_scene and o.left_at is null and h.left_at is null and h.hidden_level > 0
    and not (o.character_id = any (h.seen_by))
    and public.discipline_level(o.character_id, 'auspex') > 0
    and not exists (select 1 from game_private.perception_check pc
                     where pc.scene_id = p_scene and pc.observer_character_id = o.character_id
                       and pc.hidden_character_id = h.character_id);
$$;

-- ---------- Scener, nu med perception ----------

drop function public.join_scene(uuid, uuid);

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
  if v_place.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Att gå in dold kräver Obfuscate 2 (Unseen Presence).
  if p_hidden and public.discipline_level(p_character, 'obfuscate') < 2 then
    raise exception 'REQUIREMENT' using errcode = 'P0001';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;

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
    -- Nykomlingen ser de som inte är dolda för henne.
    if public.perceives(p_character, v_scene, r.character_id) then
      perform public.raise_recognition(p_character, r.persona_id, 1::smallint, true, false);
      v_others := v_others || r.persona_id;
    end if;
    -- De andra ser nykomlingen bara om hon inte gick in dold.
    if not p_hidden then
      perform public.raise_recognition(r.character_id, v_persona, 1::smallint, true, false);
      perform public.emit(v_event, r.character_id, v_scene, 'scene.arrived', jsonb_build_object('persona_id', v_persona),
                          array[v_persona]);
    end if;
  end loop;

  perform public.emit(v_event, p_character, v_scene, 'scene.you_entered',
                      jsonb_build_object('place', v_place.name, 'mood', v_place.mood, 'present', to_jsonb(v_others),
                                         'hidden', p_hidden),
                      v_others);
  return v_scene;
end;
$$;

create or replace function public.leave_scene(p_character uuid, p_scene uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sp public.scene_participant;
  v_chronicle uuid;
  v_event bigint;
  r record;
begin
  select * into v_sp from public.scene_participant
   where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_sp.scene_id is null then
    return;
  end if;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'scene.left', 'scene', p_scene, '{}',
                              jsonb_build_object('personaId', v_sp.persona_id));
  -- Bara de som uppfattade henne ser henne gå. Läs innan raden stängs.
  for r in select * from public.active_participants(p_scene) where character_id <> p_character loop
    if public.perceives(r.character_id, p_scene, p_character) then
      perform public.emit(v_event, r.character_id, p_scene, 'scene.left', jsonb_build_object('persona_id', v_sp.persona_id),
                          array[v_sp.persona_id]);
    end if;
  end loop;
  update public.scene_participant set left_at = now()
   where scene_id = p_scene and character_id = p_character and left_at is null;
  perform public.emit(v_event, p_character, p_scene, 'scene.you_left', '{}', '{}');
  if not exists (select 1 from public.active_participants(p_scene)) then
    update public.scene set status = 'closed', closed_at = now() where id = p_scene;
  end if;
end;
$$;

create or replace function public.post_in_scene(
  p_character uuid, p_scene uuid, p_mode text, p_body text, p_to_persona uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sp public.scene_participant;
  v_persona uuid;
  v_chronicle uuid;
  v_post uuid;
  v_event bigint;
  v_to_char uuid;
  v_name text;
  r record;
begin
  select * into v_sp from public.scene_participant
   where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_sp.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  v_persona := v_sp.persona_id;
  if p_mode not in ('say', 'emote', 'whisper', 'introduce') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if p_to_persona is not null then
    select character_id into v_to_char from public.active_participants(p_scene) where persona_id = p_to_persona;
    if v_to_char is null or v_to_char = p_character or not public.perceives(p_character, p_scene, v_to_char) then
      raise exception 'NOT_PRESENT' using errcode = 'P0001';
    end if;
  end if;
  if p_mode = 'whisper' and v_to_char is null then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;

  -- Att tala högt eller presentera sig drar uppmärksamhet: Obfuscate bryts.
  if v_sp.hidden_level > 0 and p_mode in ('say', 'introduce') then
    perform public.reveal_in_scene(p_character, p_scene);
  end if;

  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  insert into public.post (scene_id, author_character_id, author_persona_id, mode, body, addressed_to)
  values (p_scene, p_character, v_persona, p_mode, p_body,
          case when p_to_persona is null then null else array[p_to_persona] end)
  returning id into v_post;
  v_event := public.new_event(v_chronicle, 'post.' || p_mode, 'scene', p_scene,
                              jsonb_build_object('postId', v_post), jsonb_build_object('personaId', v_persona));

  if p_mode = 'introduce' then
    select display_name into v_name from public.persona where id = v_persona;
    for r in select * from public.active_participants(p_scene) loop
      if r.character_id <> p_character then
        perform public.raise_recognition(r.character_id, v_persona, 2::smallint, true, true);
      end if;
      perform public.emit(v_event, r.character_id, p_scene, 'post.introduce',
                          jsonb_build_object('author', v_persona, 'name', v_name, 'body', p_body), array[v_persona]);
    end loop;
    return v_post;
  end if;

  for r in select * from public.active_participants(p_scene) loop
    if r.character_id in (p_character, coalesce(v_to_char, p_character)) then
      perform public.emit(v_event, r.character_id, p_scene, 'post.' || p_mode,
                          jsonb_build_object('author', v_persona, 'to', p_to_persona, 'body', p_body, 'post_id', v_post),
                          case when p_to_persona is null then array[v_persona] else array[v_persona, p_to_persona] end);
    elsif not public.perceives(r.character_id, p_scene, p_character) then
      -- Den som inte uppfattar författaren får ingenting: inget inlägg, ingen signal.
      continue;
    elsif p_mode = 'whisper' then
      perform public.emit(v_event, r.character_id, p_scene, 'post.whisper_seen',
                          jsonb_build_object('author', v_persona, 'to', p_to_persona), array[v_persona, p_to_persona]);
    else
      perform public.emit(v_event, r.character_id, p_scene, 'post.' || p_mode,
                          jsonb_build_object('author', v_persona, 'to', p_to_persona, 'body', p_body, 'post_id', v_post),
                          case when p_to_persona is null then array[v_persona] else array[v_persona, p_to_persona] end);
    end if;
  end loop;

  if v_to_char is not null then
    perform public.raise_recognition(v_to_char, v_persona, 3::smallint, true, false);
    perform public.raise_recognition(p_character, p_to_persona, 3::smallint, true, false);
  end if;
  return v_post;
end;
$$;

create or replace function public.my_scene(p_character uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_scene uuid;
  v_hidden smallint;
  v_result jsonb;
begin
  if not public.owns_character(p_character) then
    return null;
  end if;
  select scene_id, hidden_level into v_scene, v_hidden from public.scene_participant
   where character_id = p_character and left_at is null
   order by joined_at desc limit 1;
  if v_scene is null then
    return null;
  end if;
  select jsonb_build_object(
    'scene_id', s.id,
    'pace', s.pace,
    'hidden', v_hidden > 0,
    'place', jsonb_build_object('id', p.id, 'name', p.name, 'mood', p.mood, 'is_elysium', p.is_elysium,
                                'rules', p.rules),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'persona_id', sp.persona_id,
        'label', public.persona_label(p_character, sp.persona_id),
        'level', coalesce(rc.level, 0),
        'is_me', sp.character_id = p_character,
        -- Den du ser genom Auspex är dold för andra.
        'seen_through', sp.character_id <> p_character and sp.hidden_level > 0
      ) order by sp.character_id = p_character desc, public.persona_label(p_character, sp.persona_id))
      from public.scene_participant sp
      left join public.recognition rc on rc.observer_character_id = p_character and rc.persona_id = sp.persona_id
      where sp.scene_id = s.id and sp.left_at is null and public.perceives(p_character, s.id, sp.character_id)
    ), '[]'::jsonb)
  )
  into v_result
  from public.scene s join public.place p on p.id = s.place_id
  where s.id = v_scene;
  return v_result;
end;
$$;

-- =====================================================================
-- Behörigheter
-- =====================================================================

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.holds_office(uuid, text[])',
    'public.request_presentation(uuid, jsonb)',
    'public.decide_presentation(uuid, text, text, text)',
    'public.perceives(uuid, uuid, uuid)',
    'public.discipline_level(uuid, text)',
    'public.reveal_in_scene(uuid, uuid)',
    'public.hide_in_scene(uuid, uuid)',
    'public.record_detection(uuid, uuid, uuid, boolean, jsonb)',
    'public.pending_detections(uuid)',
    'public.join_scene(uuid, uuid, boolean)',
    'public.leave_scene(uuid, uuid)',
    'public.post_in_scene(uuid, uuid, text, text, uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

revoke execute on function public.court_board() from public, anon;
grant execute on function public.court_board() to authenticated, service_role;
revoke execute on function public.my_court(uuid) from public, anon;
grant execute on function public.my_court(uuid) to authenticated, service_role;
revoke execute on function public.court_inbox(uuid) from public, anon;
grant execute on function public.court_inbox(uuid) to authenticated, service_role;
revoke execute on function public.my_scene(uuid) from public, anon;
grant execute on function public.my_scene(uuid) to authenticated, service_role;

-- Kungör ett påbud. Alla aktiva rollpersoner i krönikan får det i Sedan sist.
create or replace function public.publish_edict(p_chronicle uuid, p_label text, p_title text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_event bigint;
  r record;
begin
  insert into public.edict (chronicle_id, issuer_label, title, body) values (p_chronicle, p_label, p_title, p_body)
  returning id into v_id;
  v_event := public.new_event(p_chronicle, 'court.edict_issued', 'edict', v_id, jsonb_build_object('title', p_title),
                              jsonb_build_object('label', p_label));
  for r in select id from public.character where chronicle_id = p_chronicle and status = 'active' and not is_npc loop
    perform public.emit(v_event, r.id, null, 'court.edict', jsonb_build_object('title', p_title, 'by', p_label),
                        '{}', 'feed');
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.publish_edict(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.publish_edict(uuid, text, text, text) to service_role;

-- Spelledarens bedömningskö: presentationer, samvetsprov, spår och anmälningar som inte är avgjorda.
create or replace function public.staff_queue(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'presentations', coalesce((
      select jsonb_agg(jsonb_build_object('id', cc.id, 'name', p.display_name, 'short_desc', p.short_desc,
                                          'claim', cc.claim, 'created_at', cc.created_at) order by cc.created_at)
      from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
      where cc.chronicle_id = p_chronicle and cc.status = 'open'), '[]'),
    'humanity', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'name', p.display_name, 'card', a.card_id,
                                          'view', a.result_view, 'created_at', a.created_at) order by a.created_at)
      from public.action a
      join game_private.action_outcome ao on ao.action_id = a.id
      join public.persona p on p.id = a.actor_persona_id
      join public.character c on c.id = a.actor_character_id
      where c.chronicle_id = p_chronicle and (ao.outcome ->> 'humanityCheck')::boolean
        and not exists (select 1 from public.staff_resolution r where r.kind = 'humanity' and r.ref_id = a.id)), '[]'),
    'traces', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'severity', t.severity, 'payload', t.payload,
                                          'created_at', t.created_at) order by t.created_at)
      from game_private.trace t
      where t.chronicle_id = p_chronicle
        and not exists (select 1 from public.staff_resolution r where r.kind = 'trace' and r.ref_id = t.id)), '[]'),
    'reports', coalesce((
      select jsonb_agg(jsonb_build_object('id', rp.id, 'reason', rp.reason, 'template', o.template, 'params', o.params,
                                          'reporter', a.signum, 'created_at', rp.created_at) order by rp.created_at)
      from public.report rp
      join public.observation o on o.id = rp.observation_id
      join public.account a on a.id = rp.reporter_account_id
      where rp.status = 'open'), '[]')
  );
$$;

create or replace function public.staff_action_outcomes(p_ids uuid[])
returns table (action_id uuid, outcome jsonb, hidden_inputs jsonb, internal_reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select action_id, outcome, hidden_inputs, internal_reason from game_private.action_outcome where action_id = any (p_ids);
$$;

revoke execute on function public.staff_queue(uuid) from public, anon, authenticated;
grant execute on function public.staff_queue(uuid) to service_role;
revoke execute on function public.staff_action_outcomes(uuid[]) from public, anon, authenticated;
grant execute on function public.staff_action_outcomes(uuid[]) to service_role;
