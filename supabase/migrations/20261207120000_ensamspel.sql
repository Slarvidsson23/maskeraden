-- Ensamspel i fas 1: affärer som rutin, nyhetsflödet, fördröjda följder, officiell och sann berättelse.

alter table public.routine drop constraint if exists routine_kind_check;
alter table public.routine add constraint routine_kind_check check (kind in ('hunt', 'train', 'business'));

-- =====================================================================
-- Nyhetsflödet
-- =====================================================================

create table public.news_item (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  medium text not null,
  headline text not null check (length(headline) between 3 and 160),
  body text not null default '',
  area_id uuid references public.area (id),
  -- Vad som faktiskt hände. Läses aldrig av klienten och ingår aldrig i ett svar till spelare.
  truth jsonb not null default '{}',
  trace_id uuid unique,
  created_at timestamptz not null default now()
);
alter table public.news_item enable row level security;
revoke all on public.news_item from anon, authenticated;

create or replace function public.news_feed(p_character uuid)
returns table (medium text, headline text, body text, area text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select n.medium, n.headline, n.body, a.name, n.created_at
    from public.news_item n
    join public.character c on c.id = p_character and c.chronicle_id = n.chronicle_id
    left join public.area a on a.id = n.area_id
   where public.owns_character(p_character) and n.created_at > now() - interval '14 days'
   order by n.created_at desc
   limit 50;
$$;

-- Nyhetsgeneratorn: synliga spår blir vardagliga nyheter. Mediet har alltid en vardaglig förklaring.
create or replace function public.generate_news()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  n integer := 0;
  v_area text;
begin
  for t in select tr.* from game_private.trace tr
            where tr.kind in ('witness', 'recording', 'vessel_harmed', 'vessel_dead') and tr.area_id is not null
              and tr.created_at > now() - interval '2 days'
              and not exists (select 1 from public.news_item ni where ni.trace_id = tr.id) loop
    select name into v_area from public.area where id = t.area_id;
    insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth, trace_id)
    values (t.chronicle_id,
            case t.kind when 'recording' then 'Vinterhamns Tidning, webb' else 'Vinterhamns Tidning' end,
            case t.kind
              when 'witness' then 'Boende i ' || v_area || ' larmar om bråk nattetid'
              when 'recording' then 'Märklig film från ' || v_area || ' sprids i sociala medier'
              when 'vessel_harmed' then 'Ung person hittad medvetslös i ' || v_area
              else 'Dödsfall i ' || v_area || ': polisen utreder' end,
            case t.kind
              when 'witness' then 'Polisen har inte fått in någon anmälan. Det rör sig troligen om berusade ungdomar.'
              when 'recording' then 'Enligt polisen är filmen tagen i dåligt ljus och visar sannolikt ett slagsmål.'
              when 'vessel_harmed' then 'Personen fördes till sjukhus med kraftig blodbrist. Läkarna misstänker en okänd drog.'
              else 'Polisen utesluter inte brott men vill inte spekulera i dödsorsaken.' end,
            t.area_id, jsonb_build_object('trace', t.id, 'kind', t.kind), t.id)
    on conflict (trace_id) do nothing;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Fördröjda följder
-- =====================================================================

create table public.delayed_consequence (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  run_at timestamptz not null,
  effects jsonb not null,
  note text not null default '',
  area_slug text,
  blood_max integer not null default 10,
  title text not null default '',
  source text not null default '',
  done_at timestamptz
);
create index delayed_due on public.delayed_consequence (run_at) where done_at is null;
alter table public.delayed_consequence enable row level security;
-- Följderna är okända tills de inträffar.
revoke all on public.delayed_consequence from anon, authenticated;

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

create or replace function public.run_delayed_consequences()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  n integer := 0;
  v_event bigint;
  v_chronicle uuid;
begin
  for d in select * from public.delayed_consequence where done_at is null and run_at <= now()
            for update skip locked loop
    perform public.apply_story_effects(d.character_id, d.effects, d.area_slug, d.blood_max, d.title, d.source);
    update public.delayed_consequence set done_at = now() where id = d.id;
    if d.note <> '' then
      select chronicle_id into v_chronicle from public.character where id = d.character_id;
      v_event := public.new_event(v_chronicle, 'story.later', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.later', jsonb_build_object('title', d.title, 'text', d.note),
                          '{}', 'notice');
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Officiell och sann berättelse
-- =====================================================================

create table public.character_story (
  character_id uuid primary key references public.character (id) on delete cascade,
  official text not null default '' check (length(official) <= 4000),
  true_story text not null default '' check (length(true_story) <= 8000),
  updated_at timestamptz not null default now()
);
alter table public.character_story enable row level security;
create policy character_story_read_own on public.character_story for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.character_story from anon, authenticated;

create or replace function public.set_character_story(p_character uuid, p_official text, p_true text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.character_story (character_id, official, true_story) values (p_character, p_official, p_true)
  on conflict (character_id) do update set official = excluded.official, true_story = excluded.true_story, updated_at = now();
$$;

-- Den officiella berättelsen är det rollpersonen säger om sig själv vid hovet. Den som vet namnet kan läsa den.
create or replace function public.persona_official(p_character uuid, p_persona uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select cs.official from public.persona p join public.character_story cs on cs.character_id = p.character_id
   where p.id = p_persona and p.is_primary and public.owns_character(p_character)
     and exists (select 1 from public.recognition r where r.observer_character_id = p_character and r.persona_id = p_persona
                  and r.name_known);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.generate_news()',
    'public.apply_story_effects(uuid, jsonb, text, integer, text, text)',
    'public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text)',
    'public.run_delayed_consequences()',
    'public.set_character_story(uuid, text, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.news_feed(uuid)', 'public.persona_official(uuid, uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
