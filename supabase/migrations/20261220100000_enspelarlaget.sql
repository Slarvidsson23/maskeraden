-- Enspelarläget (Björn, 7 december): Maskeraden blir ett berättelsespel för en spelare. Det som är byggt för flera
-- spelare finns kvar men är avstängt. Krönikan bär inställningen; spelservern och gränssnittet läser den.
--
-- Också här: Backa i en berättelse (ett val utan slag och utan följd kan tas tillbaka), och tidningen visar de
-- senaste nyheterna oavsett hur gamla de är, så att den aldrig står tom.

alter table public.chronicle
  add column mode text not null default 'solo' check (mode in ('solo', 'multi'));

create or replace function public.game_mode()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select mode from public.chronicle where slug = 'vinterhamn'), 'solo');
$$;
grant execute on function public.game_mode() to anon, authenticated, service_role;

-- Varje steg minns varifrån det kom, så att ett rent steg kan tas tillbaka.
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
                                                           'applied', v_applied, 'from', v_run.node_id,
                                                           'next', p_next))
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

-- Backa: det senaste steget tas tillbaka om det inte hade något slag och inte ändrade något.
create or replace function public.story_back(p_run uuid, p_character uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.story_run;
  v_last jsonb;
begin
  select * into v_run from public.story_run where id = p_run and character_id = p_character for update;
  if v_run.id is null or v_run.status <> 'active' or jsonb_array_length(v_run.log) = 0 then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_last := v_run.log -> (jsonb_array_length(v_run.log) - 1);
  if v_last ->> 'from' is null or (v_last -> 'roll') is not null and jsonb_typeof(v_last -> 'roll') <> 'null'
     or jsonb_array_length(coalesce(v_last -> 'applied', '[]')) > 0 then
    raise exception 'CANNOT_UNDO' using errcode = 'P0001';
  end if;
  update public.story_run
     set node_id = v_last ->> 'from', revision = revision + 1, log = log - (jsonb_array_length(log) - 1)
   where id = p_run;
  return v_last ->> 'from';
end;
$$;
revoke execute on function public.story_back(uuid, uuid) from public, anon, authenticated;
grant execute on function public.story_back(uuid, uuid) to service_role;

-- Tidningen: de senaste nyheterna, hur gamla de än är.
create or replace function public.news_feed(p_character uuid)
returns table (medium text, headline text, body text, area text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select n.medium, n.headline, n.body, a.name, n.created_at
    from public.news_item n
    join public.character c on c.id = p_character and c.chronicle_id = n.chronicle_id
    left join public.area a on a.id = n.area_id
   where public.owns_character(p_character)
   order by n.created_at desc
   limit 20;
$$;
