-- Natten som ork och kapitel som följer berättelsen (resten av steg 2).
--
-- I en egen stad är natten inte alltid sex timmar. Den som vaknar mätt och med Viljan i behåll orkar en timme till;
-- den som vaknar hungrig eller utan Vilja orkar mindre (regelmotorns nightBudget räknar likadant). Ett kapitel tar
-- slut efter sju nätter, eller när huvudplottens fråga har avgjorts under kapitlet.

alter table public.character_night add column hours_max smallint not null default 6;

create or replace function public.night_budget(p_blood integer, p_blood_max integer, p_willpower integer, p_willpower_perm integer)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select (6
          - case when p_blood <= 2 then 1 else 0 end
          - case when p_willpower <= 0 then 1 else 0 end
          + case when p_blood >= p_blood_max - 1 and p_willpower >= p_willpower_perm then 1 else 0 end)::smallint;
$$;

create or replace function public.touch_night(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_night uuid;
  v_row public.character_night;
  v_blood smallint;
  v_event bigint;
  v_paused boolean;
  v_prev public.character_night;
  v_hours smallint := 6;
  v_sheet public.character_sheet;
begin
  select * into v_char from public.character where id = p_character;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Ett avstängt konto spelar inte. Spelaren får besked om hur länge.
  if v_char.account_id is not null and public.account_blocked(v_char.account_id) is not null then
    raise exception 'SUSPENDED' using errcode = 'P0001';
  end if;
  v_night := public.current_night(v_char.chronicle_id);
  insert into public.character_night (character_id, night_id) values (p_character, v_night)
  on conflict do nothing
  returning * into v_row;
  if v_row.character_id is null then
    select * into v_row from public.character_night where character_id = p_character and night_id = v_night;
    select blood_cur into v_blood from public.character_sheet where character_id = p_character;
    return jsonb_build_object('night_id', v_night, 'hours_left', v_row.hours_left, 'charged', false, 'blood', v_blood);
  end if;

  -- Förra natten rollpersonen var aktiv: överblivna timmar går till rutiner.
  select * into v_prev from public.character_night
   where character_id = p_character and night_id <> v_night
   order by first_active_at desc limit 1;

  -- Ny natt för rollpersonen. Under ett pauskapitel dras ingen nattkostnad.
  select c.kind = 'pause' into v_paused from public.night n join public.chapter c on c.id = n.chapter_id
   where n.id = v_night;
  update public.character_sheet
     set blood_cur = greatest(0, blood_cur - case when coalesce(v_paused, false) then 0 else 1 end)
   where character_id = p_character
  returning blood_cur into v_blood;
  -- I en egen stad är natten ork: hunger och Vilja avgör hur långt den räcker.
  if (select mode = 'solo' and solo_date is not null from public.chronicle where id = v_char.chronicle_id) then
    select * into v_sheet from public.character_sheet where character_id = p_character;
    v_hours := public.night_budget(v_blood, public.blood_pool_max(p_character), coalesce(v_sheet.willpower_cur, 0),
                                   coalesce(v_sheet.willpower_perm, 0));
  end if;
  update public.character_night set blood_paid = not coalesce(v_paused, false), hours_left = v_hours, hours_max = v_hours
   where character_id = p_character and night_id = v_night;

  v_event := public.new_event(v_char.chronicle_id, 'night.awake', 'character', p_character,
                              jsonb_build_object('night', v_night), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.awake',
                      jsonb_build_object('blood', v_blood, 'cost', case when coalesce(v_paused, false) then 0 else 1 end,
                                         'hours', v_hours),
                      '{}', 'feed');
  if v_blood <= 2 then
    perform public.emit(v_event, p_character, null, 'night.hungry', jsonb_build_object('blood', v_blood), '{}', 'notice');
  end if;
  return jsonb_build_object('night_id', v_night, 'hours_left', v_hours, 'charged', true, 'blood', v_blood,
                            'prev_night_id', v_prev.night_id, 'prev_hours_left', v_prev.hours_left);
end;
$$;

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
  -- Kapitlet tar slut efter sju nätter, eller när huvudplottens fråga har avgjorts under det.
  if (select count(*) from public.night where chapter_id = v_night.chapter_id) >= 7
     or exists (select 1 from public.scenario s join public.chapter k on k.id = v_night.chapter_id
                 where s.chronicle_id = v_ch.id and s.kind = 'main' and s.ended_at >= k.starts_at) then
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
