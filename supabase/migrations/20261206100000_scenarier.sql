-- Scenarier (E1.11) och spelledarens scenarioredigerare (E1.13, grund).
-- Ett scenario har premiss, avgörande fråga, krokar, ledtrådar, bifigurernas agendor, klockor,
-- slutvillkor och möjliga följder. Allt är källdata: spelarna ser bara det som når deras rollpersoner.

create table public.scenario (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null check (slug ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (length(title) between 3 and 80),
  premise text not null default '' check (length(premise) <= 2000),
  question text not null default '' check (length(question) <= 300),
  kind text not null default 'side' check (kind in ('main', 'side', 'personal', 'player', 'intro')),
  status text not null default 'draft'
    check (status in ('draft', 'planned', 'active', 'resolution', 'epilogue', 'archived')),
  is_public boolean not null default false,
  public_summary text not null default '' check (length(public_summary) <= 1000),
  max_chapters smallint not null default 4 check (max_chapters between 1 and 12),
  chapters_run smallint not null default 0,
  phase smallint not null default 1,
  end_proposal text,
  outcome_id uuid,
  resolution_text text,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chronicle_id, slug)
);

create table public.scenario_clock (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_]{2,30}$'),
  label text not null check (length(label) between 2 and 60),
  steps smallint not null check (steps between 4 and 8),
  value smallint not null default 0,
  per_chapter smallint not null default 0 check (per_chapter between -2 and 2),
  is_public boolean not null default false,
  unique (scenario_id, key),
  check (value between 0 and steps)
);

create table public.scenario_hook (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  phase smallint not null default 1,
  target_kind text not null check (target_kind in ('all', 'clan', 'office', 'standing', 'age', 'character')),
  target_value text not null default '',
  from_label text not null check (length(from_label) between 2 and 80),
  body text not null check (length(body) between 3 and 2000),
  sent_at timestamptz
);

create table public.scenario_clue (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  phase smallint not null default 1,
  place_id uuid not null references public.place (id),
  title text not null check (length(title) between 3 and 80),
  body text not null check (length(body) between 3 and 2000),
  -- {pool: [attribute, ability], difficulty, discipline: {name, min}}
  requirement jsonb not null default '{}',
  -- Synlig rad i platsens "Undersök", så att spelare vet att det finns något att leta efter.
  hint text not null default '' check (length(hint) <= 200)
);

