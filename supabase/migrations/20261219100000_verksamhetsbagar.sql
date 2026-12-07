-- Verksamhetsbågar: berättelser för den som äger en rörelse, där föreståndaren och människorna får en egen
-- historia. En följd för rörelsen verkställs bara om rollen fortfarande äger den. Kapitalet tas bara så långt det
-- räcker.
create or replace function public.business_story_effect(p_character uuid, p_slug text, p_loyalty integer,
                                                        p_visibility integer, p_level integer, p_capital integer,
                                                        p_note text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_cost integer;
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character for update of bb;
  if b.id is null then
    return false;
  end if;
  update public.business
     set keeper_loyalty = greatest(0, least(5, keeper_loyalty + greatest(-2, least(2, p_loyalty)))),
         visibility = greatest(0, least(5, visibility + greatest(-2, least(2, p_visibility)))),
         level = greatest(1, least(5, level + greatest(-1, least(1, p_level))))
   where id = b.id;
  if p_capital < 0 then
    v_cost := least(-p_capital, coalesce((select capital from public.purse where character_id = p_character), 0));
    if v_cost > 0 then
      perform public.purse_add(p_character, public.current_chapter(b.chronicle_id), 'business', -v_cost, 0, null, 0,
                               b.name || ': ' || left(p_note, 60));
    end if;
  end if;
  return true;
end;
$$;
revoke execute on function public.business_story_effect(uuid, text, integer, integer, integer, integer, text)
  from public, anon, authenticated;
grant execute on function public.business_story_effect(uuid, text, integer, integer, integer, integer, text)
  to service_role;

-- Fördröjda följder kan gälla en rörelse.
create or replace function public.run_delayed_consequences()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  n integer := 0;
  v_event bigint;
  v_chronicle uuid;
  v_kept boolean;
  v_promise boolean;
begin
  for d in select * from public.delayed_consequence where done_at is null and run_at <= now()
            for update skip locked loop
    v_promise := d.effects -> 0 ->> 'type' = 'unless';
    v_kept := v_promise and coalesce((select value from public.character_flag
                                       where character_id = d.character_id and key = d.effects -> 0 ->> 'flag'), false);
    if not v_kept then
      perform public.apply_story_effects(d.character_id, case when v_promise then d.effects - 0 else d.effects end,
                                         d.area_slug, d.blood_max, d.title, d.source);
      -- Följder för rörelser verkställs här, eftersom apply_story_effects inte känner dem.
      perform public.business_story_effect(d.character_id, x ->> 'slug', coalesce((x ->> 'loyalty')::int, 0),
                                           coalesce((x ->> 'visibility')::int, 0), coalesce((x ->> 'level')::int, 0),
                                           coalesce((x ->> 'capital')::int, 0), coalesce(x ->> 'note', ''))
         from jsonb_array_elements(d.effects) x
        where x ->> 'type' = 'business';
    end if;
    update public.delayed_consequence set done_at = now() where id = d.id;
    select chronicle_id into v_chronicle from public.character where id = d.character_id;
    if v_kept then
      v_event := public.new_event(v_chronicle, 'story.promise_kept', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.promise_kept',
                          jsonb_build_object('title', d.title, 'text', d.effects -> 0 ->> 'promise'), '{}', 'notice');
    elsif d.note <> '' then
      v_event := public.new_event(v_chronicle, 'story.later', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.later', jsonb_build_object('title', d.title, 'text', d.note),
                          '{}', 'notice');
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;
