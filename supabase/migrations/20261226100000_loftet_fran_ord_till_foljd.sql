-- Löftet från ord till följd (korrigeringsplanen 12 december, P0).
-- 1. Ett löfte får högst ett utfall: samma löfte läggs inte till två gånger medan det står öppet.
-- 2. Ett löfte kan omförhandlas i förväg. Flaggan `renegotiated` avgör det direkt, utan att följden för ett brutet
--    löfte körs, och rollen får veta att det står som omförhandlat.
-- 3. Löfteslistan visar också det som har avgjorts den senaste veckan, med läget i ord (väntar, hållet, brutet,
--    omförhandlat) och scenen där löftet hålls.

-- Dubbletter som redan står öppna avgörs som en: den äldsta gäller.
update public.delayed_consequence d set done_at = now()
 where d.done_at is null and d.effects -> 0 ->> 'type' = 'unless'
   and exists (select 1 from public.delayed_consequence o
                where o.character_id = d.character_id and o.done_at is null and o.id < d.id
                  and o.effects -> 0 ->> 'type' = 'unless'
                  and o.effects -> 0 ->> 'flag' = d.effects -> 0 ->> 'flag');

create or replace function public.promise_kept_now()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  v_event bigint;
  v_chronicle uuid;
  v_kind text;
begin
  if not new.value then
    return new;
  end if;
  select chronicle_id into v_chronicle from public.character where id = new.character_id;
  for d in select * from public.delayed_consequence
            where character_id = new.character_id and done_at is null
              and effects -> 0 ->> 'type' = 'unless'
              and (effects -> 0 ->> 'flag' = new.key or effects -> 0 ->> 'renegotiated' = new.key)
            for update loop
    v_kind := case when d.effects -> 0 ->> 'flag' = new.key then 'story.promise_kept'
                   else 'story.promise_renegotiated' end;
    update public.delayed_consequence set done_at = now() where id = d.id;
    v_event := public.new_event(v_chronicle, v_kind, 'character', d.character_id, '{}',
                                jsonb_build_object('system', 'story'));
    perform public.emit(v_event, d.character_id, null, v_kind,
                        jsonb_build_object('title', d.title, 'text', d.effects -> 0 ->> 'promise'), '{}', 'notice');
  end loop;
  return new;
end;
$$;
revoke execute on function public.promise_kept_now() from public, anon, authenticated;

create or replace function public.my_promises(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'text', d.effects -> 0 ->> 'promise', 'due_at', d.run_at, 'title', d.title, 'scene', d.effects -> 0 ->> 'scene',
    'kept', s.kept,
    'status', case when s.kept then 'hallet'
                   when s.renegotiated then 'omforhandlat'
                   when d.done_at is null then 'vantar'
                   else 'brutet' end)
    order by d.done_at is not null, d.run_at), '[]'::jsonb)
  from public.delayed_consequence d
  cross join lateral (
    select coalesce((select f.value from public.character_flag f
                      where f.character_id = p_character and f.key = d.effects -> 0 ->> 'flag'), false) as kept,
           coalesce((select f.value from public.character_flag f
                      where f.character_id = p_character and f.key = d.effects -> 0 ->> 'renegotiated'), false)
             as renegotiated
  ) s
  where d.character_id = p_character and d.effects -> 0 ->> 'type' = 'unless'
    and (d.done_at is null or d.done_at > now() - interval '7 days')
    and public.owns_character(p_character);
$$;
revoke execute on function public.my_promises(uuid) from public, anon;
grant execute on function public.my_promises(uuid) to authenticated, service_role;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  v_rest jsonb := '[]';
  v_applied jsonb := '[]';
  v_ok boolean;
  v_cost integer;
  v_have integer;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'relation' then
        perform public.relate(p_character, e ->> 'npc', coalesce((e ->> 'trust')::int, 0),
                              coalesce(e ->> 'belief', ''), coalesce(e ->> 'note', ''),
                              coalesce((e ->> 'respect')::int, 0), coalesce((e ->> 'loyalty')::int, 0));
        v_applied := v_applied || jsonb_build_array(e);
      when 'business' then
        v_ok := public.business_story_effect(p_character, e ->> 'slug', coalesce((e ->> 'loyalty')::int, 0),
                                             coalesce((e ->> 'visibility')::int, 0), coalesce((e ->> 'level')::int, 0),
                                             coalesce((e ->> 'capital')::int, 0), coalesce(e ->> 'note', ''));
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', case when v_ok then 'done' else 'unchanged' end));
      when 'capital' then
        -- Något i berättelsen kostar pengar. Har rollen mindre dras det hon har; kvittot säger hur mycket.
        v_cost := least(0, coalesce((e ->> 'amount')::int, 0));
        v_have := coalesce((select capital from public.purse where character_id = p_character), 0);
        v_cost := greatest(v_cost, -greatest(v_have, 0));
        if v_cost < 0 then
          perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'purchase', v_cost, 0, null, 0,
                                   coalesce(e ->> 'note', ''));
        end if;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('paid', -v_cost));
      when 'later' then
        -- Ett löfte får högst ett utfall: ett val som sparas två gånger, eller en scen som körs igen efter en
        -- omladdning, lägger inte till ett andra löfte med samma flagga medan det första står öppet.
        if e -> 'effects' -> 0 ->> 'type' = 'unless'
           and exists (select 1 from public.delayed_consequence d
                        where d.character_id = p_character and d.done_at is null
                          and d.effects -> 0 ->> 'type' = 'unless'
                          and d.effects -> 0 ->> 'flag' = e -> 'effects' -> 0 ->> 'flag') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          v_rest := v_rest || jsonb_build_array(e);
        end if;
      when 'affected' then
        -- Någon bär en följd av valet, också under syndens tröskel. Flaggan låter nästa möte känna av det.
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', true)
        on conflict (character_id, key) do update set value = true, set_at = now();
        insert into public.person_trace (character_id, person, key, kind, place, note, source)
        values (p_character, e ->> 'person', e ->> 'key', e ->> 'kind', e ->> 'place', e ->> 'note', p_source);
        v_applied := v_applied || jsonb_build_array(e);
      when 'tie_threat' then
        update public.character set tie_threat = coalesce((e ->> 'active')::boolean, false)
         where id = p_character and tie_name is not null and tie_state is distinct from 'forlorat';
        v_applied := v_applied || jsonb_build_array(e);
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_base(p_character, v_rest, p_area_slug, p_blood_max, p_title,
                                                      p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
