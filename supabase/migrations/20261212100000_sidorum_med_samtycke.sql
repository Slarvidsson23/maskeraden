-- Sidorum med samtycke: den som vill dra sig undan bjuder in, och den inbjudna säger ja eller nej.
-- Bifigurer följer med direkt. Den första som säger ja och den som bjöd in går till sidorummet
-- tillsammans; de som säger ja senare kommer efter.

create table public.side_room_invite (
  id uuid primary key default public.uuid_v7(),
  -- Alla inbjudningar från samma förslag delar grupp och sidorum.
  group_id uuid not null,
  scene_id uuid not null references public.scene (id) on delete cascade,
  from_character_id uuid not null references public.character (id) on delete cascade,
  from_persona_id uuid not null references public.persona (id),
  to_character_id uuid not null references public.character (id) on delete cascade,
  to_persona_id uuid not null references public.persona (id),
  name text not null check (length(name) between 2 and 60),
  room_scene_id uuid references public.scene (id),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index side_room_invite_to_idx on public.side_room_invite (to_character_id) where status = 'pending';
-- Inbjudningarna läses bara genom my_side_room_invites, som visar personas och aldrig rollperson-id.
alter table public.side_room_invite enable row level security;
revoke all on public.side_room_invite from anon, authenticated;

/** Flytta en rollperson från scenen till ett sidorum som redan finns. */
create or replace function public.enter_side_room(p_character uuid, p_scene uuid, p_room_scene uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sp public.scene_participant;
  v_chronicle uuid;
  v_event bigint;
  r record;
begin
  select * into v_sp from public.scene_participant
   where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_sp.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'scene.side_room', 'scene', p_room_scene,
                              jsonb_build_object('from', p_scene), jsonb_build_object('personaId', v_sp.persona_id));
  for r in select * from public.active_participants(p_scene) where character_id <> p_character loop
    if public.perceives(r.character_id, p_scene, p_character) then
      perform public.emit(v_event, r.character_id, p_scene, 'scene.withdrew',
                          jsonb_build_object('room', p_name, 'count', 1), array[v_sp.persona_id]);
    end if;
  end loop;
  update public.scene_participant set left_at = now()
   where scene_id = p_scene and character_id = p_character and left_at is null;
  insert into public.scene_participant (scene_id, character_id, persona_id) values (p_room_scene, p_character, v_sp.persona_id);
  for r in select * from public.active_participants(p_room_scene) loop
    perform public.emit(v_event, r.character_id, p_room_scene, 'scene.arrived', jsonb_build_object('persona_id', v_sp.persona_id),
                        array[v_sp.persona_id]);
  end loop;
  if not exists (select 1 from public.active_participants(p_scene)) then
    update public.scene set status = 'closed', closed_at = now() where id = p_scene;
  end if;
end;
$$;

/**
 * Föreslå att dra er undan. Bifigurer följer med direkt, spelare får en inbjudan.
 * Returnerar sidorummets scen om rollen redan har gått dit, annars null.
 */
create or replace function public.propose_side_room(p_character uuid, p_scene uuid, p_name text, p_personas uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.scene_participant;
  v_scene public.scene;
  v_group uuid := public.uuid_v7();
  v_npcs uuid[] := '{}';
  v_invited int := 0;
  v_room uuid;
  v_event bigint;
  r record;
begin
  select * into v_scene from public.scene where id = p_scene and status = 'open';
  select * into v_me from public.scene_participant where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_scene.id is null or v_me.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if coalesce(array_length(p_personas, 1), 0) = 0 or array_length(p_personas, 1) > 8 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  v_event := public.new_event(v_scene.chronicle_id, 'scene.side_room_invite', 'scene', p_scene,
                              jsonb_build_object('room', p_name), jsonb_build_object('personaId', v_me.persona_id));
  for r in select ap.*, c.is_npc from public.active_participants(p_scene) ap
             join public.character c on c.id = ap.character_id
            where ap.persona_id = any (p_personas) and ap.character_id <> p_character
              and public.perceives(p_character, p_scene, ap.character_id) loop
    if r.is_npc then
      v_npcs := v_npcs || r.persona_id;
    else
      insert into public.side_room_invite (group_id, scene_id, from_character_id, from_persona_id, to_character_id,
                                           to_persona_id, name)
      values (v_group, p_scene, p_character, v_me.persona_id, r.character_id, r.persona_id, p_name);
      perform public.emit(v_event, r.character_id, p_scene, 'scene.side_room_invite',
                          jsonb_build_object('persona_id', v_me.persona_id, 'room', p_name), array[v_me.persona_id]);
      v_invited := v_invited + 1;
    end if;
  end loop;
  if v_invited = 0 and coalesce(array_length(v_npcs, 1), 0) = 0 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  -- Bifigurer säger inte nej. Finns det någon, går rollen och de dit direkt.
  if coalesce(array_length(v_npcs, 1), 0) > 0 then
    v_room := public.create_side_room(p_character, p_scene, p_name, v_npcs);
    update public.side_room_invite set room_scene_id = v_room where group_id = v_group;
  end if;
  return jsonb_build_object('roomSceneId', v_room, 'invited', v_invited);
end;
$$;

/** Svara på en inbjudan. Ja: du går till sidorummet, och den som bjöd in följer med om hen inte redan är där. */
create or replace function public.answer_side_room(p_character uuid, p_invite uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.side_room_invite;
  v_room uuid;
  v_event bigint;
  v_chronicle uuid;
begin
  select * into v from public.side_room_invite where id = p_invite and to_character_id = p_character for update;
  if v.id is null or v.status <> 'pending' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- En inbjudan gäller en kvart, och bara medan båda är kvar i scenen.
  if v.created_at < now() - interval '15 minutes'
     or not exists (select 1 from public.scene_participant where scene_id = v.scene_id
                     and character_id = p_character and left_at is null) then
    update public.side_room_invite set status = 'expired', answered_at = now() where id = v.id;
    raise exception 'EXPIRED' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.scene where id = v.scene_id;
  if not p_accept then
    update public.side_room_invite set status = 'declined', answered_at = now() where id = v.id;
    v_event := public.new_event(v_chronicle, 'scene.side_room_declined', 'scene', v.scene_id,
                                '{}', jsonb_build_object('personaId', v.to_persona_id));
    perform public.emit(v_event, v.from_character_id, v.scene_id, 'scene.side_room_declined',
                        jsonb_build_object('persona_id', v.to_persona_id, 'room', v.name), array[v.to_persona_id]);
    return null;
  end if;
  select room_scene_id into v_room from public.side_room_invite where group_id = v.group_id and room_scene_id is not null limit 1;
  if v_room is null then
    -- Den som bjöd in har gått därifrån: inbjudan gäller inte längre.
    if not exists (select 1 from public.scene_participant where scene_id = v.scene_id
                    and character_id = v.from_character_id and left_at is null) then
      update public.side_room_invite set status = 'expired', answered_at = now() where id = v.id;
      raise exception 'EXPIRED' using errcode = 'P0001';
    end if;
    v_room := public.create_side_room(v.from_character_id, v.scene_id, v.name, array[v.to_persona_id]);
    update public.side_room_invite set room_scene_id = v_room where group_id = v.group_id;
  else
    perform public.enter_side_room(p_character, v.scene_id, v_room, v.name);
  end if;
  update public.side_room_invite set status = 'accepted', answered_at = now() where id = v.id;
  return v_room;
end;
$$;

/** Inbjudningar till sidorum som väntar på rollens svar. Visar bara personas. */
create or replace function public.my_side_room_invites(p_character uuid)
returns table (id uuid, room text, from_label text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.name, public.persona_label(p_character, i.from_persona_id), i.created_at
    from public.side_room_invite i
   where i.to_character_id = p_character and i.status = 'pending'
     and i.created_at > now() - interval '15 minutes'
     and public.owns_character(p_character)
   order by i.created_at;
$$;

revoke execute on function public.enter_side_room(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.propose_side_room(uuid, uuid, text, uuid[]) from public, anon, authenticated;
revoke execute on function public.answer_side_room(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.enter_side_room(uuid, uuid, uuid, text) to service_role;
grant execute on function public.propose_side_room(uuid, uuid, text, uuid[]) to service_role;
grant execute on function public.answer_side_room(uuid, uuid, boolean) to service_role;
revoke execute on function public.my_side_room_invites(uuid) from public, anon;
grant execute on function public.my_side_room_invites(uuid) to authenticated, service_role;
