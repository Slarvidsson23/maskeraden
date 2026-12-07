-- M2 efter granskningen: moraliska följder från det som hände, och alla följder av ett steg i samma transaktion.
--
-- 1. Relationer och rörelser skrevs tidigare i separata anrop efter berättelsesteget, så att ett avbrott mellan dem
--    kunde tappa en följd. Nu verkställer `apply_story_effects` dem själv: `story_step` sparar steget och alla dess
--    följder på en gång, och ett upprepat svar visar samma resultat utan att något görs två gånger.
-- 2. Hotet mot bandet är ett eget fält. Oroligt betyder att relationen har ändrats; hotat att någon i natten vet om
--    människan eller har gjort något. Båda kan gälla samtidigt, och en varm middag tar inte bort ett hot. Hotet
--    försvinner först när det hanteras (effekten `tie_threat`).

alter table public.character add column tie_threat boolean not null default false;

-- Bandets läge "hotat" blir hotfältet; relationens läge står kvar.
create or replace function game_private.tie_threat_split()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tie_state = 'hotat' and old.tie_state is distinct from 'hotat' then
    new.tie_threat := true;
    new.tie_state := coalesce(old.tie_state, 'oroligt');
  end if;
  if new.tie_state = 'forlorat' then
    new.tie_threat := false;
  end if;
  return new;
end;
$$;
revoke execute on function game_private.tie_threat_split() from public, anon, authenticated;

create trigger character_tie_threat
  before update of tie_state on public.character
  for each row execute function game_private.tie_threat_split();

-- Befintliga hotade band: hotet blir ett fält, relationen räknas som orolig.
update public.character set tie_threat = true, tie_state = 'oroligt' where tie_state = 'hotat';

alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_base;
revoke execute on function public.apply_story_effects_base(uuid, jsonb, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.apply_story_effects_base(uuid, jsonb, text, integer, text, text) to service_role;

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

-- Nattkompassen visar hotet mot bandet bredvid relationens läge.
create or replace function public.night_compass(p_character uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_ch public.chronicle;
  v_night public.night;
  v_chapter public.chapter;
  v_nights_in integer;
  v_main public.scenario;
  v_question jsonb;
  v_next jsonb := '[]';
  v_curve jsonb;
  v_exposure integer;
  v_humanity integer;
  v_court jsonb;
  v_claimed text;
begin
  if not public.owns_character(p_character) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_char from public.character where id = p_character;
  select * into v_ch from public.chronicle where id = v_char.chronicle_id;
  select * into v_night from public.night where id = public.current_night(v_ch.id);
  select * into v_chapter from public.chapter where id = v_night.chapter_id;
  select count(*)::int into v_nights_in from public.night where chapter_id = v_night.chapter_id;

  -- Kapitlets fråga: huvudplottens offentliga fråga, och hur långt de offentliga klockorna har gått.
  select * into v_main from public.scenario
   where chronicle_id = v_ch.id and kind = 'main' and is_public
   order by (status = 'active') desc, started_at desc nulls last limit 1;
  if v_main.id is not null then
    v_question := jsonb_build_object(
      'title', v_main.title,
      'question', v_main.question,
      'decided', v_main.status <> 'active',
      'share', coalesce((select round(100.0 * sum(value) / nullif(sum(steps), 0))::int
                           from public.scenario_clock where scenario_id = v_main.id and is_public), 0),
      'clocks', coalesce((select jsonb_agg(jsonb_build_object('label', label, 'value', value, 'steps', steps)
                                           order by key)
                            from public.scenario_clock where scenario_id = v_main.id and is_public), '[]'));
  end if;

  -- Nästa avgörande. I en egen stad tar kapitlet slut efter sju nätter, och då sammanträder hovet.
  if v_ch.mode = 'solo' then
    v_next := v_next || jsonb_build_array(jsonb_build_object(
      'kind', 'court',
      'nights', greatest(0, 7 - v_nights_in),
      'text', case when 7 - v_nights_in <= 0 then 'Hovet sammanträder när du har vilat i natt.'
                   else 'Hovet sammanträder och kapitlet avräknas.' end));
  else
    v_next := v_next || jsonb_build_array(jsonb_build_object(
      'kind', 'court',
      'nights', greatest(0, ceil(extract(epoch from (v_chapter.ends_at - now())) / 86400.0)::int),
      'text', 'Kapitlet avräknas.'));
  end if;
  -- Rollens egna löften: hon vet vad hon lovade och hur länge hon har på sig.
  v_next := v_next || coalesce((
    select jsonb_agg(jsonb_build_object(
             'kind', 'promise',
             'nights', greatest(0, ceil(extract(epoch from (d.run_at - now())) / 86400.0)::int),
             'text', d.effects -> 0 ->> 'promise') order by d.run_at)
      from public.delayed_consequence d
     where d.character_id = p_character and d.done_at is null and d.effects -> 0 ->> 'type' = 'unless'), '[]');

  -- Kurvorna: nätterna som har tagit slut, och hur det står till nu.
  select humanity into v_humanity from public.character_sheet where character_id = p_character;
  select coalesce(max(a.exposure), 0) into v_exposure from public.area a
    join public.district d on d.id = a.district_id where d.chronicle_id = v_ch.id;
  select coalesce(jsonb_agg(jsonb_build_object('date', n.date, 'humanity', cn.humanity, 'exposure', cn.exposure)
                            order by n.date), '[]')
    into v_curve
    from (select cn.* from public.character_night cn join public.night n2 on n2.id = cn.night_id
           where cn.character_id = p_character and cn.humanity is not null
           order by n2.date desc limit 14) cn
    join public.night n on n.id = cn.night_id;

  -- Vad hovet tror: den klan rollen säger sig tillhöra, hennes ställning, och vad de odöda hon har mött tror om henne.
  select claimed_clan into v_claimed from public.persona
   where character_id = p_character and is_primary and retired_at is null limit 1;
  v_court := jsonb_build_object(
    'claimed_clan', coalesce(v_claimed, v_char.true_clan),
    'standing', v_char.court_standing,
    'beliefs', coalesce((
      select jsonb_agg(jsonb_build_object('who', n.name, 'belief', b) order by n.name)
        from public.npc_memory m
        join public.npc n on n.id = m.npc_id and n.kind = 'vampire'
        cross join lateral unnest(m.beliefs) b
       where m.character_id = p_character), '[]'),
    'markers', (select count(*) filter (where positive) - count(*) filter (where not positive)
                  from public.status_marker where subject_character_id = p_character));

  return jsonb_build_object(
    'chapter', jsonb_build_object('number', v_chapter.number, 'night', v_nights_in, 'nights', 7,
                                  'title', v_chapter.title),
    'question', v_question,
    'next', v_next,
    'pending', (select count(*)::int from public.delayed_consequence d
                 where d.character_id = p_character and d.done_at is null
                   and d.effects -> 0 ->> 'type' is distinct from 'unless'),
    'court', v_court,
    'truth', jsonb_build_object('clan', v_char.true_clan, 'humanity', v_humanity, 'exposure', v_exposure,
                                'tie', v_char.tie_name, 'tie_state', v_char.tie_state, 'tie_threat', v_char.tie_threat),
    'curve', v_curve);
end;
$$;
revoke execute on function public.night_compass(uuid) from public, anon;
grant execute on function public.night_compass(uuid) to authenticated, service_role;
