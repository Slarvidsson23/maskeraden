-- Säsongerna går att spela till slut utan spelledare (Björn, 12 december). Ett huvudscenario i en egen stad avgörs
-- när kapitlet tar slut: med förslaget som finns (ur en berättelse, en vändpunkt eller ett ur), annars med det
-- förberedda utfallet när scenariot har gått sina kapitel. Berättelser kan lägga förslag med effekten `propose`.

create or replace function public.solo_resolve_scenarios(p_character uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  s public.scenario;
  v_o public.scenario_outcome;
  n integer := 0;
begin
  if (select mode from public.chronicle where id = v_chronicle) is distinct from 'solo' then
    return 0;
  end if;
  for s in select * from public.scenario
            where chronicle_id = v_chronicle and kind = 'main' and status in ('active', 'resolution')
            order by created_at for update loop
    v_o := null;
    if s.end_proposal like 'outcome:%' then
      select * into v_o from public.scenario_outcome
       where scenario_id = s.id and key = substr(s.end_proposal, 9);
    elsif s.end_proposal is not null or s.chapters_run >= s.max_chapters then
      select * into v_o from public.scenario_outcome where scenario_id = s.id and key = s.fallback_outcome;
    end if;
    if v_o.id is not null then
      perform public.scenario_resolve(s.id, v_o.id, coalesce(nullif(v_o.description, ''), v_o.title), 'Fursten');
      update public.scenario set ended_at = now() where id = s.id;
      n := n + 1;
    elsif s.end_proposal is not null or s.chapters_run >= s.max_chapters then
      update public.scenario set status = 'epilogue', ended_at = now(), resolution_text = 'Frågan avgjordes aldrig.',
             end_proposal = null, updated_at = now()
       where id = s.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;
revoke execute on function public.solo_resolve_scenarios(uuid) from public, anon, authenticated;
grant execute on function public.solo_resolve_scenarios(uuid) to service_role;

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
  v_harms integer;
  v_harpy uuid;
  v_harpy_label text;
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
      when 'standing' then
        -- Hovets samtal: en statusmarkör för något rollen gjorde inför hovet. Utgivaren är ingen person.
        -- En av stadens harpyor för det vidare; vem beror på händelsen, så att samma sak alltid har samma röst.
        -- Saknas harpyor (en äldre stad) är det samtalen i Elysium.
        select h.character_id, h.label into v_harpy, v_harpy_label
          from (select m.holder_character_id as character_id, pe.display_name || ', Harpya' as label, o.sort
                  from public.office o
                  join public.mandate m on m.office_id = o.id and m.revoked_at is null
                  join public.persona pe on pe.id = m.holder_persona_id
                 where o.chronicle_id = v_chronicle and o.kind = 'harpy') h
         order by md5(coalesce(p_source, '') || (e ->> 'label') || h.sort::text)
         limit 1;
        insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_character_id,
                                          issuer_label, positive, label, event_text, event_key, circle)
        select v_chronicle, p_character, pe.id, v_harpy, coalesce(v_harpy_label, 'Samtalen i Elysium'),
               coalesce((e ->> 'positive')::boolean, true),
               e ->> 'label', e ->> 'event', left(coalesce(p_source, '') || ':' || (e ->> 'label'), 80), 'camarilla'
          from public.persona pe
         where pe.character_id = p_character and pe.is_primary
        on conflict do nothing;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', case when found then 'new' else 'known' end));
      when 'propose' then
        -- Det rollen sa väger in när fursten avgör. Ett förslag ur en berättelse ersätter det som fanns.
        update public.scenario s set end_proposal = 'outcome:' || (e ->> 'outcome'), updated_at = now()
         where s.chronicle_id = (select chronicle_id from public.character where id = p_character)
           and s.slug = e ->> 'scenario' and s.status in ('active', 'resolution')
           and exists (select 1 from public.scenario_outcome o where o.scenario_id = s.id and o.key = e ->> 'outcome');
        v_applied := v_applied || jsonb_build_array(e);
      when 'deed' then
        -- En handling i rykte-biblioteket: spelservern räknar rykte, epitet och statusar ur loggen.
        insert into public.deed_log (character_id, deed, circles, night, source)
        values (p_character, e ->> 'deed',
                coalesce((select array_agg(x) from jsonb_array_elements_text(e -> 'circles') x), '{}'),
                public.character_date(p_character), p_source);
        v_applied := v_applied || jsonb_build_array(e);
      when 'affected' then
        -- Någon bär en följd av valet, också under syndens tröskel. Flaggan låter nästa möte känna av det.
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', true)
        on conflict (character_id, key) do update set value = true, set_at = now();
        insert into public.person_trace (character_id, person, key, kind, place, note, source)
        values (p_character, e ->> 'person', e ->> 'key', e ->> 'kind', e ->> 'place', e ->> 'note', p_source);
        -- Långt förfall (P2): upprepade skador ändrar rollens språk och möjligheter före nästa siffra.
        if e ->> 'kind' = 'skada' then
          select count(*)::int into v_harms from public.person_trace
           where character_id = p_character and kind = 'skada';
          if v_harms >= 3 then
            insert into public.character_flag (character_id, key, value) values (p_character, 'forfall.glider', true)
            on conflict (character_id, key) do update set value = true, set_at = now();
          end if;
          if v_harms >= 6 then
            insert into public.character_flag (character_id, key, value) values (p_character, 'forfall.kall', true)
            on conflict (character_id, key) do update set value = true, set_at = now();
          end if;
        end if;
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
