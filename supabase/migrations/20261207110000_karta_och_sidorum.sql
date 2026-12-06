-- Kartan (E1.4) och sidorum (E1.5). Kartan visar stadsdelar, områden och platser, aldrig var någon är.

alter table public.area add column map_x smallint check (map_x between 0 and 100),
                        add column map_y smallint check (map_y between 0 and 100);
alter table public.place add column map_x smallint check (map_x between 0 and 100),
                         add column map_y smallint check (map_y between 0 and 100);

-- Kartan så som rollpersonen ser den: områdenas status och hennes egen rätt, men inga personer.
create or replace function public.city_map(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else jsonb_build_object(
    'districts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'description', d.description)
                                            order by d.name)
                             from public.district d join public.character c on c.id = p_character
                                                    and c.chronicle_id = d.chronicle_id), '[]'),
    'areas', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'district_id', a.district_id, 'name', a.name, 'description', a.description, 'status', a.status,
        'x', a.map_x, 'y', a.map_y,
        'holder', case when a.holder_persona_id is null then null else public.persona_label(p_character, a.holder_persona_id) end,
        'mine', a.holder_character_id = p_character))
      from public.area a join public.district d on d.id = a.district_id
      join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id), '[]'))
  end;
$$;

-- =====================================================================
-- Sidorum
-- =====================================================================

-- Den som är i en scen kan dra sig undan till ett sidorum med några av dem hon ser. De andra ser att
-- de går, men inte vad som sägs där.
create or replace function public.create_side_room(p_character uuid, p_scene uuid, p_name text, p_personas uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scene public.scene;
  v_me public.scene_participant;
  v_room uuid;
  v_new uuid;
  v_event bigint;
  v_moved uuid[] := '{}';
  v_moved_personas uuid[] := '{}';
  r record;
begin
  select * into v_scene from public.scene where id = p_scene and status = 'open' for update;
  select * into v_me from public.scene_participant where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_scene.id is null or v_me.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if coalesce(array_length(p_personas, 1), 0) = 0 or array_length(p_personas, 1) > 8 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  insert into public.room (place_id, name, visibility) values (v_scene.place_id, p_name, 'hidden') returning id into v_room;
  insert into public.scene (chronicle_id, place_id, room_id, pace, host_persona_id)
  values (v_scene.chronicle_id, v_scene.place_id, v_room, v_scene.pace, v_me.persona_id) returning id into v_new;
  v_event := public.new_event(v_scene.chronicle_id, 'scene.side_room', 'scene', v_new,
                              jsonb_build_object('from', p_scene), jsonb_build_object('personaId', v_me.persona_id));

  -- Bara de som syns för den som tar initiativet följer med.
  for r in select * from public.active_participants(p_scene)
            where persona_id = any (p_personas) and character_id <> p_character
              and public.perceives(p_character, p_scene, character_id) loop
    v_moved := v_moved || r.character_id;
    v_moved_personas := v_moved_personas || r.persona_id;
  end loop;
  v_moved := v_moved || p_character;
  v_moved_personas := v_moved_personas || v_me.persona_id;

  -- De som stannar och ser dem ser dem gå undan tillsammans.
  for r in select * from public.active_participants(p_scene) where not (character_id = any (v_moved)) loop
    if public.perceives(r.character_id, p_scene, p_character) then
      perform public.emit(v_event, r.character_id, p_scene, 'scene.withdrew',
                          jsonb_build_object('room', p_name, 'count', array_length(v_moved, 1)), v_moved_personas);
    end if;
  end loop;
  update public.scene_participant set left_at = now()
   where scene_id = p_scene and character_id = any (v_moved) and left_at is null;
  insert into public.scene_participant (scene_id, character_id, persona_id)
  select v_new, sp.character_id, sp.persona_id from public.scene_participant sp
   where sp.scene_id = p_scene and sp.character_id = any (v_moved)
     and sp.left_at = (select max(left_at) from public.scene_participant x where x.scene_id = p_scene
                                                                            and x.character_id = sp.character_id);
  for r in select * from public.active_participants(v_new) loop
    perform public.emit(v_event, r.character_id, v_new, 'scene.in_side_room',
                        jsonb_build_object('room', p_name, 'present', to_jsonb(v_moved_personas)), v_moved_personas);
  end loop;
  if not exists (select 1 from public.active_participants(p_scene)) then
    update public.scene set status = 'closed', closed_at = now() where id = p_scene;
  end if;
  return v_new;
end;
$$;

revoke execute on function public.create_side_room(uuid, uuid, text, uuid[]) from public, anon, authenticated;
grant execute on function public.create_side_room(uuid, uuid, text, uuid[]) to service_role;
revoke execute on function public.city_map(uuid) from public, anon;
grant execute on function public.city_map(uuid) to authenticated, service_role;
