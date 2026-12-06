-- Mänskligheten: synder som sänker Humanity efter ett samvetsslag, det mänskliga bandet och ambitionen som
-- rollen väljer första natten, och insikter när rollen väljer det mänskliga trots att det kostar.

alter table public.character
  add column ambition text check (ambition in ('doman', 'upprattelse', 'hovet', 'sanningen', 'skydda')),
  add column tie_name text check (length(tie_name) between 2 and 40),
  add column tie_relation text check (tie_relation in ('syster', 'bror', 'mor', 'far', 'dotter', 'son', 'van',
                                                       'karlek', 'gudbarn')),
  add column tie_state text check (tie_state in ('tryggt', 'oroligt', 'hotat', 'forlorat'));

-- Insikter läses bara av ägaren. Ingen annan får veta vad rollen har valt när ingen såg.
create table public.insight (
  character_id uuid not null references public.character (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_.-]{2,80}$'),
  title text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (character_id, key)
);
alter table public.insight enable row level security;
create policy insight_read_own on public.insight for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.insight from anon, authenticated;

/** Ambitionen och bandet väljs en gång. Bandets läge ändras sedan bara av berättelserna. */
create or replace function public.choose_ambition(p_character uuid, p_ambition text, p_tie_name text, p_tie_relation text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.character where id = p_character and ambition is not null) then
    raise exception 'ALREADY_CHOSEN' using errcode = 'P0001';
  end if;
  update public.character
     set ambition = p_ambition, tie_name = nullif(trim(p_tie_name), ''), tie_relation = p_tie_relation,
         tie_state = case when nullif(trim(p_tie_name), '') is null then null else 'tryggt' end
   where id = p_character;
end;
$$;
revoke execute on function public.choose_ambition(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.choose_ambition(uuid, text, text, text) to service_role;

-- Berättelsernas effekter, med tre nya: humanity, tie och insight.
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
  v_npc_persona uuid;
  v_npc_character uuid;
  v_my_persona uuid;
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
      when 'boon' then
        -- En tjänst med en bifigur, överenskommen i berättelsen. Den gäller direkt och syns under Tjänster.
        v_extra := jsonb_build_object('result', 'unchanged');
        select pe.id, pe.character_id into v_npc_persona, v_npc_character
          from public.npc n join public.persona pe on pe.id = n.persona_id
         where n.chronicle_id = v_chronicle and n.slug = e ->> 'npc';
        v_my_persona := public.active_persona(p_character);
        if v_npc_character is not null and not exists (
             select 1 from public.boon b
              where b.terms = e ->> 'terms' and b.status in ('active', 'invoked')
                and ((b.creditor_character_id = p_character and b.debtor_character_id = v_npc_character)
                  or (b.debtor_character_id = p_character and b.creditor_character_id = v_npc_character))) then
          insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                                   debtor_persona_id, level, terms, proposed_by, status, secret, history)
          values (v_chronicle,
                  case when e ->> 'direction' = 'npc_owes' then p_character else v_npc_character end,
                  case when e ->> 'direction' = 'npc_owes' then v_my_persona else v_npc_persona end,
                  case when e ->> 'direction' = 'npc_owes' then v_npc_character else p_character end,
                  case when e ->> 'direction' = 'npc_owes' then v_npc_persona else v_my_persona end,
                  coalesce(e ->> 'level', 'trivial'), e ->> 'terms', 'creditor', 'active', true,
                  jsonb_build_array(jsonb_build_object('at', now(), 'what', 'Överenskommen i ' || p_title)));
          v_extra := jsonb_build_object('result', 'new');
        end if;
      when 'humanity' then
        -- Efter ett samvetsslag som misslyckades. Humanity 0 går till spelledningen: Odjuret tar över.
        select humanity into v_before from public.character_sheet where character_id = p_character;
        update public.character_sheet
           set humanity = greatest(0, least(10, humanity + (e ->> 'amount')::int)),
               virtues = case when (e ->> 'conscience') is null then virtues
                              else jsonb_set(virtues, '{conscience}',
                                             to_jsonb(greatest(1, coalesce((virtues ->> 'conscience')::int, 1)
                                                                + (e ->> 'conscience')::int))) end
         where character_id = p_character
        returning humanity into v_after;
        v_extra := jsonb_build_object('applied', v_after - v_before);
        if v_after = 0 and v_before > 0 then
          insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, status, result_view,
                                     profile_version, engine_version, resolved_at)
          values (public.uuid_v7(), 'story.' || p_source, p_character,
                  (select id from public.persona where character_id = p_character and is_primary), 'st_review',
                  jsonb_build_object('area', p_title, 'reason', 'Humanity 0: Odjuret tar över', 'humanity_check', true),
                  'story', 'story', now());
        end if;
      when 'tie' then
        update public.character set tie_state = e ->> 'state'
         where id = p_character and tie_name is not null and tie_state is distinct from 'forlorat';
      when 'insight' then
        insert into public.insight (character_id, key, title, text)
        values (p_character, e ->> 'key', e ->> 'title', e ->> 'text')
        on conflict (character_id, key) do nothing;
      else
        null;
    end case;
    -- Det som faktiskt verkställdes: effekten med verklig ändring och utfall. Kvittot byggs av detta.
    v_applied := v_applied || jsonb_build_array(e || v_extra);
  end loop;
  return v_applied;
end;
$$;