create table public.scenario_clue_found (
  clue_id uuid not null references public.scenario_clue (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  found_at timestamptz not null default now(),
  primary key (clue_id, character_id)
);

create table public.scenario_search (
  clue_id uuid not null references public.scenario_clue (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  night_id uuid not null references public.night (id),
  primary key (clue_id, character_id, night_id)
);

create table public.scenario_agenda (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  actor_label text not null check (length(actor_label) between 2 and 80),
  intent text not null check (length(intent) between 3 and 500),
  -- Nätter efter att scenariot startat, eller en fast tid.
  after_nights smallint,
  due_at timestamptz,
  effects jsonb not null default '[]',
  status text not null default 'pending' check (status in ('pending', 'done', 'prevented')),
  done_at timestamptz
);

create table public.scenario_outcome (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  key text not null,
  title text not null check (length(title) between 3 and 120),
  description text not null default '',
  effects jsonb not null default '[]',
  unique (scenario_id, key)
);

create table public.scenario_contribution (
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  kind text not null check (kind in ('clue', 'scene', 'staff')),
  note text not null default '',
  created_at timestamptz not null default now(),
  primary key (scenario_id, character_id, kind)
);

alter table public.scenario enable row level security;
alter table public.scenario_clock enable row level security;
alter table public.scenario_hook enable row level security;
alter table public.scenario_clue enable row level security;
alter table public.scenario_clue_found enable row level security;
alter table public.scenario_search enable row level security;
alter table public.scenario_agenda enable row level security;
alter table public.scenario_outcome enable row level security;
alter table public.scenario_contribution enable row level security;
-- Allt läses via scenarios_public() och my_clues(), eller av spelledningen genom spelservern.
revoke all on public.scenario, public.scenario_clock, public.scenario_hook, public.scenario_clue,
  public.scenario_clue_found, public.scenario_search, public.scenario_agenda, public.scenario_outcome,
  public.scenario_contribution from anon, authenticated;

-- =====================================================================
-- Följder i världen
-- =====================================================================

-- Verkställer en lista med följder: klockor, Exponering, ämbeten, påbud och nyheter.
create or replace function public.apply_world_effects(p_scenario uuid, p_effects jsonb, p_label text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  e jsonb;
  r record;
  v_event bigint;
  v_done jsonb := '[]';
begin
  select * into v_s from public.scenario where id = p_scenario;
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'clock' then
        update public.scenario_clock
           set value = greatest(0, least(steps, value + (e ->> 'by')::int))
         where scenario_id = p_scenario and key = e ->> 'key';
      when 'exposure' then
        update public.area a set exposure = greatest(0, least(10, a.exposure + (e ->> 'amount')::int)),
                                 last_exposure_at = now()
          from public.district d
         where d.id = a.district_id and d.chronicle_id = v_s.chronicle_id and a.slug = e ->> 'area';
      when 'revoke_mandate' then
        update public.mandate m set revoked_at = now()
          from public.office o
         where o.id = m.office_id and o.chronicle_id = v_s.chronicle_id and o.kind = e ->> 'office'
           and m.revoked_at is null;
      when 'edict' then
        perform public.publish_edict(v_s.chronicle_id, coalesce(e ->> 'by', p_label), e ->> 'title', e ->> 'body');
      when 'news' then
        v_event := public.new_event(v_s.chronicle_id, 'scenario.news', 'scenario', p_scenario,
                                    jsonb_build_object('text', e ->> 'text'), jsonb_build_object('label', p_label));
        for r in select id from public.character where chronicle_id = v_s.chronicle_id and status = 'active'
                                                     and not is_npc loop
          perform public.emit(v_event, r.id, null, 'scenario.news',
                              jsonb_build_object('title', v_s.title, 'text', e ->> 'text'), '{}', 'feed');
        end loop;
      else
        raise exception 'INVALID' using errcode = 'P0001';
    end case;
    v_done := v_done || jsonb_build_array(e ->> 'type');
  end loop;
  -- Ett fullt ur ger ett förslag om avslut, som spelledaren bekräftar.
  update public.scenario s set end_proposal = 'clock:' || c.key, updated_at = now()
    from public.scenario_clock c
   where s.id = p_scenario and c.scenario_id = s.id and c.value >= c.steps and s.end_proposal is null
     and s.status = 'active';
  return v_done;
end;
$$;

-- =====================================================================
-- Krokar
-- =====================================================================

create or replace function public.deliver_scenario_hooks(p_scenario uuid, p_phase smallint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  h public.scenario_hook;
  r record;
  v_event bigint;
  n integer := 0;
begin
  select * into v_s from public.scenario where id = p_scenario;
  for h in select * from public.scenario_hook where scenario_id = p_scenario and phase <= p_phase and sent_at is null
            order by phase, id for update skip locked loop
    v_event := public.new_event(v_s.chronicle_id, 'scenario.hook', 'scenario', p_scenario,
                                jsonb_build_object('hook', h.id), jsonb_build_object('label', h.from_label));
    for r in
      select c.id from public.character c
       where c.chronicle_id = v_s.chronicle_id and c.status = 'active' and not c.is_npc
         and case h.target_kind
               when 'all' then true
               when 'clan' then c.true_clan = h.target_value
               when 'standing' then c.court_standing = h.target_value
               when 'age' then c.age_tier = h.target_value
               when 'character' then c.id::text = h.target_value
               when 'office' then exists (
                 select 1 from public.mandate m join public.office o on o.id = m.office_id
                  where m.holder_character_id = c.id and m.revoked_at is null and o.kind = h.target_value)
               else false end
    loop
      perform public.emit(v_event, r.id, null, 'scenario.hook',
                          jsonb_build_object('from', h.from_label, 'body', h.body), '{}', 'inbox');
      n := n + 1;
    end loop;
    update public.scenario_hook set sent_at = now() where id = h.id;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Spelledarens styrning
-- =====================================================================

create or replace function public.scenario_set_status(p_scenario uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  v_event bigint;
  r record;
begin
  select * into v_s from public.scenario where id = p_scenario for update;
  if v_s.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Livscykeln går bara framåt, ett steg i taget (utkast kan alltid planeras).
  if not (v_s.status, p_status) in (('draft', 'planned'), ('planned', 'active'), ('active', 'resolution'),
                                     ('resolution', 'epilogue'), ('epilogue', 'archived'), ('planned', 'draft')) then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  update public.scenario set status = p_status, updated_at = now(),
         started_at = case when p_status = 'active' then now() else started_at end,
         ended_at = case when p_status = 'archived' then now() else ended_at end
   where id = p_scenario;
  if p_status = 'active' then
    -- Agendor räknas från starten.
    update public.scenario_agenda set due_at = now() + make_interval(days => after_nights)
     where scenario_id = p_scenario and after_nights is not null and due_at is null;
    perform public.deliver_scenario_hooks(p_scenario, v_s.phase);
    if v_s.is_public then
      v_event := public.new_event(v_s.chronicle_id, 'scenario.started', 'scenario', p_scenario, '{}',
                                  jsonb_build_object('system', 'scenario'));
      for r in select id from public.character where chronicle_id = v_s.chronicle_id and status = 'active'
                                                   and not is_npc loop
        perform public.emit(v_event, r.id, null, 'scenario.started',
                            jsonb_build_object('title', v_s.title, 'summary', v_s.public_summary), '{}', 'feed');
      end loop;
    end if;
  end if;
end;
$$;

create or replace function public.scenario_set_phase(p_scenario uuid, p_phase smallint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.scenario set phase = p_phase, updated_at = now() where id = p_scenario and status = 'active';
  if not found then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  return public.deliver_scenario_hooks(p_scenario, p_phase);
end;
$$;

-- Avgörandet: följderna verkställs, och de som bidragit får XP för berättelseavslut.
create or replace function public.scenario_resolve(p_scenario uuid, p_outcome uuid, p_text text, p_label text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  v_o public.scenario_outcome;
  v_chapter uuid;
  v_event bigint;
  v_xp integer := 0;
  r record;
begin
  select * into v_s from public.scenario where id = p_scenario for update;
  if v_s.id is null or v_s.status not in ('active', 'resolution') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into v_o from public.scenario_outcome where id = p_outcome and scenario_id = p_scenario;
  if v_o.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform public.apply_world_effects(p_scenario, v_o.effects, p_label);
  v_chapter := public.current_chapter(v_s.chronicle_id);
  update public.scenario set status = 'epilogue', outcome_id = p_outcome, resolution_text = p_text,
         end_proposal = null, updated_at = now()
   where id = p_scenario;
  v_event := public.new_event(v_s.chronicle_id, 'scenario.resolved', 'scenario', p_scenario,
                              jsonb_build_object('outcome', v_o.key), jsonb_build_object('label', p_label));
  for r in select distinct character_id from public.scenario_contribution where scenario_id = p_scenario loop
    insert into public.xp_ledger (character_id, chapter_id, type, amount, note)
    values (r.character_id, v_chapter, 'story_closure', 1, 'Berättelseavslut: ' || v_s.title)
    on conflict do nothing;
    if found then
      update public.character_sheet set xp_unspent = xp_unspent + 1 where character_id = r.character_id;
      v_xp := v_xp + 1;
    end if;
    perform public.emit(v_event, r.character_id, null, 'scenario.resolved',
                        jsonb_build_object('title', v_s.title, 'text', p_text, 'xp', true), '{}', 'notice');
  end loop;
  if v_s.is_public then
    for r in select c.id from public.character c
              where c.chronicle_id = v_s.chronicle_id and c.status = 'active' and not c.is_npc
                and not exists (select 1 from public.scenario_contribution sc
                                 where sc.scenario_id = p_scenario and sc.character_id = c.id) loop
      perform public.emit(v_event, r.id, null, 'scenario.resolved',
                          jsonb_build_object('title', v_s.title, 'text', p_text, 'xp', false), '{}', 'feed');
    end loop;
  end if;
  return jsonb_build_object('xp_awarded', v_xp);
end;
$$;

-- =====================================================================
-- Ledtrådar
-- =====================================================================

-- Ledtrådar som går att leta efter på platsen just nu, för spelservern (som slår).
create or replace function public.seekable_clues(p_character uuid, p_place uuid)
returns table (clue_id uuid, scenario_id uuid, requirement jsonb, searched_tonight boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.scenario_id, c.requirement,
         exists (select 1 from public.scenario_search ss
                  where ss.clue_id = c.id and ss.character_id = p_character
                    and ss.night_id = public.current_night(s.chronicle_id))
    from public.scenario_clue c
    join public.scenario s on s.id = c.scenario_id and s.status = 'active' and c.phase <= s.phase
    join public.character ch on ch.id = p_character and ch.chronicle_id = s.chronicle_id
   where c.place_id = p_place
     and not exists (select 1 from public.scenario_clue_found f where f.clue_id = c.id and f.character_id = p_character);
$$;

-- Det spelaren ser på platsen: antydningar om att något finns att undersöka, aldrig själva ledtråden.
create or replace function public.place_hints(p_character uuid, p_place uuid)
returns table (hint text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct c.hint
    from public.scenario_clue c
    join public.scenario s on s.id = c.scenario_id and s.status = 'active' and c.phase <= s.phase
    join public.character ch on ch.id = p_character and ch.chronicle_id = s.chronicle_id
   where public.owns_character(p_character) and c.place_id = p_place and c.hint <> ''
     and not exists (select 1 from public.scenario_clue_found f where f.clue_id = c.id and f.character_id = p_character);
$$;

-- Ett sök: en timme, ett försök per ledtråd och natt. p_results: [{clue_id, found, roll}].
create or replace function public.record_clue_search(p_character uuid, p_results jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_night uuid;
  e jsonb;
  c public.scenario_clue;
  v_found jsonb := '[]';
  v_event bigint;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_night := public.current_night(v_chronicle);
  perform public.spend_hours(p_character, 1);
  for e in select * from jsonb_array_elements(p_results) loop
    select * into c from public.scenario_clue where id = (e ->> 'clue_id')::uuid;
    insert into public.scenario_search (clue_id, character_id, night_id) values (c.id, p_character, v_night)
    on conflict do nothing;
    if (e ->> 'found')::boolean then
      insert into public.scenario_clue_found (clue_id, character_id) values (c.id, p_character) on conflict do nothing;
      insert into public.scenario_contribution (scenario_id, character_id, kind, note)
      values (c.scenario_id, p_character, 'clue', c.title) on conflict do nothing;
      insert into public.lore_fragment (character_id, lore_id, title, body)
      values (p_character, 'clue-' || c.id, c.title, c.body) on conflict do nothing;
      v_found := v_found || jsonb_build_array(jsonb_build_object('title', c.title, 'body', c.body));
    end if;
  end loop;
  v_event := public.new_event(v_chronicle, 'scenario.searched', 'character', p_character,
                              jsonb_build_object('found', jsonb_array_length(v_found)),
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'scenario.searched',
                      jsonb_build_object('found', v_found), '{}', 'feed');
  return jsonb_build_object('found', v_found);
end;
$$;

-- =====================================================================
-- Spelarens läsvägar
-- =====================================================================

create or replace function public.scenarios_public(p_character uuid)
returns table (id uuid, title text, summary text, question text, status text, clocks jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.title, s.public_summary, s.question, s.status,
         coalesce((select jsonb_agg(jsonb_build_object('label', c.label, 'value', c.value, 'steps', c.steps)
                                    order by c.label)
                     from public.scenario_clock c where c.scenario_id = s.id and c.is_public), '[]')
    from public.scenario s
    join public.character ch on ch.id = p_character and ch.chronicle_id = s.chronicle_id
   where public.owns_character(p_character) and s.is_public and s.status in ('active', 'resolution', 'epilogue')
   order by s.started_at desc;
$$;

create or replace function public.my_clues(p_character uuid)
returns table (title text, body text, scenario text, place text, found_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.title, c.body, s.title, p.name, f.found_at
    from public.scenario_clue_found f
    join public.scenario_clue c on c.id = f.clue_id
    join public.scenario s on s.id = c.scenario_id
    join public.place p on p.id = c.place_id
   where f.character_id = p_character and public.owns_character(p_character)
   order by f.found_at desc;
$$;

-- =====================================================================
-- Tid: agendor och kapitelsteg
-- =====================================================================

-- Bifigurernas agendor som har förfallit, utan att spelledaren hindrat dem.
create or replace function public.run_scenario_agendas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  a record;
  n integer := 0;
begin
  for a in select g.* from public.scenario_agenda g join public.scenario s on s.id = g.scenario_id
            where g.status = 'pending' and g.due_at <= now() and s.status = 'active'
            for update of g skip locked loop
    perform public.apply_world_effects(a.scenario_id, a.effects, a.actor_label);
    update public.scenario_agenda set status = 'done', done_at = now() where id = a.id;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Vid kapitelskiftet: klockor flyttas, och slutvillkoren prövas (motorns chapterTick).
create or replace function public.scenario_chapter_tick(p_chronicle uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.scenario set chapters_run = chapters_run + 1, updated_at = now()
   where chronicle_id = p_chronicle and status = 'active';
  update public.scenario_clock c set value = greatest(0, least(c.steps, c.value + c.per_chapter))
    from public.scenario s
   where s.id = c.scenario_id and s.chronicle_id = p_chronicle and s.status = 'active' and c.per_chapter <> 0;
  update public.scenario s set end_proposal = coalesce(
           (select 'clock:' || c.key from public.scenario_clock c
             where c.scenario_id = s.id and c.value >= c.steps order by c.key limit 1),
           case when s.chapters_run >= s.max_chapters then 'max_chapters' end)
   where s.chronicle_id = p_chronicle and s.status = 'active' and s.end_proposal is null;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.apply_world_effects(uuid, jsonb, text)',
    'public.deliver_scenario_hooks(uuid, smallint)',
    'public.scenario_set_status(uuid, text)',
    'public.scenario_set_phase(uuid, smallint)',
    'public.scenario_resolve(uuid, uuid, text, text)',
    'public.seekable_clues(uuid, uuid)',
    'public.record_clue_search(uuid, jsonb)',
    'public.run_scenario_agendas()',
    'public.scenario_chapter_tick(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.scenarios_public(uuid)',
    'public.my_clues(uuid)',
    'public.place_hints(uuid, uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
