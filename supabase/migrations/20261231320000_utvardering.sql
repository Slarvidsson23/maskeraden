-- Utvärdering för spelledningen (14 december): varje val som en händelse, så att spelet går att följa, balansera
-- och rätta. Tre upplösningar: summor, grupper av likar (spel, del, klan, människa eller vampyr) och enskilda
-- genomspelningar under ett anonymt nummer.
--
-- Spelare läser aldrig tabellen: den har RLS utan läspolicy, och bara spelservern skriver (log_choice_event).
-- Spelledningen läser genom funktionerna nedan, som kräver is_staff(). Ingen funktion lämnar ut namn, konto eller
-- rollpersonens id; en genomspelning visas med ett nummer som inte går att föra tillbaka till kontot.

create table public.choice_event (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  run_id uuid not null references public.story_run (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  game text not null check (game in ('vinterhamn', 'giovanni')),
  era text not null,
  story_id text not null,
  story_version integer not null default 1,
  node_id text not null,
  choice_id text not null,
  next_node text,
  outcome text not null check (outcome in ('success', 'failure', 'botch', 'auto')),
  pool smallint,
  difficulty smallint,
  -- Chansen enligt regelmotorn när valet gjordes, 0–1. Null utan slag.
  expected real check (expected is null or (expected >= 0 and expected <= 1)),
  successes smallint,
  blood smallint not null default 0,
  willpower smallint not null default 0,
  humanity smallint not null default 0,
  conscience text check (conscience is null or conscience in ('held', 'lost', 'broken')),
  beast text check (beast is null or beast in ('held', 'took')),
  -- Valen som fanns i noden: [{"id": "...", "available": true}].
  options jsonb not null default '[]',
  clan text,
  kind text not null
);
create index choice_event_story on public.choice_event (story_id, node_id);
create index choice_event_at on public.choice_event (at);
create index choice_event_run on public.choice_event (run_id, id);
alter table public.choice_event enable row level security;
revoke all on public.choice_event from anon, authenticated;

-- Spelservern skriver en händelse per val. Ett trasigt anrop får aldrig stoppa spelet, så funktionen kontrollerar
-- bara det nödvändiga.
create or replace function public.log_choice_event(p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.choice_event (
    run_id, character_id, game, era, story_id, story_version, node_id, choice_id, next_node, outcome,
    pool, difficulty, expected, successes, blood, willpower, humanity, conscience, beast, options, clan, kind
  ) values (
    (p ->> 'run_id')::uuid,
    (p ->> 'character_id')::uuid,
    p ->> 'game',
    coalesce(p ->> 'era', 'nutid'),
    p ->> 'story_id',
    coalesce((p ->> 'story_version')::integer, 1),
    p ->> 'node_id',
    p ->> 'choice_id',
    p ->> 'next_node',
    p ->> 'outcome',
    (p ->> 'pool')::smallint,
    (p ->> 'difficulty')::smallint,
    (p ->> 'expected')::real,
    (p ->> 'successes')::smallint,
    coalesce((p ->> 'blood')::smallint, 0),
    coalesce((p ->> 'willpower')::smallint, 0),
    coalesce((p ->> 'humanity')::smallint, 0),
    p ->> 'conscience',
    p ->> 'beast',
    case when jsonb_typeof(p -> 'options') = 'array' then p -> 'options' else '[]'::jsonb end,
    nullif(p ->> 'clan', ''),
    coalesce(p ->> 'kind', 'vampire')
  );
end;
$$;
revoke execute on function public.log_choice_event(jsonb) from public, anon, authenticated;
grant execute on function public.log_choice_event(jsonb) to service_role;

-- Ett anonymt nummer för en genomspelning: samma rollperson får samma nummer, men det går inte att föra tillbaka.
create or replace function public.eval_pseudonym(p_character uuid)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'S-' || upper(left(md5('maskeraden-utvardering:' || p_character::text), 6));
$$;
revoke execute on function public.eval_pseudonym(uuid) from public, anon, authenticated;

-- Händelserna i urvalet: dagar, spel, del (epok), klan och typ. Null betyder alla.
create or replace function public.eval_events(
  p_days integer, p_game text, p_era text, p_clan text, p_kind text
)
returns setof public.choice_event
language sql
stable
security definer
set search_path = ''
as $$
  select e.* from public.choice_event e
  where e.at >= now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30))))
    and (p_game is null or e.game = p_game)
    and (p_era is null or e.era = p_era)
    and (p_clan is null or e.clan = p_clan)
    and (p_kind is null or e.kind = p_kind);
$$;
revoke execute on function public.eval_events(integer, text, text, text, text) from public, anon, authenticated;

create or replace function public.eval_guard()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public.eval_guard() from public, anon;
grant execute on function public.eval_guard() to authenticated;

