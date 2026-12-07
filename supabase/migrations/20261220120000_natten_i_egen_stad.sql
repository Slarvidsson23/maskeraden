-- Natten i en egen stad (Björn, 7 december): spelaren avslutar natten själv med Gå till vila. Stadens datum står på
-- krönikan och går fram en natt i taget. Ett kapitel tar slut efter sju nätter. Medan rollen sover räknar staden:
-- natten stängs (Vilja, jaktmarker, nattens effekter), fördröjda följder och bifigurernas agenda kommer en natt
-- närmare, och kapitlet avräknas när det är dags.
--
-- Den delade staden går som förut, med en natt per dygn kl. 06.00.

alter table public.chronicle add column solo_date date;

-- Stadens datum: den egna stadens, annars dygnets.
create or replace function public.chronicle_date(p_chronicle uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select solo_date from public.chronicle where id = p_chronicle and mode = 'solo'), public.game_date());
$$;
grant execute on function public.chronicle_date(uuid) to service_role;

create or replace function public.character_date(p_character uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select public.chronicle_date((select chronicle_id from public.character where id = p_character));
$$;
grant execute on function public.character_date(uuid) to authenticated, service_role;

create or replace function public.hunting_grounds(p_character uuid)
returns table (area_id uuid, name text, district text, description text, rights text, plenty text, calm text,
               failures_tonight integer)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.name, d.name, a.description,
         public.hunt_rights(p_character, a.id),
         case when a.capacity_left <= 0 then 'uttömt'
              when a.capacity_left * 3 < a.hunt_capacity then 'knappt'
              else 'gott' end,
         case when a.exposure >= 7 then 'kris'
              when a.exposure >= 5 then 'utredning'
              when a.exposure >= 3 then 'frågor'
              else 'lugnt' end,
         coalesce((cn.hunt_failures ->> a.id::text)::int, 0)
  from public.area a
  join public.district d on d.id = a.district_id
  join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id
  left join public.character_night cn on cn.character_id = c.id
        and cn.night_id = (select n.id from public.night n where n.chronicle_id = c.chronicle_id
                            and n.date = public.chronicle_date(c.chronicle_id))
  where public.owns_character(p_character) or auth.uid() is null
  order by d.name, a.name;
$$;

create or replace function public.pending_trace_checks(p_character uuid)
returns table (trace_id uuid, severity smallint, hound boolean, area_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.severity, h.id is not null, t.area_id
    from game_private.trace t
    join public.area a on a.id = t.area_id
    join public.character c on c.id = p_character and c.chronicle_id = t.chronicle_id
    left join public.hound h on h.district_id = a.district_id and h.sheriff_character_id = p_character
   where (a.holder_character_id = p_character or h.id is not null)
     and not (p_character = any (t.discovered_by))
     and t.created_at > now() - interval '21 days'
     and coalesce(t.checked_by ->> p_character::text, '') <> public.character_date(p_character)::text;
$$;

create or replace function public.record_trace_check(p_character uuid, p_trace uuid, p_found boolean, p_hound boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t game_private.trace;
  v_area text;
  v_event bigint;
  v_summary text;
begin
  update game_private.trace
     set checked_by = jsonb_set(checked_by, array[p_character::text], to_jsonb(public.character_date(p_character)::text)),
         discovered_by = case when p_found then discovered_by || p_character else discovered_by end
   where id = p_trace returning * into t;
  if not p_found then
    return;
  end if;
  select name into v_area from public.area where id = t.area_id;
  v_summary := initcap(replace(t.kind, '_', ' ')) || ' i ' || coalesce(v_area, 'staden') || ', ' ||
               to_char(t.created_at at time zone 'Europe/Stockholm', 'DD/MM HH24:MI');
  insert into public.evidence (chronicle_id, holder_character_id, trace_id, area_id, summary, source)
  values (t.chronicle_id, p_character, t.id, t.area_id, v_summary, case when p_hound then 'En av dina hundar' else 'Dina vakter' end)
  on conflict do nothing;
  v_event := public.new_event(t.chronicle_id, 'trace.discovered', 'character', p_character,
                              jsonb_build_object('kind', t.kind), jsonb_build_object('system', 'watch'));
  perform public.emit(v_event, p_character, null, 'trace.discovered',
                      jsonb_build_object('kind', t.kind, 'area', v_area, 'hound', p_hound), '{}', 'notice');
end;
$$;

create or replace function public.shadow_setup(p_character uuid, p_persona uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.character;
  v_target public.character;
  v_sheet public.character_sheet;
  v_facts jsonb := '[]';
  v_area text;
  v_biz record;
begin
  select * into v_me from public.character where id = p_character;
  select c.* into v_target from public.persona pe join public.character c on c.id = pe.character_id where pe.id = p_persona;
  if v_target.id is null or v_target.id = p_character or v_target.chronicle_id <> v_me.chronicle_id
     or not exists (select 1 from public.recognition r where r.observer_character_id = p_character and r.persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.shadowing s where s.observer_character_id = p_character and s.persona_id = p_persona
                                                and s.night_date = public.character_date(p_character)) then
    raise exception 'ALREADY_SHADOWED' using errcode = 'P0001';
  end if;
  select * into v_sheet from public.character_sheet where character_id = v_target.id;

  -- Var hen jagar: det område hen oftast jagat i de senaste två veckorna.
  select ar.name into v_area
    from public.action a join public.area ar on ar.id = (a.targets ->> 0)::uuid
   where a.actor_character_id = v_target.id and a.card_id like 'hunt.%' and a.created_at > now() - interval '14 days'
   group by ar.name order by count(*) desc, max(a.created_at) desc limit 1;
  if v_area is not null then
    v_facts := v_facts || jsonb_build_object('field', 'jaktmark', 'value', 'Jagar oftast i ' || v_area);
  end if;
  -- Var hen bor: området, inte adressen.
  select ar.name into v_area from public.haven h join public.area ar on ar.id = h.area_id
   where h.character_id = v_target.id order by h.security desc limit 1;
  if v_area is not null then
    v_facts := v_facts || jsonb_build_object('field', 'tillhåll', 'value', 'Har sitt tillhåll någonstans i ' || v_area);
  end if;
  -- Vad hen äger: den största rörelsen.
  select b.slug, b.name into v_biz from public.business b
   where b.owner_character_id = v_target.id order by b.level desc, b.acquired_at limit 1;
  if v_biz.slug is not null then
    v_facts := v_facts || jsonb_build_object('field', 'rörelse', 'value', 'Står bakom ' || v_biz.name, 'business', v_biz.slug);
  end if;
  -- Vem bland de levande hen håller av.
  if v_target.tie_name is not null and coalesce(v_target.tie_state, 'tryggt') <> 'forlorat' then
    v_facts := v_facts || jsonb_build_object('field', 'människa', 'value',
      'Besöker ' || v_target.tie_name || coalesce(' (' || v_target.tie_relation || ')', ''));
  end if;
  if v_target.true_clan is not null then
    v_facts := v_facts || jsonb_build_object('field', 'klan', 'value', initcap(v_target.true_clan));
  end if;

  return jsonb_build_object(
    'perception', coalesce((v_sheet.attributes ->> 'perception')::int, 2),
    'alertness', coalesce((v_sheet.abilities ->> 'alertness')::int, 0),
    'facts', v_facts,
    'known', coalesce((select jsonb_agg(distinct k.field) from public.knowledge_entry k
                        where k.observer_character_id = p_character and k.persona_id = p_persona
                          and k.certainty = 'confirmed'
                          and k.field in ('jaktmark', 'tillhåll', 'rörelse', 'människa', 'klan')), '[]'));
end;
$$;

create or replace function public.shadow_apply(p_character uuid, p_persona uuid, p_learned jsonb, p_noticed text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target uuid;
  v_chronicle uuid;
  v_event bigint;
  v_me uuid := public.active_persona(p_character);
  f jsonb;
begin
  select pe.character_id, c.chronicle_id into v_target, v_chronicle
    from public.persona pe join public.character c on c.id = pe.character_id where pe.id = p_persona;
  if v_target is null or v_target = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.shadowing (observer_character_id, persona_id, night_date, learned)
  values (p_character, p_persona, public.character_date(p_character), jsonb_array_length(p_learned));
  perform public.spend_hours(p_character, 2);
  for f in select * from jsonb_array_elements(p_learned) loop
    perform public.add_knowledge(p_character, p_persona, f ->> 'field', f ->> 'value', 'Du skuggade hen',
                                 case when f ->> 'field' = 'klan' then 'suspicion' else 'confirmed' end);
    if f ? 'business' then
      perform public.business_learn(p_character, b.id, 3, p_persona, 'Du skuggade ägaren')
         from public.business b where b.chronicle_id = v_chronicle and b.slug = f ->> 'business';
    end if;
  end loop;
  if p_noticed in ('felt', 'seen') then
    v_event := public.new_event(v_chronicle, 'shadow.noticed', 'persona', p_persona, '{}',
                                jsonb_build_object('system', 'shadow'));
    if p_noticed = 'seen' then
      perform public.emit(v_event, v_target, null, 'shadow.seen', jsonb_build_object('who', v_me), array[v_me], 'notice');
    else
      perform public.emit(v_event, v_target, null, 'shadow.felt', '{}', '{}', 'notice');
    end if;
  end if;
end;
$$;

create or replace function public.current_night(p_chronicle uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_date date := public.chronicle_date(p_chronicle);
  v_solo boolean := (select mode = 'solo' and solo_date is not null from public.chronicle where id = p_chronicle);
  v_id uuid;
begin
  select id into v_id from public.night where chronicle_id = p_chronicle and date = v_date;
  if v_id is null then
    insert into public.night (chronicle_id, chapter_id, date, starts_at, ends_at)
    values (p_chronicle, public.current_chapter(p_chronicle), v_date,
            case when v_solo then now() else (v_date + time '06:00') at time zone 'Europe/Stockholm' end,
            -- En natt i en egen stad tar slut när spelaren går till vila, inte när klockan säger det.
            case when v_solo then 'infinity'::timestamptz
                 else ((v_date + 1) + time '06:00') at time zone 'Europe/Stockholm' end)
    on conflict (chronicle_id, date) do nothing
    returning id into v_id;
    if v_id is null then
      select id into v_id from public.night where chronicle_id = p_chronicle and date = v_date;
    end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.current_chapter(p_chronicle uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_last public.chapter;
begin
  select id into v_id from public.chapter
   where chronicle_id = p_chronicle and now() >= starts_at and now() < ends_at
   order by number desc limit 1;
  if v_id is not null then
    return v_id;
  end if;
  select id into v_id from public.chapter
   where chronicle_id = p_chronicle and starts_at > now()
   order by starts_at limit 1;
  if v_id is not null then
    return v_id;
  end if;
  select * into v_last from public.chapter where chronicle_id = p_chronicle order by number desc limit 1;
  if v_last.id is null then
    insert into public.chapter (chronicle_id, number, starts_at, ends_at)
    values (p_chronicle, 1, now(), now() + interval '7 days')
    returning id into v_id;
    return v_id;
  end if;
  -- I en egen stad tar kapitlet slut när berättelsen eller nätterna säger det (rest), inte efter en vecka.
  insert into public.chapter (chronicle_id, number, starts_at, ends_at)
  values (p_chronicle, v_last.number + 1, v_last.ends_at,
          case when (select mode = 'solo' and solo_date is not null from public.chronicle where id = p_chronicle)
               then 'infinity'::timestamptz else v_last.ends_at + interval '7 days' end)
  on conflict (chronicle_id, number) do nothing
  returning id into v_id;
  return coalesce(v_id, (select id from public.chapter where chronicle_id = p_chronicle and number = v_last.number + 1));
end;
$$;

create or replace function public.build_world()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new uuid := public.uuid_v7();
  v_prefix text := left(v_new::text, 23);
  v_slug text := 'vinterhamn-' || left(md5(v_new::text), 10);
  v_sql text;
  v_chronicle uuid;
begin
  select script into v_sql from public.world_template where id = 1;
  if v_sql is null then
    raise exception 'NO_TEMPLATE' using errcode = 'P0001';
  end if;
  v_sql := replace(v_sql, '01938000-0000-7000-8000-', v_prefix || '-');
  v_sql := replace(v_sql, '''vinterhamn''', quote_literal(v_slug));
  execute v_sql;
  v_chronicle := (v_prefix || '-000000000001')::uuid;
  if not exists (select 1 from public.chronicle where id = v_chronicle and slug = v_slug) then
    raise exception 'WORLD_FAILED' using errcode = 'P0001';
  end if;
  -- Den nya staden har sin egen tid: nätterna tar slut när spelaren går till vila, och kapitlen när
  -- berättelsen eller nätterna säger det.
  update public.chronicle set mode = 'solo', solo_date = public.game_date() where id = v_chronicle;
  update public.chapter set starts_at = now(), ends_at = 'infinity'
   where chronicle_id = v_chronicle and number = 1;
  return v_chronicle;
end;
$$;

-- Gå till vila: natten tar slut. Returnerar den nya nattens datum och om ett kapitel tog slut.
create or replace function public.rest(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_ch public.chronicle;
  v_night public.night;
  v_chapter_done boolean := false;
  v_event bigint;
begin
  select * into v_char from public.character where id = p_character and status = 'active';
  select * into v_ch from public.chronicle where id = v_char.chronicle_id for update;
  if v_char.id is null or v_ch.mode <> 'solo' or v_ch.solo_date is null then
    raise exception 'SOLO' using errcode = 'P0001';
  end if;
  select * into v_night from public.night where id = public.current_night(v_ch.id);

  -- Natten tar slut nu. Är det den sjunde i kapitlet tar kapitlet också slut.
  update public.night set ends_at = now() where id = v_night.id;
  if (select count(*) from public.night where chapter_id = v_night.chapter_id) >= 7 then
    update public.chapter set starts_at = least(starts_at, now() - interval '1 second'), ends_at = now()
     where id = v_night.chapter_id;
    v_chapter_done := true;
  end if;
  update public.chronicle set solo_date = solo_date + 1 where id = v_ch.id;

  -- Det som väntar en natt kommer en natt närmare.
  update public.delayed_consequence d set run_at = least(d.run_at, now()) - interval '1 second'
   where d.done_at is null and d.run_at <= now() + interval '1 day'
     and d.character_id in (select id from public.character where chronicle_id = v_ch.id);
  update public.delayed_consequence d set run_at = d.run_at - interval '1 day'
   where d.done_at is null and d.run_at > now()
     and d.character_id in (select id from public.character where chronicle_id = v_ch.id);
  update public.scenario_agenda g set due_at = g.due_at - interval '1 day'
    from public.scenario s
   where s.id = g.scenario_id and s.chronicle_id = v_ch.id and g.due_at > now();

  -- Staden räknar: natten stängs, följder faller ut, kapitlet avräknas.
  perform public.advance_time_all();

  v_event := public.new_event(v_ch.id, 'night.rested', 'character', p_character, '{}',
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.rested',
                      jsonb_build_object('chapter_done', v_chapter_done), '{}', 'feed');
  return jsonb_build_object('date', v_ch.solo_date + 1, 'chapter_done', v_chapter_done);
end;
$$;
revoke execute on function public.rest(uuid) from public, anon, authenticated;
grant execute on function public.rest(uuid) to service_role;

-- Städer som redan finns i enspelarläget får sitt datum.
update public.chronicle set solo_date = public.game_date() where mode = 'solo' and slug <> 'vinterhamn' and solo_date is null;

-- Nattens tidning: stadens vardag, som spelservern väljer ur innehållet när rollen vaknar.
create or replace function public.publish_daily_news(p_chronicle uuid, p_items jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  n integer := 0;
begin
  for e in select * from jsonb_array_elements(p_items) loop
    insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
    values (p_chronicle, 'Vinterhamns Tidning', e ->> 'headline', coalesce(e ->> 'body', ''),
            (select a.id from public.area a join public.district d on d.id = a.district_id
              where d.chronicle_id = p_chronicle and a.slug = e ->> 'area'),
            jsonb_build_object('daily', true));
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.publish_daily_news(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.publish_daily_news(uuid, jsonb) to service_role;
