-- Första natten i Vinterhamn: tråden för ensamspel.
-- En story som rollen gick ifrån kan börjas om, och en spelares tråd kan sätta igång ett planerat scenario.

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
  -- En story som rollen gick ifrån räknas inte: den kan börjas om, och kostar då timmar igen.
  if (p_cooldown = 'once' and exists (select 1 from public.story_run where character_id = p_character and story_id = p_story
                                                                     and status <> 'abandoned'))
     or (p_cooldown = 'chapter' and exists (select 1 from public.story_run where character_id = p_character
                                            and story_id = p_story and chapter_id = v_chapter
                                            and status <> 'abandoned')) then
    raise exception 'STORY_COOLDOWN' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, p_hours);
  insert into public.story_run (character_id, story_id, story_version, chapter_id, node_id)
  values (p_character, p_story, p_version, v_chapter, p_entry)
  returning id into v_id;
  return v_id;
end;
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
      when 'scenario_start' then
        -- En spelares tråd har nått fram till scenariot. Bara ett planerat scenario startas.
        perform public.scenario_set_status(s.id, 'active')
           from public.scenario s
          where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and s.status = 'planned';
      when 'ripple' then
        -- En ring på vattnet: syns i staden först när tillräckligt många har gjort något liknande.
        insert into public.ripple_mark (ripple_id, character_id, note)
        select p.id, p_character, coalesce(e ->> 'note', '')
          from public.scenario_ripple p join public.scenario s on s.id = p.scenario_id
         where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and p.key = e ->> 'key' and p.fired_at is null
        on conflict do nothing;
      else
        null;
    end case;
    v_applied := v_applied || jsonb_build_array(e ->> 'type');
  end loop;
  return v_applied;
end;
$$;

do $$
begin
  revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
  grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
  revoke execute on function public.start_story(uuid, text, integer, text, integer, text) from public, anon, authenticated;
  grant execute on function public.start_story(uuid, text, integer, text, integer, text) to service_role;
end;
$$;