-- Översikten: summor per berättelse, och samma mått per grupp (spel, del, klan eller typ).
create or replace function public.eval_overview(
  p_days integer, p_game text default null, p_era text default null, p_clan text default null,
  p_kind text default null, p_group text default 'game'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_group text := case when p_group in ('game', 'era', 'clan', 'kind') then p_group else 'game' end;
begin
  perform public.eval_guard();
  return jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'players', count(distinct e.character_id),
        'runs', count(distinct e.run_id),
        'choices', count(*),
        'rolls', count(*) filter (where e.pool is not null),
        'botches', count(*) filter (where e.outcome = 'botch'),
        'humanity_lost', -coalesce(sum(e.humanity) filter (where e.humanity < 0), 0)
      )
      from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
    ),
    'groups', coalesce((
      select jsonb_agg(g order by g ->> 'key')
      from (
        select jsonb_build_object(
          'key', coalesce(case v_group
            when 'game' then e.game when 'era' then e.era when 'clan' then e.clan else e.kind end, 'okänd'),
          'players', count(distinct e.character_id),
          'runs', count(distinct e.run_id),
          'done', count(distinct e.run_id) filter (where r.status = 'done'),
          'abandoned', count(distinct e.run_id) filter (where r.status = 'abandoned'),
          'choices', count(*),
          'success_rate', round((count(*) filter (where e.outcome = 'success'))::numeric
            / nullif(count(*) filter (where e.pool is not null), 0), 3),
          'expected_rate', round(avg(e.expected)::numeric, 3),
          'botch_rate', round((count(*) filter (where e.outcome = 'botch'))::numeric
            / nullif(count(*) filter (where e.pool is not null), 0), 3),
          'humanity_lost', -coalesce(sum(e.humanity) filter (where e.humanity < 0), 0),
          'blood_spent', -coalesce(sum(e.blood) filter (where e.blood < 0), 0)
        ) as g
        from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
        join public.story_run r on r.id = e.run_id
        group by case v_group
          when 'game' then e.game when 'era' then e.era when 'clan' then e.clan else e.kind end
      ) x
    ), '[]'::jsonb),
    'stories', coalesce((
      select jsonb_agg(s order by (s ->> 'runs')::integer desc)
      from (
        select jsonb_build_object(
          'story', e.story_id,
          'game', min(e.game),
          'era', min(e.era),
          'players', count(distinct e.character_id),
          'runs', count(distinct e.run_id),
          'done', count(distinct e.run_id) filter (where r.status = 'done'),
          'abandoned', count(distinct e.run_id) filter (where r.status = 'abandoned'),
          'active', count(distinct e.run_id) filter (where r.status = 'active'),
          'choices', count(*),
          'botch_rate', round((count(*) filter (where e.outcome = 'botch'))::numeric
            / nullif(count(*) filter (where e.pool is not null), 0), 3),
          'humanity_lost', -coalesce(sum(e.humanity) filter (where e.humanity < 0), 0)
        ) as s
        from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
        join public.story_run r on r.id = e.run_id
        group by e.story_id
      ) y
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.eval_overview(integer, text, text, text, text, text) from public, anon;
grant execute on function public.eval_overview(integer, text, text, text, text, text) to authenticated;

-- En berättelse nod för nod: hur många som kommer fram, hur länge de stannar, vart de går och var de lämnar.
-- Valen med fördelning, låsningar, slag och följder.
create or replace function public.eval_story(
  p_story text, p_days integer, p_game text default null, p_era text default null, p_clan text default null,
  p_kind text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.eval_guard();
  return jsonb_build_object(
    'story', p_story,
    'nodes', coalesce((
      select jsonb_agg(n order by (n ->> 'first')::bigint)
      from (
        select jsonb_build_object(
          'node', ev.node_id,
          'first', min(ev.id),
          'runs', count(distinct ev.run_id),
          'dwell_median', percentile_cont(0.5) within group (order by ev.dwell),
          'choices', (
            select jsonb_agg(c order by (c ->> 'n')::integer desc)
            from (
              select jsonb_build_object(
                'choice', ev2.choice_id,
                'n', count(*),
                'share', round(count(*)::numeric / nullif(sum(count(*)) over (), 0), 3),
                'success', count(*) filter (where ev2.outcome = 'success'),
                'failure', count(*) filter (where ev2.outcome = 'failure'),
                'botch', count(*) filter (where ev2.outcome = 'botch'),
                'auto', count(*) filter (where ev2.outcome = 'auto'),
                'expected', round(avg(ev2.expected)::numeric, 3),
                'pool', round(avg(ev2.pool)::numeric, 1),
                'difficulty', round(avg(ev2.difficulty)::numeric, 1),
                'blood', sum(ev2.blood),
                'willpower', sum(ev2.willpower),
                'humanity', sum(ev2.humanity),
                'beast_took', count(*) filter (where ev2.beast = 'took'),
                'next', jsonb_agg(distinct ev2.next_node)
              ) as c
              from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) ev2
              where ev2.story_id = p_story and ev2.node_id = ev.node_id
              group by ev2.choice_id
            ) z
          ),
          -- Hur ofta varje val var låst när någon stod i noden.
          'locked', (
            select coalesce(jsonb_object_agg(o.id, o.n), '{}'::jsonb)
            from (
              select opt ->> 'id' as id, count(*) as n
              from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) ev3,
                   jsonb_array_elements(ev3.options) opt
              where ev3.story_id = p_story and ev3.node_id = ev.node_id
                and (opt ->> 'available')::boolean is false
              group by 1
            ) o
          )
        ) as n
        from (
          select e.*, extract(epoch from e.at - coalesce(
            lag(e.at) over (partition by e.run_id order by e.id),
            (select r.started_at from public.story_run r where r.id = e.run_id)
          )) as dwell
          from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
          where e.story_id = p_story
        ) ev
        group by ev.node_id
      ) q
    ), '[]'::jsonb),
    -- Var genomspelningar står still: lämnade (avbrutna) eller pågående, per nod där de är nu.
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object('node', r.node_id, 'abandoned', r.abandoned, 'active', r.active))
      from (
        select r.node_id,
               count(*) filter (where r.status = 'abandoned') as abandoned,
               count(*) filter (where r.status = 'active') as active
        from public.story_run r
        where r.story_id = p_story and r.status <> 'done'
          and r.started_at >= now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30))))
          and exists (
            select 1 from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) x where x.run_id = r.id
          )
        group by r.node_id
      ) r
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.eval_story(text, integer, text, text, text, text) from public, anon;
grant execute on function public.eval_story(text, integer, text, text, text, text) to authenticated;

