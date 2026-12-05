-- Staden lever: tillhåll, träning och rutiner, brev, rykten, kalender och evenemang, stories,
-- lore och Merits och Flaws.

-- =====================================================================
-- Tillhåll
-- =====================================================================

create table public.haven (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  area_id uuid not null references public.area (id),
  name text not null check (length(name) between 2 and 60),
  security smallint not null default 0 check (security between 0 and 5),
  discretion smallint not null default 1 check (discretion between 0 and 5),
  daylight smallint not null default 1 check (daylight between 0 and 3),
  storage smallint not null default 0 check (storage between 0 and 3),
  rooms text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index haven_character_idx on public.haven (character_id);
alter table public.haven enable row level security;
-- Var en vampyr sover är hennes största hemlighet: bara ägaren läser.
create policy haven_read_own on public.haven for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.haven from anon, authenticated;

-- =====================================================================
-- Träning och studier
-- =====================================================================

create table public.training_progress (
  character_id uuid not null references public.character (id) on delete cascade,
  ability text not null,
  target_level smallint not null check (target_level between 1 and 10),
  progress smallint not null default 0,
  threshold smallint not null,
  met_at timestamptz,
  primary key (character_id, ability, target_level)
);
alter table public.training_progress enable row level security;
create policy training_read_own on public.training_progress for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.training_progress from anon, authenticated;

-- =====================================================================
-- Rutiner
-- =====================================================================

create table public.routine (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  kind text not null check (kind in ('hunt', 'train')),
  params jsonb not null default '{}',
  active boolean not null default true,
  paused_reason text,
  last_run_night uuid references public.night (id),
  created_at timestamptz not null default now()
);
alter table public.routine enable row level security;
create policy routine_read_own on public.routine for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.routine from anon, authenticated;

-- =====================================================================
-- Brev
-- =====================================================================

create table public.letter (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  from_character_id uuid not null references public.character (id),
  from_persona_id uuid not null references public.persona (id),
  to_character_id uuid not null references public.character (id),
  to_persona_id uuid not null references public.persona (id),
  body text not null check (length(body) between 1 and 4000),
  sent_at timestamptz not null default now(),
  deliver_at timestamptz not null,
  delivered_at timestamptz
);
create index letter_due on public.letter (deliver_at) where delivered_at is null;
alter table public.letter enable row level security;
-- Läses via my_letters(), som aldrig lämnar ut rollperson-id.
revoke all on public.letter from anon, authenticated;

-- =====================================================================
-- Rykten
-- =====================================================================

create table public.rumor (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  created_at timestamptz not null default now()
);

create table public.rumor_version (
  id uuid primary key default public.uuid_v7(),
  rumor_id uuid not null references public.rumor (id) on delete cascade,
  parent_id uuid references public.rumor_version (id),
  teller_character_id uuid references public.character (id),
  teller_persona_id uuid references public.persona (id),
  -- Berättare utan persona, till exempel en dödlig i en story.
  teller_label text,
  claim text not null check (length(claim) between 5 and 600),
  source_claim text not null default '' check (length(source_claim) <= 200),
  created_at timestamptz not null default now(),
  check (teller_persona_id is not null or teller_label is not null)
);

create table public.rumor_hearing (
  version_id uuid not null references public.rumor_version (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  heard_at timestamptz not null default now(),
  primary key (version_id, character_id)
);

alter table public.rumor enable row level security;
alter table public.rumor_version enable row level security;
alter table public.rumor_hearing enable row level security;
-- Spridningsvägen är källdata. Var och en ser bara vem som berättade för just henne, via my_rumors().
revoke all on public.rumor, public.rumor_version, public.rumor_hearing from anon, authenticated;

-- =====================================================================
-- Kalender och evenemang
-- =====================================================================

create table public.event (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  host_character_id uuid not null references public.character (id),
  host_persona_id uuid not null references public.persona (id),
  place_id uuid not null references public.place (id),
  title text not null check (length(title) between 3 and 80),
  description text not null default '' check (length(description) <= 1000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  visibility text not null default 'public' check (visibility in ('public', 'invite')),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create table public.event_invite (
  event_id uuid not null references public.event (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  primary key (event_id, character_id)
);
create table public.event_rsvp (
  event_id uuid not null references public.event (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  status text not null check (status in ('yes', 'maybe', 'no')),
  updated_at timestamptz not null default now(),
  primary key (event_id, character_id)
);
alter table public.event enable row level security;
alter table public.event_invite enable row level security;
alter table public.event_rsvp enable row level security;
revoke all on public.event, public.event_invite, public.event_rsvp from anon, authenticated;

-- =====================================================================
-- Stories, flaggor och lore
-- =====================================================================

create table public.story_run (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  story_id text not null,
  story_version integer not null,
  chapter_id uuid references public.chapter (id),
  node_id text not null,
  status text not null default 'active' check (status in ('active', 'done', 'abandoned')),
  log jsonb not null default '[]',
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index story_one_active on public.story_run (character_id) where status = 'active';
alter table public.story_run enable row level security;
create policy story_run_read_own on public.story_run for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.story_run from anon, authenticated;

create table public.character_flag (
  character_id uuid not null references public.character (id) on delete cascade,
  key text not null,
  value boolean not null,
  set_at timestamptz not null default now(),
  primary key (character_id, key)
);
alter table public.character_flag enable row level security;
revoke all on public.character_flag from anon, authenticated;

create table public.lore_fragment (
  character_id uuid not null references public.character (id) on delete cascade,
  lore_id text not null,
  title text not null,
  body text not null,
  learned_at timestamptz not null default now(),
  primary key (character_id, lore_id)
);
alter table public.lore_fragment enable row level security;
create policy lore_read_own on public.lore_fragment for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.lore_fragment from anon, authenticated;

-- =====================================================================
-- Hjälpfunktioner för timmar
-- =====================================================================

create or replace function public.spend_hours(p_character uuid, p_hours integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_night uuid := public.current_night((select chronicle_id from public.character where id = p_character));
begin
  if p_hours <= 0 then
    return;
  end if;
  update public.character_night set hours_left = hours_left - p_hours
   where character_id = p_character and night_id = v_night and hours_left >= p_hours;
  if not found then
    raise exception 'NO_HOURS' using errcode = 'P0001';
  end if;
end;
$$;

-- =====================================================================
-- Tillhåll
-- =====================================================================

create or replace function public.create_haven(p_character uuid, p_area uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_event bigint;
  v_chronicle uuid;
begin
  if exists (select 1 from public.haven where character_id = p_character) then
    raise exception 'HAVEN_EXISTS' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.area where id = p_area and status in ('elysium', 'forbidden')) then
    raise exception 'SCENE_RULE' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, 1);
  insert into public.haven (character_id, area_id, name) values (p_character, p_area, p_name) returning id into v_id;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_event := public.new_event(v_chronicle, 'haven.created', 'haven', v_id, '{}', jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'haven.created', jsonb_build_object('name', p_name), '{}', 'feed');
  return v_id;
end;
$$;

create or replace function public.improve_haven(
  p_character uuid, p_haven uuid, p_field text, p_success boolean, p_hours integer, p_roll jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_h public.haven;
  v_max int := case when p_field in ('security', 'discretion') then 5 else 3 end;
  v_new int;
  v_event bigint;
  v_chronicle uuid;
begin
  if p_field not in ('security', 'discretion', 'daylight', 'storage') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into v_h from public.haven where id = p_haven and character_id = p_character for update;
  if v_h.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform public.spend_hours(p_character, p_hours);
  v_new := case p_field when 'security' then v_h.security when 'discretion' then v_h.discretion
                        when 'daylight' then v_h.daylight else v_h.storage end;
  if p_success and v_new < v_max then
    v_new := v_new + 1;
    execute format('update public.haven set %I = $1 where id = $2', p_field) using v_new, p_haven;
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_event := public.new_event(v_chronicle, 'haven.improved', 'haven', p_haven,
                              jsonb_build_object('field', p_field, 'success', p_success), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'haven.improved',
                      jsonb_build_object('field', p_field, 'value', v_new, 'success', p_success), '{}', 'feed');
  return jsonb_build_object('value', v_new, 'success', p_success);
end;
$$;

-- =====================================================================
-- Träning
-- =====================================================================

create or replace function public.record_training(
  p_character uuid, p_ability text, p_target smallint, p_threshold smallint, p_gained integer,
  p_hours integer, p_via_routine boolean, p_roll jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.training_progress;
  v_event bigint;
  v_chronicle uuid;
begin
  if not p_via_routine then
    perform public.spend_hours(p_character, p_hours);
  end if;
  insert into public.training_progress (character_id, ability, target_level, progress, threshold)
  values (p_character, p_ability, p_target, 0, p_threshold)
  on conflict do nothing;
  update public.training_progress
     set progress = least(threshold, progress + greatest(0, p_gained)),
         met_at = case when met_at is null and progress + greatest(0, p_gained) >= threshold then now() else met_at end
   where character_id = p_character and ability = p_ability and target_level = p_target
  returning * into v_row;
  if not p_via_routine then
    select chronicle_id into v_chronicle from public.character where id = p_character;
    v_event := public.new_event(v_chronicle, 'training.progressed', 'character', p_character,
                                jsonb_build_object('ability', p_ability, 'gained', p_gained), jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'training.result',
                        jsonb_build_object('ability', p_ability, 'gained', p_gained, 'progress', v_row.progress,
                                           'threshold', v_row.threshold, 'target', p_target, 'met', v_row.met_at is not null),
                        '{}', 'feed');
  end if;
  return jsonb_build_object('progress', v_row.progress, 'threshold', v_row.threshold, 'met', v_row.met_at is not null);
end;
$$;

-- Är lärandekravet uppfyllt för nästa nivå?
create or replace function public.learning_met(p_character uuid, p_ability text, p_target smallint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.training_progress
                  where character_id = p_character and ability = p_ability and target_level = p_target and met_at is not null);
$$;

-- =====================================================================
-- Rutiner
-- =====================================================================

create or replace function public.save_routine(p_character uuid, p_kind text, p_params jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select count(*) from public.routine where character_id = p_character) >= 3 then
    raise exception 'ROUTINE_LIMIT' using errcode = 'P0001';
  end if;
  insert into public.routine (character_id, kind, params) values (p_character, p_kind, p_params) returning id into v_id;
  return v_id;
end;
$$;

-- En rutin har körts för en natt. Rapporten samlas i en notis.
create or replace function public.finish_routines(p_character uuid, p_night uuid, p_lines jsonb, p_pause jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event bigint;
  v_chronicle uuid;
  r jsonb;
begin
  update public.routine set last_run_night = p_night where character_id = p_character and active;
  for r in select * from jsonb_array_elements(coalesce(p_pause, '[]')) loop
    update public.routine set active = false, paused_reason = r ->> 'reason'
     where id = (r ->> 'id')::uuid and character_id = p_character;
  end loop;
  if jsonb_array_length(coalesce(p_lines, '[]')) > 0 then
    select chronicle_id into v_chronicle from public.character where id = p_character;
    v_event := public.new_event(v_chronicle, 'routine.ran', 'character', p_character, jsonb_build_object('night', p_night),
                                jsonb_build_object('system', 'routine'));
    perform public.emit(v_event, p_character, null, 'routine.report', jsonb_build_object('lines', p_lines),
                        '{}', case when jsonb_array_length(coalesce(p_pause, '[]')) > 0 then 'notice' else 'feed' end);
  end if;
end;
$$;

-- =====================================================================
-- Brev
-- =====================================================================

create or replace function public.send_letter(p_character uuid, p_to_persona uuid, p_body text, p_delay interval)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from uuid;
  v_to_char uuid;
  v_id uuid;
  v_chronicle uuid;
begin
  select id into v_from from public.persona where character_id = p_character and is_primary;
  -- Man kan bara skriva till den man vet vad hen heter.
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_to_persona and name_known) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_to_char from public.persona where id = p_to_persona and retired_at is null;
  if v_to_char is null or v_to_char = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  insert into public.letter (chronicle_id, from_character_id, from_persona_id, to_character_id, to_persona_id, body, deliver_at)
  values (v_chronicle, p_character, v_from, v_to_char, p_to_persona, p_body, now() + p_delay)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.deliver_letters()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  l record;
  n integer := 0;
  v_event bigint;
begin
  for l in select * from public.letter where delivered_at is null and deliver_at <= now()
            order by deliver_at for update skip locked loop
    update public.letter set delivered_at = now() where id = l.id;
    -- Breväxling: namnet blir känt och nivån minst 3, men ansiktet ändras inte.
    perform public.raise_recognition(l.to_character_id, l.from_persona_id, 3::smallint, false, true);
    v_event := public.new_event(l.chronicle_id, 'letter.delivered', 'letter', l.id, '{}',
                                jsonb_build_object('personaId', l.from_persona_id));
    perform public.emit(v_event, l.to_character_id, null, 'letter.received',
                        jsonb_build_object('from', l.from_persona_id, 'letter_id', l.id), array[l.from_persona_id], 'inbox');
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.my_letters(p_character uuid)
returns table (id uuid, direction text, other_persona_id uuid, other_label text, body text, sent_at timestamptz,
               delivered_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, 'in', l.from_persona_id, public.persona_label(p_character, l.from_persona_id), l.body, l.sent_at, l.delivered_at
    from public.letter l
   where l.to_character_id = p_character and l.delivered_at is not null and public.owns_character(p_character)
  union all
  select l.id, 'out', l.to_persona_id, public.persona_label(p_character, l.to_persona_id), l.body, l.sent_at, l.delivered_at
    from public.letter l
   where l.from_character_id = p_character and public.owns_character(p_character)
  order by 6 desc
  limit 200;
$$;

-- =====================================================================
-- Rykten
-- =====================================================================

-- Berätta ett rykte för dem i rummet eller för en persona. p_parent = versionen man själv hört.
create or replace function public.tell_rumor(
  p_character uuid, p_parent uuid, p_claim text, p_source text, p_scene uuid, p_to_persona uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_rumor uuid;
  v_version uuid;
  v_chronicle uuid;
  v_event bigint;
  v_targets uuid[] := '{}';
  t uuid;
begin
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  if p_parent is not null then
    if not exists (select 1 from public.rumor_hearing where version_id = p_parent and character_id = p_character)
       and not exists (select 1 from public.rumor_version where id = p_parent and teller_character_id = p_character) then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    select rumor_id into v_rumor from public.rumor_version where id = p_parent;
  else
    insert into public.rumor (chronicle_id) values (v_chronicle) returning id into v_rumor;
  end if;

  if p_scene is not null then
    if not exists (select 1 from public.scene_participant where scene_id = p_scene and character_id = p_character
                    and left_at is null) then
      raise exception 'NOT_PRESENT' using errcode = 'P0001';
    end if;
    select coalesce(array_agg(ap.character_id), '{}') into v_targets from public.active_participants(p_scene) ap
     where ap.character_id <> p_character and public.perceives(ap.character_id, p_scene, p_character);
  elsif p_to_persona is not null then
    if not exists (select 1 from public.recognition where observer_character_id = p_character
                    and persona_id = p_to_persona and name_known) then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    select array[character_id] into v_targets from public.persona where id = p_to_persona and character_id <> p_character;
  end if;
  if coalesce(array_length(v_targets, 1), 0) = 0 then
    raise exception 'NO_AUDIENCE' using errcode = 'P0001';
  end if;

  insert into public.rumor_version (rumor_id, parent_id, teller_character_id, teller_persona_id, claim, source_claim)
  values (v_rumor, p_parent, p_character, v_persona, p_claim, coalesce(p_source, ''))
  returning id into v_version;
  v_event := public.new_event(v_chronicle, 'rumor.told', 'rumor', v_rumor, jsonb_build_object('version', v_version),
                              jsonb_build_object('personaId', v_persona));
  foreach t in array v_targets loop
    insert into public.rumor_hearing (version_id, character_id) values (v_version, t) on conflict do nothing;
    perform public.emit(v_event, t, p_scene, 'rumor.heard',
                        jsonb_build_object('teller', v_persona, 'claim', p_claim, 'source', coalesce(p_source, ''),
                                           'version_id', v_version),
                        array[v_persona], case when p_scene is null then 'inbox' else 'scene' end);
  end loop;
  return v_version;
end;
$$;

-- Ett rykte som en rollperson hör från någon utan persona (en dödlig i en story).
create or replace function public.hear_rumor(p_character uuid, p_teller_label text, p_claim text, p_source text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rumor uuid;
  v_version uuid;
  v_chronicle uuid;
  v_event bigint;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  insert into public.rumor (chronicle_id) values (v_chronicle) returning id into v_rumor;
  insert into public.rumor_version (rumor_id, teller_label, claim, source_claim)
  values (v_rumor, p_teller_label, p_claim, coalesce(p_source, '')) returning id into v_version;
  insert into public.rumor_hearing (version_id, character_id) values (v_version, p_character);
  v_event := public.new_event(v_chronicle, 'rumor.heard', 'rumor', v_rumor, '{}', jsonb_build_object('system', 'story'));
  perform public.emit(v_event, p_character, null, 'rumor.heard',
                      jsonb_build_object('teller_label', p_teller_label, 'claim', p_claim, 'source', coalesce(p_source, ''),
                                         'version_id', v_version), '{}', 'inbox');
  return v_version;
end;
$$;

-- Rykten rollpersonen hört eller berättat. Bara den närmaste berättaren visas.
create or replace function public.my_rumors(p_character uuid)
returns table (version_id uuid, rumor_id uuid, claim text, source_claim text, teller text, told_by_me boolean,
               happened_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select v.id, v.rumor_id, v.claim, v.source_claim,
         coalesce(v.teller_label, public.persona_label(p_character, v.teller_persona_id)), false, h.heard_at
    from public.rumor_hearing h join public.rumor_version v on v.id = h.version_id
   where h.character_id = p_character and public.owns_character(p_character)
  union all
  select v.id, v.rumor_id, v.claim, v.source_claim, 'du', true, v.created_at
    from public.rumor_version v
   where v.teller_character_id = p_character and public.owns_character(p_character)
  order by 7 desc
  limit 200;
$$;

-- =====================================================================
-- Kalender
-- =====================================================================

create or replace function public.create_event(
  p_character uuid, p_place uuid, p_title text, p_description text, p_starts timestamptz, p_ends timestamptz,
  p_visibility text, p_invite uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_id uuid;
  v_chronicle uuid;
  v_event bigint;
  t uuid;
  v_char uuid;
begin
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  if p_starts < now() or p_ends <= p_starts or p_ends > p_starts + interval '12 hours' then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  insert into public.event (chronicle_id, host_character_id, host_persona_id, place_id, title, description, starts_at,
                            ends_at, visibility)
  values (v_chronicle, p_character, v_persona, p_place, p_title, coalesce(p_description, ''), p_starts, p_ends, p_visibility)
  returning id into v_id;
  insert into public.event_rsvp (event_id, character_id, status) values (v_id, p_character, 'yes');
  if p_visibility = 'invite' then
    v_event := public.new_event(v_chronicle, 'event.invited', 'event', v_id, '{}', jsonb_build_object('personaId', v_persona));
    foreach t in array coalesce(p_invite, '{}') loop
      -- Bara personas vars namn värden känner kan bjudas in.
      select p.character_id into v_char from public.persona p
        join public.recognition r on r.persona_id = p.id and r.observer_character_id = p_character and r.name_known
       where p.id = t;
      if v_char is not null then
        insert into public.event_invite (event_id, character_id) values (v_id, v_char) on conflict do nothing;
        perform public.emit(v_event, v_char, null, 'event.invited',
                            jsonb_build_object('host', v_persona, 'title', p_title, 'starts_at', p_starts), array[v_persona],
                            'inbox');
      end if;
    end loop;
  end if;
  return v_id;
end;
$$;

create or replace function public.rsvp_event(p_character uuid, p_event uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.event e where e.id = p_event and e.cancelled_at is null
                  and (e.visibility = 'public' or e.host_character_id = p_character
                       or exists (select 1 from public.event_invite i where i.event_id = e.id and i.character_id = p_character))) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.event_rsvp (event_id, character_id, status) values (p_event, p_character, p_status)
  on conflict (event_id, character_id) do update set status = excluded.status, updated_at = now();
end;
$$;

-- Kalendern så som rollpersonen ser den: offentliga evenemang och de hon är bjuden till.
create or replace function public.calendar(p_character uuid)
returns table (id uuid, title text, description text, starts_at timestamptz, ends_at timestamptz, place_id uuid,
               place text, host text, visibility text, going integer, maybe integer, my_status text, is_host boolean)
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
         e.host_character_id = p_character
    from public.event e
    join public.place pl on pl.id = e.place_id
    join public.character c on c.id = p_character and c.chronicle_id = e.chronicle_id
   where public.owns_character(p_character) and e.cancelled_at is null and e.ends_at > now()
     and e.starts_at < now() + interval '30 days'
     and (e.visibility = 'public' or e.host_character_id = p_character
          or exists (select 1 from public.event_invite i where i.event_id = e.id and i.character_id = p_character))
   order by e.starts_at;
$$;

-- =====================================================================
-- Stories
-- =====================================================================

create or replace function public.start_story(
  p_character uuid, p_story text, p_version integer, p_entry text, p_hours integer, p_cooldown text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chapter uuid := public.current_chapter((select chronicle_id from public.character where id = p_character));
  v_id uuid;
begin
  if exists (select 1 from public.story_run where character_id = p_character and status = 'active') then
    raise exception 'STORY_ACTIVE' using errcode = 'P0001';
  end if;
  if (p_cooldown = 'once' and exists (select 1 from public.story_run where character_id = p_character and story_id = p_story))
     or (p_cooldown = 'chapter' and exists (select 1 from public.story_run where character_id = p_character
                                            and story_id = p_story and chapter_id = v_chapter)) then
    raise exception 'STORY_COOLDOWN' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, p_hours);
  insert into public.story_run (character_id, story_id, story_version, chapter_id, node_id)
  values (p_character, p_story, p_version, v_chapter, p_entry)
  returning id into v_id;
  return v_id;
end;
$$;

-- Ett steg i en story: effekterna verkställs och storyn går vidare eller tar slut.
create or replace function public.story_step(
  p_run uuid, p_character uuid, p_next text, p_text text, p_roll jsonb, p_effects jsonb, p_area_slug text, p_blood_max integer,
  p_title text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.story_run;
  v_chronicle uuid;
  v_area uuid;
  v_event bigint;
  v_action uuid;
  e jsonb;
  v_applied jsonb := '[]';
begin
  select * into v_run from public.story_run where id = p_run and character_id = p_character and status = 'active' for update;
  if v_run.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  select a.id into v_area from public.area a join public.district d on d.id = a.district_id
   where a.slug = p_area_slug and d.chronicle_id = v_chronicle;
  perform 1 from public.character_sheet where character_id = p_character for update;

  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'blood' then
        update public.character_sheet set blood_cur = greatest(0, least(p_blood_max, blood_cur + (e ->> 'amount')::int))
         where character_id = p_character;
      when 'willpower' then
        update public.character_sheet set willpower_cur = greatest(0, least(willpower_perm, willpower_cur + (e ->> 'amount')::int))
         where character_id = p_character;
      when 'exposure' then
        update public.area set exposure = greatest(0, least(10, exposure + (e ->> 'amount')::int)),
                               last_exposure_at = case when (e ->> 'amount')::int > 0 then now() else last_exposure_at end
         where id = v_area;
      when 'trace' then
        insert into game_private.trace (chronicle_id, kind, severity, payload)
        values (v_chronicle, e ->> 'kind', (e ->> 'severity')::smallint,
                jsonb_build_object('area_id', v_area, 'story', v_run.story_id, 'character_id', p_character));
      when 'flag' then
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', (e ->> 'value')::boolean)
        on conflict (character_id, key) do update set value = excluded.value, set_at = now();
      when 'lore' then
        insert into public.lore_fragment (character_id, lore_id, title, body)
        values (p_character, e ->> 'id', e ->> 'title', e ->> 'text') on conflict do nothing;
      when 'rumor' then
        perform public.hear_rumor(p_character, e ->> 'teller', e ->> 'claim', e ->> 'source');
      when 'humanity_check' then
        insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, status, result_view,
                                   profile_version, engine_version, resolved_at)
        values (public.uuid_v7(), 'story.' || v_run.story_id, p_character,
                (select id from public.persona where character_id = p_character and is_primary), 'st_review',
                jsonb_build_object('area', p_title, 'reason', e ->> 'reason', 'humanity_check', true), 'story', 'story', now())
        returning id into v_action;
        insert into game_private.action_outcome (action_id, outcome)
        values (v_action, jsonb_build_object('humanityCheck', true, 'reason', e ->> 'reason'));
      else
        null;
    end case;
    v_applied := v_applied || jsonb_build_array(e ->> 'type');
  end loop;

  update public.story_run
     set node_id = case when p_next = 'END' then node_id else p_next end,
         status = case when p_next = 'END' then 'done' else 'active' end,
         ended_at = case when p_next = 'END' then now() else null end,
         log = log || jsonb_build_array(jsonb_build_object('text', p_text, 'roll', p_roll, 'at', now()))
   where id = p_run;

  if p_next = 'END' then
    v_event := public.new_event(v_chronicle, 'story.ended', 'story_run', p_run, jsonb_build_object('story', v_run.story_id),
                                jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'story.ended', jsonb_build_object('title', p_title, 'text', p_text),
                        '{}', 'feed');
  end if;
  return jsonb_build_object('applied', v_applied, 'done', p_next = 'END');
end;
$$;

create or replace function public.my_flags(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(key, value), '{}') from public.character_flag where character_id = p_character;
$$;

-- =====================================================================
-- Merits och Flaws: spelledarens beslut
-- =====================================================================

create or replace function public.decide_merit(p_character uuid, p_id text, p_approved boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_event bigint;
begin
  update public.character_sheet set
    merits = coalesce((select jsonb_agg(case when x ->> 'id' = p_id then jsonb_set(x, '{approved}', to_jsonb(p_approved)) else x end)
                         from jsonb_array_elements(merits) x), '[]'),
    flaws = coalesce((select jsonb_agg(case when x ->> 'id' = p_id then jsonb_set(x, '{approved}', to_jsonb(p_approved)) else x end)
                        from jsonb_array_elements(flaws) x), '[]')
  where character_id = p_character;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_event := public.new_event(v_chronicle, 'merit.decided', 'character', p_character,
                              jsonb_build_object('id', p_id, 'approved', p_approved), jsonb_build_object('system', 'staff'));
  perform public.emit(v_event, p_character, null, 'merit.decided', jsonb_build_object('id', p_id, 'approved', p_approved),
                      '{}', 'notice');
end;
$$;

-- =====================================================================
-- Ändrade funktioner
-- =====================================================================

create or replace function public.touch_night(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_night uuid;
  v_row public.character_night;
  v_blood smallint;
  v_event bigint;
  v_paused boolean;
  v_prev public.character_night;
begin
  select * into v_char from public.character where id = p_character;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_night := public.current_night(v_char.chronicle_id);
  insert into public.character_night (character_id, night_id) values (p_character, v_night)
  on conflict do nothing
  returning * into v_row;
  if v_row.character_id is null then
    select * into v_row from public.character_night where character_id = p_character and night_id = v_night;
    select blood_cur into v_blood from public.character_sheet where character_id = p_character;
    return jsonb_build_object('night_id', v_night, 'hours_left', v_row.hours_left, 'charged', false, 'blood', v_blood);
  end if;

  -- Förra natten rollpersonen var aktiv: överblivna timmar går till rutiner.
  select * into v_prev from public.character_night
   where character_id = p_character and night_id <> v_night
   order by first_active_at desc limit 1;

  -- Ny natt för rollpersonen. Under ett pauskapitel dras ingen nattkostnad.
  select c.kind = 'pause' into v_paused from public.night n join public.chapter c on c.id = n.chapter_id
   where n.id = v_night;
  update public.character_sheet
     set blood_cur = greatest(0, blood_cur - case when coalesce(v_paused, false) then 0 else 1 end)
   where character_id = p_character
  returning blood_cur into v_blood;
  update public.character_night set blood_paid = not coalesce(v_paused, false)
   where character_id = p_character and night_id = v_night;

  v_event := public.new_event(v_char.chronicle_id, 'night.awake', 'character', p_character,
                              jsonb_build_object('night', v_night), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.awake',
                      jsonb_build_object('blood', v_blood, 'cost', case when coalesce(v_paused, false) then 0 else 1 end,
                                         'hours', 6),
                      '{}', 'feed');
  if v_blood <= 2 then
    perform public.emit(v_event, p_character, null, 'night.hungry', jsonb_build_object('blood', v_blood), '{}', 'notice');
  end if;
  return jsonb_build_object('night_id', v_night, 'hours_left', 6, 'charged', true, 'blood', v_blood,
                            'prev_night_id', v_prev.night_id, 'prev_hours_left', v_prev.hours_left);
end;
$$;


create or replace function public.record_hunt(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.action;
  v_char uuid := (p ->> 'character_id')::uuid;
  v_area public.area;
  v_chronicle uuid;
  v_night uuid;
  v_out jsonb := p -> 'outcome';
  v_blood int := coalesce((v_out ->> 'blood')::int, 0);
  v_delta int := coalesce((v_out ->> 'exposureDelta')::int, 0);
  v_action uuid;
  v_event bigint;
  v_view jsonb;
  v_new_blood smallint;
  t jsonb;
begin
  select * into v_existing from public.action where idempotency_key = (p ->> 'idempotency_key')::uuid;
  if v_existing.id is not null then
    return jsonb_build_object('action_id', v_existing.id, 'result', v_existing.result_view, 'replayed', true);
  end if;

  select chronicle_id into v_chronicle from public.character where id = v_char;
  v_night := public.current_night(v_chronicle);

  -- Lås i bestämd ordning: rollpersonens natt, rollbladet, området.
  perform 1 from public.character_night where character_id = v_char and night_id = v_night for update;
  -- En rutin använder förra nattens överblivna timmar, som spelservern redan räknat.
  if not coalesce((p ->> 'via_routine')::boolean, false) then
    update public.character_night set hours_left = hours_left - 1
     where character_id = v_char and night_id = v_night and hours_left >= 1;
    if not found then
      raise exception 'NO_HOURS' using errcode = 'P0001';
    end if;
  end if;
  perform 1 from public.character_sheet where character_id = v_char for update;
  select * into v_area from public.area where id = (p ->> 'area_id')::uuid for update;
  if v_area.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Kapaciteten kan ha tagit slut sedan regelmotorn räknade: ta bara det som finns.
  v_blood := least(v_blood, v_area.capacity_left);

  if coalesce((p ->> 'willpower')::boolean, false) then
    update public.character_sheet set willpower_cur = willpower_cur - 1
     where character_id = v_char and willpower_cur >= 1;
    if not found then
      raise exception 'INSUFFICIENT_WILLPOWER' using errcode = 'P0001';
    end if;
  end if;

  update public.character_sheet
     set blood_cur = least((p ->> 'blood_max')::int, blood_cur + v_blood)
   where character_id = v_char
  returning blood_cur into v_new_blood;

  update public.area
     set capacity_left = capacity_left - v_blood,
         exposure = least(10, exposure + v_delta),
         last_exposure_at = case when v_delta > 0 then now() else last_exposure_at end
   where id = v_area.id;

  if v_out -> 'roll' ->> 'result' = 'failure' and not coalesce((p ->> 'via_routine')::boolean, false) then
    update public.character_night
       set hunt_failures = jsonb_set(hunt_failures, array[v_area.id::text],
                                     to_jsonb(coalesce((hunt_failures ->> v_area.id::text)::int, 0) + 1))
     where character_id = v_char and night_id = v_night;
  end if;

  v_view := jsonb_build_object(
    'area', v_area.name, 'method', p ->> 'method', 'result', v_out -> 'roll' ->> 'result',
    'dice', v_out -> 'roll' -> 'dice', 'difficulty', v_out ->> 'difficulty', 'blood', v_blood,
    'blood_now', v_new_blood, 'vessel', v_out ->> 'vessel', 'complication', v_out ->> 'complication',
    'hunger', v_out -> 'hunger' ->> 'required', 'lost_control', v_out -> 'hunger' ->> 'lostControl',
    'humanity_check', v_out ->> 'humanityCheck');

  insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, targets, choices, status,
                             result_view, profile_version, engine_version, resolved_at)
  values ((p ->> 'idempotency_key')::uuid, 'hunt.' || (p ->> 'method'), v_char, (p ->> 'persona_id')::uuid,
          jsonb_build_array(v_area.id), jsonb_build_object('desired', p -> 'desired', 'willpower', p -> 'willpower'),
          'resolved', v_view, p ->> 'profile_version', p ->> 'engine_version', now())
  returning id into v_action;

  insert into public.roll (action_id, roller_character_id, pool, difficulty, dice, willpower, result, rng_ref)
  values (v_action, v_char, (v_out -> 'roll' ->> 'pool')::smallint, (v_out ->> 'difficulty')::smallint,
          array(select jsonb_array_elements_text(v_out -> 'roll' -> 'dice')::smallint),
          coalesce((p ->> 'willpower')::boolean, false), v_out -> 'roll', p ->> 'rng_ref');
  insert into game_private.action_outcome (action_id, outcome) values (v_action, v_out);

  for t in select * from jsonb_array_elements(coalesce(v_out -> 'traces', '[]')) loop
    insert into game_private.trace (chronicle_id, kind, severity, payload, caused_by_action_id)
    values (v_chronicle, t ->> 'kind', (t ->> 'severity')::smallint,
            jsonb_build_object('area_id', v_area.id, 'method', p ->> 'method'), v_action);
  end loop;

  v_event := public.new_event(v_chronicle, 'hunt.resolved', 'area', v_area.id,
                              jsonb_build_object('blood', v_blood, 'exposure', v_delta),
                              jsonb_build_object('characterId', v_char), v_action);
  if not coalesce((p ->> 'via_routine')::boolean, false) then
    perform public.emit(v_event, v_char, null, 'hunt.result', v_view, '{}', 'feed');
  end if;
  return jsonb_build_object('action_id', v_action, 'result', v_view, 'replayed', false);
end;
$$;


create or replace function public.create_character(p_account uuid, p_chronicle uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char uuid;
  v_app uuid;
  v_persona uuid;
  v_event bigint;
  v_acc public.account;
begin
  select * into v_acc from public.account where id = p_account for update;
  if v_acc.id is null or v_acc.adult_confirmed_at is null or v_acc.signum is null then
    raise exception 'ONBOARDING_REQUIRED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.character
       where account_id = p_account and kind = 'vampire' and status in ('draft', 'pending', 'active', 'torpor')) >= 2 then
    raise exception 'CHARACTER_LIMIT' using errcode = 'P0001';
  end if;

  insert into public.character (chronicle_id, account_id, kind, status, true_clan, true_sect, true_generation,
                                age_tier, consequence_level, content_limits, concept)
  values (p_chronicle, p_account, 'vampire', 'active', p_data ->> 'clan', 'camarilla',
          (p_data -> 'derived' ->> 'generation')::smallint, 'fledgling',
          1, -- nykomlingsskydd: konsekvensnivå 1 de två första kapitlen
          coalesce(p_data -> 'content_limits', '{}'), p_data ->> 'concept')
  returning id into v_char;

  insert into public.character_sheet (character_id, attributes, abilities, specialties, disciplines, backgrounds,
                                      virtues, humanity, willpower_perm, willpower_cur, blood_cur, nature, demeanor,
                                      merits, flaws)
  values (v_char, p_data -> 'attributes', coalesce(p_data -> 'abilities', '{}'), coalesce(p_data -> 'specialties', '{}'),
          coalesce(p_data -> 'disciplines', '{}'), coalesce(p_data -> 'backgrounds', '{}'), p_data -> 'virtues',
          (p_data -> 'derived' ->> 'humanity')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'bloodStart')::smallint,
          p_data ->> 'nature', p_data ->> 'demeanor',
          -- Varje Merit och Flaw sparas med spelledarens beslut: null = väntar, true = godkänd.
          coalesce((select jsonb_agg(jsonb_build_object('id', x, 'approved',
                      case when p_data -> 'st_required' ? x then null else true end))
                    from jsonb_array_elements_text(coalesce(p_data -> 'merits', '[]')) x), '[]'),
          coalesce((select jsonb_agg(jsonb_build_object('id', x, 'approved',
                      case when p_data -> 'st_required' ? x then null else true end))
                    from jsonb_array_elements_text(coalesce(p_data -> 'flaws', '[]')) x), '[]'));

  insert into public.appearance (character_id, description, kind)
  values (v_char, coalesce(p_data -> 'persona' ->> 'appearance', ''), 'base')
  returning id into v_app;

  insert into public.persona (character_id, display_name, short_desc, appearance_id, is_primary, claimed_clan)
  values (v_char, p_data -> 'persona' ->> 'name', coalesce(p_data -> 'persona' ->> 'short_desc', ''), v_app, true,
          p_data ->> 'clan')
  returning id into v_persona;

  v_event := public.new_event(p_chronicle, 'character.created', 'character', v_char,
                              jsonb_build_object('clan', p_data ->> 'clan'), jsonb_build_object('accountId', p_account));
  perform public.emit(v_event, v_char, null, 'character.created',
                      jsonb_build_object('name', p_data -> 'persona' ->> 'name'), array[v_persona], 'feed');
  return v_char;
end;
$$;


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
    'merits', coalesce((
      select jsonb_agg(jsonb_build_object('character_id', s.character_id, 'name', p.display_name,
                                          'id', m ->> 'id', 'kind', k.kind) order by p.display_name)
      from public.character_sheet s
      join public.character c on c.id = s.character_id and c.chronicle_id = p_chronicle
      join public.persona p on p.character_id = c.id and p.is_primary
      cross join lateral (select 'merit' as kind, x as m from jsonb_array_elements(s.merits) x
                          union all select 'flaw', y from jsonb_array_elements(s.flaws) y) k(kind, m)
      where (m ->> 'approved') is null), '[]'),
    'reports', coalesce((
      select jsonb_agg(jsonb_build_object('id', rp.id, 'reason', rp.reason, 'template', o.template, 'params', o.params,
                                          'reporter', a.signum, 'created_at', rp.created_at) order by rp.created_at)
      from public.report rp
      join public.observation o on o.id = rp.observation_id
      join public.account a on a.id = rp.reporter_account_id
      where rp.status = 'open'), '[]')
  );
$$;


-- =====================================================================
-- Schemaläggning och behörigheter
-- =====================================================================

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('deliver-letters', '* * * * *', 'select public.deliver_letters()');
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.spend_hours(uuid, integer)',
    'public.create_haven(uuid, uuid, text)',
    'public.improve_haven(uuid, uuid, text, boolean, integer, jsonb)',
    'public.record_training(uuid, text, smallint, smallint, integer, integer, boolean, jsonb)',
    'public.learning_met(uuid, text, smallint)',
    'public.save_routine(uuid, text, jsonb)',
    'public.finish_routines(uuid, uuid, jsonb, jsonb)',
    'public.send_letter(uuid, uuid, text, interval)',
    'public.deliver_letters()',
    'public.tell_rumor(uuid, uuid, text, text, uuid, uuid)',
    'public.hear_rumor(uuid, text, text, text)',
    'public.create_event(uuid, uuid, text, text, timestamptz, timestamptz, text, uuid[])',
    'public.rsvp_event(uuid, uuid, text)',
    'public.start_story(uuid, text, integer, text, integer, text)',
    'public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text)',
    'public.my_flags(uuid)',
    'public.decide_merit(uuid, text, boolean)',
    'public.touch_night(uuid)',
    'public.record_hunt(jsonb)',
    'public.create_character(uuid, uuid, jsonb)',
    'public.staff_queue(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

revoke execute on function public.my_letters(uuid) from public, anon;
grant execute on function public.my_letters(uuid) to authenticated, service_role;
revoke execute on function public.my_rumors(uuid) from public, anon;
grant execute on function public.my_rumors(uuid) to authenticated, service_role;
revoke execute on function public.calendar(uuid) from public, anon;
grant execute on function public.calendar(uuid) to authenticated, service_role;

-- Rutiner kan tas bort och återupptas av ägaren.
create or replace function public.delete_routine(p_character uuid, p_routine uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.routine where id = p_routine and character_id = p_character;
$$;

create or replace function public.resume_routine(p_character uuid, p_routine uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.routine set active = true, paused_reason = null where id = p_routine and character_id = p_character;
$$;

revoke execute on function public.delete_routine(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_routine(uuid, uuid) to service_role;
revoke execute on function public.resume_routine(uuid, uuid) from public, anon, authenticated;
grant execute on function public.resume_routine(uuid, uuid) to service_role;

-- Ett rum i tillhållet: övningsrum för färdigheter, bibliotek för kunskaper. Kostar två timmar.
create or replace function public.add_haven_room(p_character uuid, p_room text)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rooms text[];
begin
  if p_room not in ('training', 'library') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select rooms into v_rooms from public.haven where character_id = p_character for update;
  if v_rooms is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_room = any (v_rooms) then
    return v_rooms;
  end if;
  perform public.spend_hours(p_character, 2);
  update public.haven set rooms = rooms || p_room where character_id = p_character returning rooms into v_rooms;
  return v_rooms;
end;
$$;
revoke execute on function public.add_haven_room(uuid, text) from public, anon, authenticated;
grant execute on function public.add_haven_room(uuid, text) to service_role;
