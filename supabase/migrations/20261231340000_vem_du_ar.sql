-- Vem du är (14 december): en beskrivning av rollen som spelaren får se, byggd av hennes egna val, och samma
-- beskrivning som grupp i spelledningens utvärdering. Dessutom kurvorna över Mänsklighet, blod och vilja genom
-- berättelserna.
--
-- Beskrivningen räknas bara på summor (hur många val, slag, samvetsslag, odjuret, blod och Mänsklighet). Spelaren
-- läser bara sin egen rollpersons summor, genom my_profile, och aldrig händelserna; spelledningen ser beskrivningen
-- som en grupp, aldrig kopplad till konto eller namn.

-- Nyckeln. Ordningen avgör: det tyngsta som har hänt rollen beskriver henne först.
create or replace function public.profile_key(
  p_choices integer, p_rolls integer, p_humanity_lost integer, p_held integer, p_beast integer, p_blood_spent integer
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(p_choices, 0) < 5 then 'oskriven'
    when coalesce(p_humanity_lost, 0) >= 2 then 'fallen'
    when coalesce(p_beast, 0) >= 1 or coalesce(p_blood_spent, 0) >= 6 then 'hungrig'
    when coalesce(p_held, 0) >= 1 and coalesce(p_humanity_lost, 0) = 0 then 'trogen'
    when p_rolls::numeric / p_choices >= 0.5 then 'djarv'
    when p_rolls::numeric / p_choices < 0.2 then 'varsam'
    else 'avvaktande'
  end;
$$;
revoke execute on function public.profile_key(integer, integer, integer, integer, integer, integer) from public, anon;
grant execute on function public.profile_key(integer, integer, integer, integer, integer, integer) to authenticated;

-- Beskrivningen per rollperson i urvalet. Bara för spelledningens funktioner: ingen roll får anropa den direkt.
create or replace function public.eval_profiles(
  p_days integer, p_game text, p_era text, p_clan text, p_kind text
)
returns table (character_id uuid, key text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.character_id, public.profile_key(
    count(*)::integer,
    (count(*) filter (where e.pool is not null))::integer,
    (-coalesce(sum(e.humanity) filter (where e.humanity < 0), 0))::integer,
    (count(*) filter (where e.conscience = 'held'))::integer,
    (count(*) filter (where e.beast = 'took'))::integer,
    (-coalesce(sum(e.blood) filter (where e.blood < 0), 0))::integer
  )
  from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
  group by e.character_id;
$$;
revoke execute on function public.eval_profiles(integer, text, text, text, text) from public, anon, authenticated;

-- Spelarens egen beskrivning, för hela rollen och del för del. Bara summor, och bara för den egna rollpersonen.
create or replace function public.my_profile(p_character uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.owns_character(p_character) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return (
    with per as (
      select e.era,
        count(*)::integer as choices,
        (count(*) filter (where e.pool is not null))::integer as rolls,
        (count(*) filter (where e.outcome = 'success'))::integer as successes,
        (-coalesce(sum(e.humanity) filter (where e.humanity < 0), 0))::integer as humanity_lost,
        (count(*) filter (where e.conscience = 'held'))::integer as held,
        (count(*) filter (where e.conscience in ('lost', 'broken')))::integer as fell,
        (count(*) filter (where e.beast = 'took'))::integer as beast,
        (-coalesce(sum(e.blood) filter (where e.blood < 0), 0))::integer as blood_spent,
        count(distinct e.story_id)::integer as stories,
        min(e.at) as first_at
      from public.choice_event e
      where e.character_id = p_character
      group by e.era
    )
    select jsonb_build_object(
      'key', public.profile_key(sum(choices)::integer, sum(rolls)::integer, sum(humanity_lost)::integer,
        sum(held)::integer, sum(beast)::integer, sum(blood_spent)::integer),
      'choices', coalesce(sum(choices), 0),
      'rolls', coalesce(sum(rolls), 0),
      'successes', coalesce(sum(successes), 0),
      'humanity_lost', coalesce(sum(humanity_lost), 0),
      'held', coalesce(sum(held), 0),
      'fell', coalesce(sum(fell), 0),
      'beast', coalesce(sum(beast), 0),
      'blood_spent', coalesce(sum(blood_spent), 0),
      'stories', coalesce(sum(stories), 0),
      'parts', coalesce(jsonb_agg(jsonb_build_object(
        'era', era,
        'key', public.profile_key(choices, rolls, humanity_lost, held, beast, blood_spent),
        'choices', choices, 'stories', stories, 'humanity_lost', humanity_lost
      ) order by first_at) filter (where era is not null), '[]'::jsonb)
    )
    from per
  );
end;
$$;
revoke execute on function public.my_profile(uuid) from public, anon;
grant execute on function public.my_profile(uuid) to authenticated;

-- Översikten kan nu också grupperas efter beskrivningen.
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
  v_group text := case when p_group in ('game', 'era', 'clan', 'kind', 'profile') then p_group else 'game' end;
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
            when 'game' then e.game when 'era' then e.era when 'clan' then e.clan when 'profile' then pr.key
            else e.kind end, 'okänd'),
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
        left join public.eval_profiles(p_days, p_game, p_era, p_clan, p_kind) pr on pr.character_id = e.character_id
        group by case v_group
          when 'game' then e.game when 'era' then e.era when 'clan' then e.clan when 'profile' then pr.key
            else e.kind end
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


-- Kurvorna: per berättelse och beskrivning, vad en rollperson i snitt vann eller förlorade i Mänsklighet, blod och
-- vilja. Webben lägger berättelserna i spelets ordning och summerar till kurvor.
create or replace function public.eval_curves(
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
    select jsonb_agg(jsonb_build_object(
      'story', c.story_id, 'era', c.era, 'profile', c.key, 'players', c.players,
      'humanity', c.humanity, 'blood', c.blood, 'willpower', c.willpower
    ) order by c.story_id, c.key)
    from (
      select x.story_id, min(x.era) as era, x.key, count(*)::integer as players,
        round(avg(x.humanity), 2) as humanity, round(avg(x.blood), 2) as blood,
        round(avg(x.willpower), 2) as willpower
      from (
        select e.story_id, min(e.era) as era, e.character_id, coalesce(pr.key, 'oskriven') as key,
          sum(e.humanity)::numeric as humanity, sum(e.blood)::numeric as blood,
          sum(e.willpower)::numeric as willpower
        from public.eval_events(p_days, p_game, p_era, p_clan, p_kind) e
        left join public.eval_profiles(p_days, p_game, p_era, p_clan, p_kind) pr
          on pr.character_id = e.character_id
        group by e.story_id, e.character_id, pr.key
      ) x
      group by x.story_id, x.key
    ) c
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.eval_curves(integer, text, text, text, text) from public, anon;
grant execute on function public.eval_curves(integer, text, text, text, text) to authenticated;
