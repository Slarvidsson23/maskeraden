-- Konflikt mellan spelare: en strid som går tur för tur i en scen. Båda väljer inför varje tur, utan att
-- se den andras val, och kan ge upp när som helst. Regelmotorn (konflikt.ts) räknar turen i spelservern.
-- Skada stannar kvar på rollbladet efter striden och läks med blod.

alter table public.character_sheet
  add column health_bashing smallint not null default 0 check (health_bashing between 0 and 7),
  add column health_lethal smallint not null default 0 check (health_lethal between 0 and 7),
  add column health_agg smallint not null default 0 check (health_agg between 0 and 7);

create table public.conflict (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id) on delete cascade,
  scene_id uuid not null references public.scene (id) on delete cascade,
  goal text not null check (goal in ('retirera', 'sla-ut')),
  -- Hur mycket ny skada som avgör striden. Sätts av den anfallnas konsekvensnivå och visas aldrig.
  stop_limit smallint not null check (stop_limit in (3, 7)),
  a_character_id uuid not null references public.character (id) on delete cascade,
  a_persona_id uuid not null references public.persona (id),
  b_character_id uuid not null references public.character (id) on delete cascade,
  b_persona_id uuid not null references public.persona (id),
  a_weapon text not null default 'hand',
  b_weapon text not null default 'hand',
  a_state jsonb not null,
  b_state jsonb not null,
  turn integer not null default 1,
  window_ends_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'ended')),
  winner text check (winner in ('a', 'b')),
  reason text check (reason in ('gav-upp', 'drevs-bort', 'utslagen', 'oavgjort', 'avbruten')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index conflict_open_a_idx on public.conflict (a_character_id) where status = 'open';
create index conflict_open_b_idx on public.conflict (b_character_id) where status = 'open';

create table public.conflict_declaration (
  conflict_id uuid not null references public.conflict (id) on delete cascade,
  turn integer not null,
  side text not null check (side in ('a', 'b')),
  declaration jsonb not null,
  created_at timestamptz not null default now(),
  primary key (conflict_id, turn, side)
);

-- Konflikterna läses bara genom my_conflict, som visar personas och aldrig den andras val, blod,
-- konsekvensnivå eller rollperson-id.
alter table public.conflict enable row level security;
alter table public.conflict_declaration enable row level security;
revoke all on public.conflict, public.conflict_declaration from anon, authenticated;

/** Pågående konflikt för en rollperson, eller null. En strid som ingen har rört på en timme räknas inte. */
create or replace function public.open_conflict_of(p_character uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.conflict
   where status = 'open' and (a_character_id = p_character or b_character_id = p_character)
     and window_ends_at > now() - interval '1 hour'
   limit 1;
$$;

/**
 * Starta en konflikt. Spelservern har räknat lägena (blod och skada som rollerna bär in) och gränsen.
 * Den som anfaller deklarerar första turen direkt. Anfallet bryter en Obfuscate-mask.
 */
create or replace function public.start_conflict(
  p_character uuid, p_scene uuid, p_target_persona uuid, p_goal text, p_limit smallint,
  p_a_state jsonb, p_b_state jsonb, p_weapon text, p_declaration jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scene public.scene;
  v_me public.scene_participant;
  v_target record;
  v_conflict uuid;
  v_event bigint;
  r record;
begin
  select * into v_scene from public.scene where id = p_scene and status = 'open';
  select * into v_me from public.scene_participant where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_scene.id is null or v_me.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.place where id = v_scene.place_id and is_elysium) then
    raise exception 'ELYSIUM' using errcode = 'P0001';
  end if;
  select ap.*, c.is_npc into v_target from public.active_participants(p_scene) ap
    join public.character c on c.id = ap.character_id
   where ap.persona_id = p_target_persona and ap.character_id <> p_character;
  if v_target.character_id is null or not public.perceives(p_character, p_scene, v_target.character_id) then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if v_target.is_npc then
    raise exception 'NPC_CONFLICT' using errcode = 'P0001';
  end if;
  -- Den som har blockerat dig går inte att anfalla. Felet säger inte varför.
  if public.is_blocked(v_target.character_id, v_me.persona_id) or public.is_blocked(p_character, p_target_persona) then
    raise exception 'SCENE_RULE' using errcode = 'P0001';
  end if;
  if public.open_conflict_of(p_character) is not null or public.open_conflict_of(v_target.character_id) is not null then
    raise exception 'IN_CONFLICT' using errcode = 'P0001';
  end if;

  perform public.reveal_in_scene(p_character, p_scene);
  insert into public.conflict (chronicle_id, scene_id, goal, stop_limit, a_character_id, a_persona_id, b_character_id,
                               b_persona_id, a_weapon, a_state, b_state, window_ends_at)
  values (v_scene.chronicle_id, p_scene, p_goal, p_limit, p_character, v_me.persona_id, v_target.character_id,
          p_target_persona, p_weapon, p_a_state, p_b_state, now() + interval '10 minutes')
  returning id into v_conflict;
  insert into public.conflict_declaration (conflict_id, turn, side, declaration) values (v_conflict, 1, 'a', p_declaration);

  v_event := public.new_event(v_scene.chronicle_id, 'conflict.started', 'conflict', v_conflict,
                              jsonb_build_object('goal', p_goal), jsonb_build_object('personaId', v_me.persona_id));
  for r in select * from public.active_participants(p_scene) loop
    if r.character_id in (p_character, v_target.character_id)
       or public.perceives(r.character_id, p_scene, p_character) then
      perform public.emit(v_event, r.character_id, p_scene, 'conflict.started',
                          jsonb_build_object('a', v_me.persona_id, 'b', p_target_persona,
                                             'goal', case when r.character_id in (p_character, v_target.character_id)
                                                          then p_goal end),
                          array[v_me.persona_id, p_target_persona]);
    end if;
  end loop;
  return v_conflict;
end;
$$;

/**
 * Lämna ditt val för turen, eller (med null) be om att turen avgörs när tiden är ute. Returnerar det
 * spelservern behöver för att räkna turen när båda har valt eller tiden har gått ut, annars ready=false.
 */
create or replace function public.declare_in_conflict(p_character uuid, p_conflict uuid, p_turn integer, p_declaration jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.conflict;
  v_side text;
  v_a jsonb;
  v_b jsonb;
begin
  select * into v from public.conflict where id = p_conflict for update;
  if v.id is null or p_character not in (v.a_character_id, v.b_character_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v.status <> 'open' or v.turn <> p_turn then
    raise exception 'CONFLICT_STALE' using errcode = 'P0001';
  end if;
  v_side := case when p_character = v.a_character_id then 'a' else 'b' end;
  if p_declaration is not null then
    insert into public.conflict_declaration (conflict_id, turn, side, declaration)
    values (v.id, v.turn, v_side, p_declaration)
    on conflict (conflict_id, turn, side) do update set declaration = excluded.declaration, created_at = now();
  end if;
  select declaration into v_a from public.conflict_declaration where conflict_id = v.id and turn = v.turn and side = 'a';
  select declaration into v_b from public.conflict_declaration where conflict_id = v.id and turn = v.turn and side = 'b';
  if (v_a is null or v_b is null) and v.window_ends_at > now() then
    return jsonb_build_object('ready', false);
  end if;
  return jsonb_build_object(
    'ready', true, 'turn', v.turn, 'limit', v.stop_limit,
    'a', jsonb_build_object('character', v.a_character_id, 'weapon', v.a_weapon, 'state', v.a_state, 'declaration', v_a),
    'b', jsonb_build_object('character', v.b_character_id, 'weapon', v.b_weapon, 'state', v.b_state, 'declaration', v_b));
end;
$$;

/** Skadan och blodet efter en tur skrivs till rollbladet. */
create or replace function public.conflict_write_sheet(p_character uuid, p_state jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.character_sheet
     set blood_cur = greatest(0, (p_state ->> 'blood')::int),
         health_agg = least(7, (p_state ->> 'agg')::int),
         health_lethal = least(7 - least(7, (p_state ->> 'agg')::int), (p_state ->> 'lethal')::int),
         health_bashing = least(7 - least(7, (p_state ->> 'agg')::int + (p_state ->> 'lethal')::int),
                                (p_state ->> 'bashing')::int)
   where character_id = p_character;
$$;

/**
 * Spara en avgjord tur. Bara en gång per tur: ett andra anrop för samma tur avvisas. Loggen går till de två
 * och till dem i scenen som uppfattar någon av dem. Den som förlorar lämnar platsen.
 */
create or replace function public.resolve_conflict_turn(
  p_conflict uuid, p_turn integer, p_a_state jsonb, p_b_state jsonb, p_a_weapon text, p_b_weapon text,
  p_lines jsonb, p_winner text, p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.conflict;
  v_event bigint;
  v_loser uuid;
  r record;
begin
  select * into v from public.conflict where id = p_conflict for update;
  if v.id is null or v.status <> 'open' or v.turn <> p_turn then
    raise exception 'CONFLICT_STALE' using errcode = 'P0001';
  end if;
  update public.conflict
     set a_state = p_a_state, b_state = p_b_state, a_weapon = p_a_weapon, b_weapon = p_b_weapon,
         turn = case when p_reason is null then turn + 1 else turn end,
         window_ends_at = now() + interval '10 minutes',
         status = case when p_reason is null then 'open' else 'ended' end,
         winner = p_winner, reason = p_reason,
         ended_at = case when p_reason is null then null else now() end
   where id = v.id;
  perform public.conflict_write_sheet(v.a_character_id, p_a_state);
  perform public.conflict_write_sheet(v.b_character_id, p_b_state);

  v_event := public.new_event(v.chronicle_id, 'conflict.turn', 'conflict', v.id,
                              jsonb_build_object('turn', p_turn, 'reason', p_reason), '{}');
  for r in select * from public.active_participants(v.scene_id) loop
    if r.character_id in (v.a_character_id, v.b_character_id)
       or public.perceives(r.character_id, v.scene_id, v.a_character_id)
       or public.perceives(r.character_id, v.scene_id, v.b_character_id) then
      perform public.emit(v_event, r.character_id, v.scene_id, 'conflict.turn',
                          jsonb_build_object('a', v.a_persona_id, 'b', v.b_persona_id, 'turn', p_turn,
                                             'lines', p_lines, 'ended', p_reason is not null),
                          array[v.a_persona_id, v.b_persona_id]);
    end if;
  end loop;

  if p_winner is not null then
    v_loser := case when p_winner = 'a' then v.b_character_id else v.a_character_id end;
    perform public.leave_scene(v_loser, v.scene_id);
  end if;
end;
$$;

/** Avbryt rollpersonens konflikt, till exempel när hon lämnar platsen. Ingen vinner. */
create or replace function public.abandon_conflict(p_character uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conflict set status = 'ended', reason = 'avbruten', ended_at = now()
   where status = 'open' and (a_character_id = p_character or b_character_id = p_character);
end;
$$;

-- Den som går ifrån en strid lämnar den. Det som redan har hänt står kvar.
create or replace function public.conflict_on_leave()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.left_at is not null and old.left_at is null then
    update public.conflict set status = 'ended', reason = 'avbruten', ended_at = now()
     where status = 'open' and scene_id = new.scene_id
       and (a_character_id = new.character_id or b_character_id = new.character_id);
  end if;
  return new;
end;
$$;
create trigger scene_participant_conflict after update of left_at on public.scene_participant
  for each row execute function public.conflict_on_leave();

/**
 * Rollpersonens pågående konflikt, som hon ser den: den andra som persona, målet, turen, tiden kvar, sitt
 * eget val och om den andra har valt (men aldrig vad). Den andras hälsa visas som den syns: ett ord.
 */
create or replace function public.my_conflict(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'id', c.id,
           'scene_id', c.scene_id,
           'side', s.side,
           'attacker', s.side = 'a',
           'other_persona_id', case when s.side = 'a' then c.b_persona_id else c.a_persona_id end,
           'other_label', public.persona_label(p_character, case when s.side = 'a' then c.b_persona_id else c.a_persona_id end),
           'goal', c.goal,
           'turn', c.turn,
           'window_ends_at', c.window_ends_at,
           'weapon', case when s.side = 'a' then c.a_weapon else c.b_weapon end,
           'mine', (select d.declaration from public.conflict_declaration d
                     where d.conflict_id = c.id and d.turn = c.turn and d.side = s.side),
           'other_ready', exists (select 1 from public.conflict_declaration d
                                   where d.conflict_id = c.id and d.turn = c.turn and d.side <> s.side),
           'my_damage', (select (x ->> 'agg')::int + (x ->> 'lethal')::int + (x ->> 'bashing')::int
                           from (select case when s.side = 'a' then c.a_state else c.b_state end as x) q),
           'my_blood', (case when s.side = 'a' then c.a_state else c.b_state end ->> 'blood')::int,
           'other_damage', (select (x ->> 'agg')::int + (x ->> 'lethal')::int + (x ->> 'bashing')::int
                              from (select case when s.side = 'a' then c.b_state else c.a_state end as x) q))
    from public.conflict c
    cross join lateral (select case when c.a_character_id = p_character then 'a' else 'b' end as side) s
   where c.id = public.open_conflict_of(p_character)
     and public.owns_character(p_character)
   limit 1;
$$;

/** Läk slag- och dödlig skada med blod utanför strid: en nivå per blodpoäng, slagskada först. */
create or replace function public.heal_wounds(p_character uuid, p_levels integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.character_sheet;
  v_kind text;
  v_n integer;
  v_b integer;
  v_l integer;
begin
  if p_levels < 1 or p_levels > 7 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if public.open_conflict_of(p_character) is not null then
    raise exception 'IN_CONFLICT' using errcode = 'P0001';
  end if;
  select kind into v_kind from public.character where id = p_character;
  if v_kind <> 'vampire' then
    raise exception 'REQUIREMENT' using errcode = 'P0001';
  end if;
  select * into v from public.character_sheet where character_id = p_character for update;
  v_n := least(p_levels, v.health_bashing + v.health_lethal, v.blood_cur);
  if v_n <= 0 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  v_b := least(v_n, v.health_bashing);
  v_l := v_n - v_b;
  update public.character_sheet
     set health_bashing = health_bashing - v_b, health_lethal = health_lethal - v_l, blood_cur = blood_cur - v_n
   where character_id = p_character;
  return jsonb_build_object('healed', v_n);
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.open_conflict_of(uuid)',
    'public.start_conflict(uuid, uuid, uuid, text, smallint, jsonb, jsonb, text, jsonb)',
    'public.declare_in_conflict(uuid, uuid, integer, jsonb)',
    'public.conflict_write_sheet(uuid, jsonb)',
    'public.resolve_conflict_turn(uuid, integer, jsonb, jsonb, text, text, jsonb, text, text)',
    'public.abandon_conflict(uuid)',
    'public.heal_wounds(uuid, integer)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.conflict_on_leave() from public, anon, authenticated;
revoke execute on function public.my_conflict(uuid) from public, anon;
grant execute on function public.my_conflict(uuid) to authenticated, service_role;
