-- Valets kontrakt: kvittot bygger på det som faktiskt hände, ett val verkställs en gång, och en story kan pausas.
--
-- * apply_story_effects returnerar varje effekt med verklig ändring (blod efter taket) och utfall (original
--   eller kopia, ny eller redan känd uppgift, startat eller oförändrat scenario).
-- * story_step tar en idempotensnyckel och den revision spelaren såg. Samma nyckel ger samma resultat igen
--   utan att något verkställs två gånger. En föråldrad revision ger STORY_STALE.
-- * Gå därifrån pausar storyn. Det som redan hänt står kvar, och den fortsätter där den slutade utan att
--   timmarna dras igen.
-- * Om två spelare sätter igång samma scenario samtidigt startar det en gång, och ingen av dem får fel.

alter table public.story_run drop constraint if exists story_run_status_check;
alter table public.story_run add constraint story_run_status_check check (status in ('active', 'paused', 'done', 'abandoned'));
alter table public.story_run add column revision integer not null default 0;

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
  v_extra jsonb;
  v_before integer;
  v_after integer;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  select a.id into v_area from public.area a join public.district d on d.id = a.district_id
   where a.slug = p_area_slug and d.chronicle_id = v_chronicle;
  perform 1 from public.character_sheet where character_id = p_character for update;
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    v_extra := '{}';
    case e ->> 'type'
      when 'blood' then
        select blood_cur into v_before from public.character_sheet where character_id = p_character;
        update public.character_sheet set blood_cur = greatest(0, least(p_blood_max, blood_cur + (e ->> 'amount')::int))
         where character_id = p_character
        returning blood_cur into v_after;
        v_extra := jsonb_build_object('applied', v_after - v_before);
      when 'willpower' then
        select willpower_cur into v_before from public.character_sheet where character_id = p_character;
        update public.character_sheet set willpower_cur = greatest(0, least(willpower_perm, willpower_cur + (e ->> 'amount')::int))
         where character_id = p_character
        returning willpower_cur into v_after;
        v_extra := jsonb_build_object('applied', v_after - v_before);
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
        v_extra := jsonb_build_object('result', case when found then 'new' else 'known' end);
      when 'evidence' then
        -- Originalet finns en gång i staden. Den som kommer efter får kopians kunskap.
        insert into public.evidence (chronicle_id, holder_character_id, summary, body, points_to_persona_id, source,
                                     story_key, found_by_character_id)
        values (v_chronicle, p_character, e ->> 'title', e ->> 'text',
                (select n.persona_id from public.npc n where n.chronicle_id = v_chronicle and n.slug = e ->> 'pointsTo'),
                'Funnet: ' || p_title, e ->> 'key', p_character)
        on conflict (chronicle_id, story_key) where story_key is not null do nothing;
        v_extra := jsonb_build_object('result', case when found then 'original' else 'copy' end,
                                      'copyTitle', e -> 'copy' ->> 'title');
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
        -- En spelares tråd har nått fram till scenariot. Bara ett planerat scenario startas, och om två spelare
        -- kommer fram samtidigt väntar den andra på låset och ser att det redan har startat.
        v_extra := jsonb_build_object('result', 'unchanged');
        if exists (select 1 from public.scenario s
                    where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and s.status = 'planned') then
          perform 1 from public.scenario s
           where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' for update;
          if exists (select 1 from public.scenario s
                      where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and s.status = 'planned') then
            perform public.scenario_set_status(s.id, 'active')
               from public.scenario s where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario';
            v_extra := jsonb_build_object('result', 'started');
          end if;
        end if;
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
    -- Det som faktiskt verkställdes: effekten med verklig ändring och utfall. Kvittot byggs av detta.
    v_applied := v_applied || jsonb_build_array(e || v_extra);
  end loop;
  return v_applied;
end;
$$;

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
  -- En pausad story fortsätter där rollen slutade. Timmarna är redan betalda.
  select id into v_id from public.story_run
   where character_id = p_character and story_id = p_story and status = 'paused'
   order by started_at desc limit 1;
  if v_id is not null then
    update public.story_run set status = 'active' where id = v_id;
    return v_id;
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

create or replace function public.story_step(
  p_run uuid, p_character uuid, p_next text, p_text text, p_roll jsonb, p_effects jsonb, p_area_slug text, p_blood_max integer,
  p_title text, p_from text default null, p_key text default null, p_revision integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.story_run;
  v_chronicle uuid;
  v_event bigint;
  v_applied jsonb := '[]';
  v_old jsonb;
  v_text text := p_text;
  v_copy jsonb;
begin
  select * into v_run from public.story_run where id = p_run and character_id = p_character for update;
  if v_run.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Samma avsikt igen, till exempel efter ett tappat svar: lämna samma resultat utan att verkställa något.
  if p_key is not null then
    select x into v_old from jsonb_array_elements(v_run.log) x where x ->> 'key' = p_key limit 1;
    if v_old is not null then
      return jsonb_build_object('replay', true, 'applied', coalesce(v_old -> 'applied', '[]'), 'text', v_old ->> 'text',
                                'roll', v_old -> 'roll', 'done', v_run.status = 'done');
    end if;
  end if;
  if v_run.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Ett val från en äldre bild av storyn verkställs inte.
  if (p_from is not null and v_run.node_id <> p_from) or (p_revision is not null and v_run.revision <> p_revision) then
    raise exception 'STORY_STALE' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  perform 1 from public.character_sheet where character_id = p_character for update;

  v_applied := public.apply_story_effects(p_character, p_effects, p_area_slug, p_blood_max, p_title, v_run.story_id);

  -- Om originalet redan var taget berättar texten om det rollen faktiskt hittade.
  select x into v_copy from jsonb_array_elements(v_applied) x
   where x ->> 'type' = 'evidence' and x ->> 'result' = 'copy' limit 1;
  if v_copy is not null then
    v_text := v_copy -> 'copy' ->> 'text';
  end if;

  update public.story_run
     set node_id = case when p_next = 'END' then node_id else p_next end,
         status = case when p_next = 'END' then 'done' else 'active' end,
         ended_at = case when p_next = 'END' then now() else null end,
         revision = revision + 1,
         log = log || jsonb_build_array(jsonb_build_object('text', v_text, 'roll', p_roll, 'at', now(), 'key', p_key,
                                                           'applied', v_applied))
   where id = p_run;

  if p_next = 'END' then
    v_event := public.new_event(v_chronicle, 'story.ended', 'story_run', p_run, jsonb_build_object('story', v_run.story_id),
                                jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'story.ended', jsonb_build_object('title', p_title, 'text', v_text),
                        '{}', 'feed');
  end if;
  return jsonb_build_object('replay', false, 'applied', v_applied, 'text', v_text, 'roll', p_roll, 'done', p_next = 'END');
end;
$$;

drop function if exists public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text, text);

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.apply_story_effects(uuid, jsonb, text, integer, text, text)',
    'public.start_story(uuid, text, integer, text, integer, text)',
    'public.story_step(uuid, uuid, text, text, jsonb, jsonb, text, integer, text, text, text, integer)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
