-- Berättelser i en delad stad (Vinterhamnstrilogin, steg 1–3):
--  1. Storymotorns effekter når ut i staden: kunskap, bevis som finns en gång, bidrag, klockor och öppningar.
--     Stories läser stadens läge genom story_world(), som bara spelservern får anropa.
--  2. Öppningar till andra spelare, och kvitton när ett bidrag gjorde skillnad.
--  3. Bifigurernas minne av rollpersonerna.

-- =====================================================================
-- Bifigurer och deras minne
-- =====================================================================

create table public.npc (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  name text not null,
  short_desc text not null default '',
  kind text not null check (kind in ('human', 'vampire', 'ghoul')),
  persona_id uuid references public.persona (id),
  unique (chronicle_id, slug)
);

create table public.npc_memory (
  npc_id uuid not null references public.npc (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  attitude smallint not null default 0 check (attitude between -3 and 3),
  marks text[] not null default '{}',
  history jsonb not null default '[]',
  first_met_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (npc_id, character_id)
);

alter table public.npc enable row level security;
alter table public.npc_memory enable row level security;
-- Bifigurerna och deras minne läses bara genom my_npcs() och spelledningens verktyg.
revoke all on public.npc, public.npc_memory from anon, authenticated;

create or replace function public.remember(p_npc uuid, p_character uuid, p_delta integer, p_mark text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_npc is null then
    return;
  end if;
  insert into public.npc_memory (npc_id, character_id, attitude, marks, history)
  values (p_npc, p_character, greatest(-3, least(3, coalesce(p_delta, 0))),
          case when p_mark is null then '{}' else array[p_mark] end,
          jsonb_build_array(jsonb_build_object('at', now(), 'note', coalesce(p_note, ''))))
  on conflict (npc_id, character_id) do update
     set attitude = greatest(-3, least(3, public.npc_memory.attitude + coalesce(p_delta, 0))),
         marks = case when p_mark is null or p_mark = any (public.npc_memory.marks) then public.npc_memory.marks
                      else public.npc_memory.marks || p_mark end,
         history = public.npc_memory.history || jsonb_build_array(jsonb_build_object('at', now(), 'note', coalesce(p_note, ''))),
         updated_at = now();
end;
$$;

-- Människor och bifigurer rollen har mött, och vad de minns av henne. Bara hennes egen relation.
create or replace function public.my_npcs(p_character uuid)
returns table (name text, short_desc text, attitude smallint, word text, history jsonb, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select n.name, n.short_desc, m.attitude,
         case when m.attitude >= 2 then 'litar på dig'
              when m.attitude = 1 then 'vänligt inställd'
              when m.attitude = 0 then 'avvaktande'
              when m.attitude = -1 then 'misstänksam'
              else 'fientlig' end,
         m.history, m.updated_at
    from public.npc_memory m join public.npc n on n.id = m.npc_id
   where m.character_id = p_character and public.owns_character(p_character)
   order by m.updated_at desc;
$$;

-- Spelledningen: vad varje bifigur minns, så att den som spelar bifiguren gör det i takt med vad som hänt.
create or replace function public.npc_memories(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'npc', n.name, 'slug', n.slug, 'kind', n.kind,
           'memories', coalesce((select jsonb_agg(jsonb_build_object(
                         'who', p.display_name, 'attitude', m.attitude, 'marks', to_jsonb(m.marks), 'history', m.history)
                         order by m.updated_at desc)
                       from public.npc_memory m
                       join public.persona p on p.character_id = m.character_id and p.is_primary
                      where m.npc_id = n.id), '[]'))
           order by n.name), '[]')
    from public.npc n where n.chronicle_id = p_chronicle;
$$;

-- =====================================================================
-- Kunskap och bevis
-- =====================================================================

create table public.knowledge_item (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  key text not null,
  title text not null,
  body text not null,
  certainty text not null default 'säker' check (certainty in ('säker', 'trolig', 'hörsägen')),
  source_label text not null default '',
  created_at timestamptz not null default now(),
  unique (character_id, key)
);
alter table public.knowledge_item enable row level security;
revoke all on public.knowledge_item from anon, authenticated;

create or replace function public.known_facts(p_character uuid)
returns table (id uuid, title text, body text, certainty text, source text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select k.id, k.title, k.body, k.certainty, k.source_label, k.created_at
    from public.knowledge_item k
   where k.character_id = p_character and public.owns_character(p_character)
   order by k.created_at desc;
$$;

-- Berätta vidare: mottagaren får en kopia med lägre säkerhet och vet vem som berättade.
create or replace function public.share_knowledge(p_character uuid, p_item uuid, p_persona uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.knowledge_item;
  v_target uuid;
  v_me uuid;
  v_chronicle uuid;
  v_event bigint;
begin
  select * into k from public.knowledge_item where id = p_item and character_id = p_character;
  if k.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_persona and name_known) then
    raise exception 'NOT_KNOWN' using errcode = 'P0001';
  end if;
  select character_id into v_target from public.persona where id = p_persona and retired_at is null;
  if v_target is null or v_target = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select id into v_me from public.persona where character_id = p_character and is_primary;
  insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
  values (v_target, k.key, k.title, k.body,
          case k.certainty when 'säker' then 'trolig' else 'hörsägen' end,
          public.persona_label(v_target, v_me))
  on conflict (character_id, key) do nothing;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_event := public.new_event(v_chronicle, 'knowledge.shared', 'knowledge_item', k.id, '{}',
                              jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_target, null, 'knowledge.shared', jsonb_build_object('from', v_me, 'title', k.title),
                      array[v_me], 'inbox');
end;
$$;

-- Bevis från stories: en nyckel per original i krönikan, och vem som hittade det.
alter table public.evidence add column story_key text,
                            add column body text,
                            add column found_by_character_id uuid references public.character (id);
create unique index evidence_story_original on public.evidence (chronicle_id, story_key) where story_key is not null;
-- Bevis läses bara genom my_evidence(), som aldrig visar vem som hittade dem.
drop policy if exists evidence_read_own on public.evidence;
revoke all on public.evidence from anon, authenticated;

drop function if exists public.my_evidence(uuid);
create or replace function public.my_evidence(p_character uuid)
returns table (id uuid, summary text, body text, points_to text, source text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.summary, e.body,
         case when e.points_to_persona_id is null then null else public.persona_label(p_character, e.points_to_persona_id) end,
         e.source, e.created_at
    from public.evidence e
   where e.holder_character_id = p_character and public.owns_character(p_character)
   order by e.created_at desc;
$$;

-- Lämna ett bevis till någon man vet namnet på. Det finns bara hos en åt gången.
create or replace function public.give_evidence(p_character uuid, p_evidence uuid, p_persona uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evidence;
  v_target uuid;
  v_me uuid;
  v_event bigint;
begin
  select * into e from public.evidence where id = p_evidence and holder_character_id = p_character for update;
  if e.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_persona and name_known) then
    raise exception 'NOT_KNOWN' using errcode = 'P0001';
  end if;
  select character_id into v_target from public.persona where id = p_persona and retired_at is null;
  if v_target is null or v_target = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select id into v_me from public.persona where character_id = p_character and is_primary;
  update public.evidence set holder_character_id = v_target where id = e.id;
  v_event := public.new_event(e.chronicle_id, 'evidence.given', 'evidence', e.id, '{}', jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_target, null, 'evidence.received', jsonb_build_object('from', v_me, 'title', e.summary),
                      array[v_me], 'inbox');
  perform public.give_receipt(p_character, 'Du lämnade ”' || e.summary || '” till ' || public.persona_label(p_character, p_persona)
                              || '. Om det läggs fram vid hovet får du veta det.', e.chronicle_id);
end;
$$;

-- =====================================================================
-- Kvitton
-- =====================================================================

-- Ett kvitto: spelaren får veta att hennes bidrag gjorde skillnad, även när resten av följden är hemlig.
create or replace function public.give_receipt(p_character uuid, p_text text, p_chronicle uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := coalesce(p_chronicle, (select chronicle_id from public.character where id = p_character));
  v_event bigint;
begin
  v_event := public.new_event(v_chronicle, 'receipt', 'character', p_character, '{}', jsonb_build_object('system', 'receipt'));
  perform public.emit(v_event, p_character, null, 'receipt', jsonb_build_object('text', p_text), '{}', 'feed');
end;
$$;

-- Anklagelsen bär beviset med sig, så att den som hittade det kan få kvitto när hovet avgjort saken.
create or replace function public.accuse(p_sheriff uuid, p_evidence uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evidence;
  v_target uuid;
  v_label text;
  v_id uuid;
begin
  select * into e from public.evidence where id = p_evidence and holder_character_id = p_sheriff;
  if e.id is null or e.points_to_persona_id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  select character_id into v_target from public.persona where id = e.points_to_persona_id;
  select display_name || ', Sheriff' into v_label from public.persona where character_id = p_sheriff and is_primary;
  insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim,
                                 opened_by_character_id, opened_by_label)
  values (e.chronicle_id, 'accusation', v_target, e.points_to_persona_id,
          jsonb_build_object('text', p_text, 'evidence', e.summary, 'evidence_id', e.id), p_sheriff, v_label)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.receipt_for_evidence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evidence;
begin
  if new.kind = 'accusation' and old.status = 'open' and new.status <> 'open' and new.claim ? 'evidence_id' then
    select * into e from public.evidence where id = (new.claim ->> 'evidence_id')::uuid;
    if e.found_by_character_id is not null and e.found_by_character_id is distinct from new.opened_by_character_id then
      perform public.give_receipt(e.found_by_character_id,
        'Beviset du hittade, ”' || e.summary || '”, lades fram vid hovet. Saken är avgjord.', new.chronicle_id);
    end if;
  end if;
  return new;
end;
$$;
create trigger court_case_receipt after update of status on public.court_case
  for each row execute function public.receipt_for_evidence();

-- =====================================================================
-- Öppningar
-- =====================================================================

create table public.opening (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  key text not null,
  source text not null check (source in ('story', 'scenario', 'staff')),
  from_label text not null,
  title text not null,
  body text not null,
  npc_id uuid references public.npc (id),
  scenario_id uuid references public.scenario (id),
  place_id uuid references public.place (id),
  cost_hours smallint not null default 0 check (cost_hours between 0 and 6),
  deadline timestamptz not null,
  created_by_character_id uuid references public.character (id),
  thanks text,
  created_at timestamptz not null default now(),
  unique (chronicle_id, key)
);

create table public.opening_recipient (
  opening_id uuid not null references public.opening (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'answered', 'declined', 'expired')),
  answer text,
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (opening_id, character_id)
);

alter table public.opening enable row level security;
alter table public.opening_recipient enable row level security;
-- Öppningar läses genom my_openings(). Ingen ser vem som satte igång en öppning eller vilka andra som fick den.
revoke all on public.opening, public.opening_recipient from anon, authenticated;

alter table public.scenario_contribution drop constraint if exists scenario_contribution_kind_check;
alter table public.scenario_contribution add constraint scenario_contribution_kind_check
  check (kind in ('clue', 'scene', 'staff', 'story', 'opening'));

-- En öppning: en rad per behörig mottagare, utom den som satte igång den. Samma nyckel skapas en gång.
create or replace function public.create_opening(
  p_chronicle uuid, p_key text, p_source text, p_from text, p_title text, p_body text, p_npc_slug text,
  p_scenario_slug text, p_place uuid, p_deadline timestamptz, p_creator uuid, p_thanks text, p_audience text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_npc uuid := (select id from public.npc where chronicle_id = p_chronicle and slug = p_npc_slug);
  v_event bigint;
  r record;
begin
  insert into public.opening (chronicle_id, key, source, from_label, title, body, npc_id, scenario_id, place_id, deadline,
                              created_by_character_id, thanks)
  values (p_chronicle, p_key, p_source, p_from, p_title, p_body, v_npc,
          (select id from public.scenario where chronicle_id = p_chronicle and slug = p_scenario_slug), p_place, p_deadline,
          p_creator, p_thanks)
  on conflict (chronicle_id, key) do nothing
  returning id into v_id;
  if v_id is null then
    return null;
  end if;
  v_event := public.new_event(p_chronicle, 'opening.created', 'opening', v_id, jsonb_build_object('key', p_key),
                              jsonb_build_object('system', p_source));
  for r in select c.id from public.character c
            where c.chronicle_id = p_chronicle and c.status = 'active' and not c.is_npc
              and c.id is distinct from p_creator
              and case p_audience
                    when 'fledglings' then c.age_tier = 'fledgling'
                    when 'knows_npc' then exists (select 1 from public.npc_memory m where m.npc_id = v_npc and m.character_id = c.id)
                    else true end loop
    insert into public.opening_recipient (opening_id, character_id) values (v_id, r.id) on conflict do nothing;
    perform public.emit(v_event, r.id, null, 'opening.new', jsonb_build_object('from', p_from, 'title', p_title), '{}', 'notice');
  end loop;
  return v_id;
end;
$$;

create or replace function public.my_openings(p_character uuid)
returns table (id uuid, from_label text, title text, body text, place text, cost_hours smallint, deadline timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.from_label, o.title, o.body, p.name, o.cost_hours, o.deadline
    from public.opening_recipient r
    join public.opening o on o.id = r.opening_id
    left join public.place p on p.id = o.place_id
   where r.character_id = p_character and r.status = 'open' and o.deadline > now()
     and public.owns_character(p_character)
   order by o.deadline;
$$;

-- Svara på en öppning: bifiguren minns, scenariot får ett bidrag, svararen får ett kvitto, och den som satte igång
-- öppningen får veta att någon svarade (utan namn), första gången.
create or replace function public.answer_opening(p_character uuid, p_opening uuid, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.opening;
  v_first boolean;
begin
  select o2.* into o from public.opening o2 where o2.id = p_opening;
  update public.opening_recipient set status = 'answered', answer = p_text, answered_at = now()
   where opening_id = p_opening and character_id = p_character and status = 'open'
     and o.deadline > now();
  if not found then
    raise exception 'OPENING_CLOSED' using errcode = 'P0001';
  end if;
  perform public.remember(o.npc_id, p_character, 1, 'svarade', 'Svarade på: ' || o.title);
  if o.scenario_id is not null then
    insert into public.scenario_contribution (scenario_id, character_id, kind, note)
    values (o.scenario_id, p_character, 'opening', o.title) on conflict do nothing;
  end if;
  perform public.give_receipt(p_character, 'Ditt svar har nått ' || o.from_label || '. ' || o.title || '.', o.chronicle_id);
  select count(*) = 1 into v_first from public.opening_recipient where opening_id = p_opening and status = 'answered';
  if v_first and o.created_by_character_id is not null and o.thanks is not null then
    perform public.give_receipt(o.created_by_character_id, o.thanks, o.chronicle_id);
  end if;
end;
$$;

create or replace function public.decline_opening(p_character uuid, p_opening uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.opening_recipient set status = 'declined', answered_at = now()
   where opening_id = p_opening and character_id = p_character and status = 'open';
$$;

create or replace function public.expire_openings()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.opening_recipient r set status = 'expired'
    from public.opening o
   where o.id = r.opening_id and r.status = 'open' and o.deadline <= now();
  get diagnostics n = row_count;
  return n;
end;
$$;

-- =====================================================================
-- Stadens läge för storymotorn (bara spelservern: innehåller dolda klockor)
-- =====================================================================

create or replace function public.story_world(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'knowledge', coalesce((select jsonb_agg(k.key) from public.knowledge_item k where k.character_id = c.id), '[]'),
    'evidence', coalesce((select jsonb_agg(e.story_key) from public.evidence e
                           where e.holder_character_id = c.id and e.story_key is not null), '[]'),
    'npc', coalesce((select jsonb_object_agg(n.slug, jsonb_build_object('attitude', m.attitude, 'marks', to_jsonb(m.marks)))
                       from public.npc_memory m join public.npc n on n.id = m.npc_id where m.character_id = c.id), '{}'),
    'vouched', coalesce((select jsonb_agg(distinct n.slug)
                           from public.npc_memory m
                           join public.npc n on n.id = m.npc_id
                           join public.persona pe on pe.character_id = m.character_id and pe.is_primary
                           join public.recognition r on r.persona_id = pe.id and r.observer_character_id = c.id and r.name_known
                          where m.attitude >= 2 and m.character_id <> c.id), '[]'),
    'scenarios', coalesce((select jsonb_object_agg(s.slug, jsonb_build_object('status', s.status, 'clocks',
                             coalesce((select jsonb_object_agg(k.key, k.value) from public.scenario_clock k
                                        where k.scenario_id = s.id), '{}')))
                             from public.scenario s where s.chronicle_id = c.chronicle_id), '{}'),
    'areas', coalesce((select jsonb_object_agg(a.slug, jsonb_build_object('status', a.status, 'exposure', a.exposure))
                         from public.area a join public.district d on d.id = a.district_id
                        where d.chronicle_id = c.chronicle_id), '{}'),
    'offices', coalesce((select jsonb_object_agg(x.kind, x.holder) from (
                           select distinct on (o.kind) o.kind,
                                  case when m.id is null then 'vacant' when m.holder_character_id = c.id then 'me'
                                       when hc.is_npc then 'npc' else 'player' end as holder
                             from public.office o
                             left join public.mandate m on m.office_id = o.id and m.revoked_at is null
                             left join public.character hc on hc.id = m.holder_character_id
                            where o.chronicle_id = c.chronicle_id
                            order by o.kind, (m.holder_character_id = c.id) desc nulls last) x), '{}'))
    from public.character c where c.id = p_character;
$$;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_area uuid;
  v_action uuid;
  e jsonb;
  v_applied jsonb := '[]';
begin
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
                jsonb_build_object('area_id', v_area, 'story', p_source, 'character_id', p_character));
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
        values (public.uuid_v7(), 'story.' || p_source, p_character,
                (select id from public.persona where character_id = p_character and is_primary), 'st_review',
                jsonb_build_object('area', p_title, 'reason', e ->> 'reason', 'humanity_check', true), 'story', 'story', now())
        returning id into v_action;
        insert into game_private.action_outcome (action_id, outcome)
        values (v_action, jsonb_build_object('humanityCheck', true, 'reason', e ->> 'reason'));
      when 'news' then
        insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
        values (v_chronicle, coalesce(e ->> 'medium', 'Vinterhamns Tidning'), e ->> 'headline', e ->> 'body', v_area,
                jsonb_build_object('story', p_source, 'character_id', p_character));
      when 'later' then
        insert into public.delayed_consequence (character_id, run_at, effects, note, area_slug, blood_max, title, source)
        values (p_character, now() + make_interval(days => (e ->> 'nights')::int), e -> 'effects', coalesce(e ->> 'note', ''),
                p_area_slug, p_blood_max, p_title, p_source);
      when 'knowledge' then
        insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
        values (p_character, e ->> 'key', e ->> 'title', e ->> 'text', coalesce(e ->> 'certainty', 'säker'), p_title)
        on conflict (character_id, key) do nothing;
      when 'evidence' then
        -- Originalet finns en gång i staden. Den som kommer efter får kopians kunskap.
        insert into public.evidence (chronicle_id, holder_character_id, summary, body, points_to_persona_id, source,
                                     story_key, found_by_character_id)
        values (v_chronicle, p_character, e ->> 'title', e ->> 'text',
                (select n.persona_id from public.npc n where n.chronicle_id = v_chronicle and n.slug = e ->> 'pointsTo'),
                'Funnet: ' || p_title, e ->> 'key', p_character)
        on conflict (chronicle_id, story_key) where story_key is not null do nothing;
        if not found then
          insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
          values (p_character, (e ->> 'key') || '.kopia', e -> 'copy' ->> 'title', e -> 'copy' ->> 'text', 'säker', p_title)
          on conflict (character_id, key) do nothing;
        end if;
      when 'npc' then
        perform public.remember((select n.id from public.npc n where n.chronicle_id = v_chronicle and n.slug = e ->> 'npc'),
                                p_character, coalesce((e ->> 'delta')::int, 0), e ->> 'mark', e ->> 'note');
      when 'contribution' then
        insert into public.scenario_contribution (scenario_id, character_id, kind, note)
        select s.id, p_character, 'story', coalesce(e ->> 'note', '')
          from public.scenario s where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario'
        on conflict do nothing;
      when 'clock' then
        update public.scenario_clock k
           set value = greatest(0, least(k.steps, k.value + greatest(-1, least(1, (e ->> 'by')::int))))
          from public.scenario s
         where s.id = k.scenario_id and s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and k.key = e ->> 'key';
      when 'opening' then
        perform public.create_opening(v_chronicle, e ->> 'key', 'story', e ->> 'from', e ->> 'title', e ->> 'text',
                                      e ->> 'npc', e ->> 'scenario', null,
                                      now() + make_interval(days => greatest(1, least(14, (e ->> 'nights')::int))),
                                      p_character, e ->> 'thanks', coalesce(e ->> 'audience', 'everyone'));
      else
        null;
    end case;
    v_applied := v_applied || jsonb_build_array(e ->> 'type');
  end loop;
  return v_applied;
end;
$$;
create or replace function public.story_step(
  p_run uuid, p_character uuid, p_next text, p_text text, p_roll jsonb, p_effects jsonb, p_area_slug text, p_blood_max integer,
  p_title text, p_from text default null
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
  -- Ett omsänt eller dubbelklickat val: noden har redan lämnats, och valet verkställs inte igen.
  if p_from is not null and v_run.node_id <> p_from then
    raise exception 'STORY_STALE' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  select a.id into v_area from public.area a join public.district d on d.id = a.district_id
   where a.slug = p_area_slug and d.chronicle_id = v_chronicle;
  perform 1 from public.character_sheet where character_id = p_character for update;

  v_applied := public.apply_story_effects(p_character, p_effects, p_area_slug, p_blood_max, p_title, v_run.story_id);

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
  update public.character set consequence_level = consequence_pending, consequence_pending = null, consequence_from = null
   where consequence_pending is not null and consequence_from <= now();
  return v || jsonb_build_object(
    'meetings', public.close_meetings(),
    'summons', public.expire_summons(),
    'delayed', public.run_delayed_consequences(),
    'news', public.generate_news(),
    'night_work', public.enqueue_night_work(),
    'openings', public.expire_openings());
end;
$$;

drop function if exists public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text);

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.remember(uuid, uuid, integer, text, text)', 'public.npc_memories(uuid)',
    'public.give_receipt(uuid, text, uuid)', 'public.receipt_for_evidence()',
    'public.create_opening(uuid, text, text, text, text, text, text, text, uuid, timestamptz, uuid, text, text)',
    'public.answer_opening(uuid, uuid, text)', 'public.decline_opening(uuid, uuid)', 'public.expire_openings()',
    'public.share_knowledge(uuid, uuid, uuid)', 'public.give_evidence(uuid, uuid, uuid)', 'public.story_world(uuid)',
    'public.apply_story_effects(uuid, jsonb, text, integer, text, text)',
    'public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text, text)',
    'public.accuse(uuid, uuid, text)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.my_npcs(uuid)', 'public.known_facts(uuid)', 'public.my_evidence(uuid)',
                           'public.my_openings(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