-- Slag och svårighet: varje val med slag, förväntad chans mot utfall. Störst avvikelse först.
create or replace function public.eval_rolls(
  p_days integer, p_game text default null, p_era text default null, p_clan text default null,
  p_kind text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.eval_guard();
  return coalesce((
    select jsonb_agg(x order by abs(coalesce((x ->> 'observed')::numeric, 0) - coalesce((x ->> 'expected')::numeric, 0)) desc)
    from (
      select jsonb_build_object(
        'story', e.story_id,
        'node', e.node_id,
        'choice', e.choice_id,
        'n', count(*),
        'pool', round(avg(e.pool)::numeric, 1),
        'difficulty', round(avg(e.difficulty)::numeric, 1),
        'expected', round(avg(e.expected)::numeric, 3),
        'observed', round((count(*) filter (where e.outcome = 'success'))::numeric / count(*), 3),
        'botch', round((count(*) filter (where e.outcome = 'botch'))::numeric / count(*), 3)
      ) as x
      from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
      where e.pool is not null
      group by e.story_id, e.node_id, e.choice_id
    ) y
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.eval_rolls(integer, text, text, text, text) from public, anon;
grant execute on function public.eval_rolls(integer, text, text, text, text) to authenticated;

-- Enskilda genomspelningar under anonymt nummer: de senaste, eller en enda med alla val i ordning.
create or replace function public.eval_runs(
  p_days integer, p_game text default null, p_era text default null, p_clan text default null,
  p_kind text default null, p_story text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.eval_guard();
  return coalesce((
    select jsonb_agg(x order by x ->> 'last' desc)
    from (
      select jsonb_build_object(
        'run', e.run_id,
        'player', public.eval_pseudonym(e.character_id),
        'story', e.story_id,
        'game', min(e.game),
        'era', min(e.era),
        'clan', min(e.clan),
        'kind', min(e.kind),
        'status', min(r.status),
        'choices', count(*),
        'humanity', sum(e.humanity),
        'blood', sum(e.blood),
        'first', min(e.at),
        'last', max(e.at)
      ) as x
      from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
      join public.story_run r on r.id = e.run_id
      where p_story is null or e.story_id = p_story
      group by e.run_id, e.character_id, e.story_id
      order by max(e.at) desc
      limit 200
    ) y
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.eval_runs(integer, text, text, text, text, text) from public, anon;
grant execute on function public.eval_runs(integer, text, text, text, text, text) to authenticated;

create or replace function public.eval_run(p_run uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.eval_guard();
  return jsonb_build_object(
    'player', (select public.eval_pseudonym(e.character_id) from public.choice_event e where e.run_id = p_run limit 1),
    -- Spelarens andra genomspelningar, så att en hel krönika kan följas val för val.
    'other_runs', coalesce((
      select jsonb_agg(distinct jsonb_build_object('run', o.run_id, 'story', o.story_id))
      from public.choice_event o
      where o.character_id = (select e.character_id from public.choice_event e where e.run_id = p_run limit 1)
        and o.run_id <> p_run
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'at', e.at, 'node', e.node_id, 'choice', e.choice_id, 'next', e.next_node, 'outcome', e.outcome,
        'pool', e.pool, 'difficulty', e.difficulty, 'expected', e.expected, 'successes', e.successes,
        'blood', e.blood, 'willpower', e.willpower, 'humanity', e.humanity, 'conscience', e.conscience,
        'beast', e.beast, 'options', e.options
      ) order by e.id)
      from public.choice_event e where e.run_id = p_run
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.eval_run(uuid) from public, anon;
grant execute on function public.eval_run(uuid) to authenticated;
