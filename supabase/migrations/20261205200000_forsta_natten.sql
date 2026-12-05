-- Första natten: onboarding, rollskapande, scener, inlägg, presentation, Disciplines och svarsfönster.
--
-- Alla skrivfunktioner här anropas bara av spelservern (Edge Functions) med serverrollen.
-- De kontrollerar ändå sina egna villkor, så att en bugg i spelservern inte kan bryta reglerna
-- för synlighet. Klienten kan bara läsa via RLS och de få läsfunktioner som har egna tester.

-- ---------- Konto ----------

alter table public.account
  add column adult_confirmed_at timestamptz,
  add column conduct_accepted_at timestamptz;

-- ---------- Rollperson ----------

alter table public.character add column concept text;

-- ---------- Spår (källdata) ----------

create table game_private.trace (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  scene_id uuid references public.scene (id),
  kind text not null,
  severity smallint not null default 1,
  payload jsonb not null default '{}',
  caused_by_action_id uuid references public.action (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

-- ---------- Slag med dold svårighet ----------
-- När svårigheten bygger på målets dolda värden (till exempel Vilja mot Dominate) får användaren
-- se sina tärningar och utfallet, men inte svårigheten. Hela slaget finns i game_private.action_outcome.
alter table public.roll alter column difficulty drop not null;

-- ---------- Presentation som inläggstyp ----------

alter table public.post drop constraint post_mode_check;
alter table public.post add constraint post_mode_check
  check (mode in ('say', 'emote', 'whisper', 'introduce', 'ooc', 'system'));
-- En presentation får sakna egen text.
alter table public.post drop constraint post_body_check;
alter table public.post add constraint post_body_check
  check (length(body) <= 4000 and (length(body) >= 1 or mode in ('introduce', 'system')));

-- ---------- Hjälpfunktioner (bara för servern) ----------

-- Hur en persona visas för en observatör: namnet om det är känt, annars beskrivningen.
create or replace function public.persona_label(p_observer uuid, p_persona uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.character_id = p_observer then p.display_name
    when coalesce(r.name_known, false) then p.display_name
    when nullif(p.short_desc, '') is not null then p.short_desc
    else 'en främling'
  end
  from public.persona p
  left join public.recognition r on r.observer_character_id = p_observer and r.persona_id = p.id
  where p.id = p_persona;
$$;

create or replace function public.labels_for(p_observer uuid, p_personas uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(x::text, public.persona_label(p_observer, x)), '{}'::jsonb)
  from unnest(p_personas) as x;
$$;

create or replace function public.new_event(
  p_chronicle uuid, p_type text, p_aggregate_type text, p_aggregate_id uuid,
  p_payload jsonb, p_actor jsonb, p_action uuid default null
)
returns bigint
language sql
security definer
set search_path = ''
as $$
  insert into public.domain_event (chronicle_id, type, aggregate_type, aggregate_id, payload, actor, caused_by_action_id,
                                   chapter_id)
  values (p_chronicle, p_type, p_aggregate_type, p_aggregate_id, p_payload, p_actor, p_action,
          (select id from public.chapter c where c.chronicle_id = p_chronicle and now() between c.starts_at and c.ends_at
           order by c.number desc limit 1))
  returning id;
$$;

-- En observation för en mottagare. Etiketterna för personas räknas ut för just den mottagaren.
create or replace function public.emit(
  p_event bigint, p_recipient uuid, p_scene uuid, p_template text, p_params jsonb,
  p_shown uuid[] default '{}', p_channel text default 'scene'
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  insert into public.observation (event_id, recipient_character_id, scene_id, template, params, shown_persona_ids, channel)
  values (p_event, p_recipient, p_scene, p_template,
          p_params || jsonb_build_object('labels', public.labels_for(p_recipient, p_shown)),
          p_shown, p_channel)
  returning id;
$$;

-- Igenkänning höjs, aldrig sänks.
create or replace function public.raise_recognition(
  p_observer uuid, p_persona uuid, p_level smallint, p_face boolean, p_name boolean
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.recognition (observer_character_id, persona_id, level, face_known, name_known, last_seen_at, scenes_count)
  values (p_observer, p_persona, p_level, p_face, p_name, now(), 1)
  on conflict (observer_character_id, persona_id) do update
    set level = greatest(public.recognition.level, excluded.level),
        face_known = public.recognition.face_known or excluded.face_known,
        name_known = public.recognition.name_known or excluded.name_known,
        faded = false,
        last_seen_at = now();
$$;

create or replace function public.active_participants(p_scene uuid)
returns table (character_id uuid, persona_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select sp.character_id, sp.persona_id
  from public.scene_participant sp
  where sp.scene_id = p_scene and sp.left_at is null;
$$;

-- ---------- Onboarding ----------

create or replace function public.complete_onboarding(p_account uuid, p_signum text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.account
     set signum = p_signum,
         adult_confirmed_at = coalesce(adult_confirmed_at, now()),
         conduct_accepted_at = coalesce(conduct_accepted_at, now())
   where id = p_account;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------- Skapa rollperson ----------
-- p_data är redan validerad av regelmotorn i spelservern.
create or replace function public.create_character(p_account uuid, p_chronicle uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char uuid;
  v_app uuid;
  v_persona uuid;
  v_event bigint;
  v_acc public.account;
begin
  select * into v_acc from public.account where id = p_account for update;
  if v_acc.id is null or v_acc.adult_confirmed_at is null or v_acc.signum is null then
    raise exception 'ONBOARDING_REQUIRED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.character
       where account_id = p_account and kind = 'vampire' and status in ('draft', 'pending', 'active', 'torpor')) >= 2 then
    raise exception 'CHARACTER_LIMIT' using errcode = 'P0001';
  end if;

  insert into public.character (chronicle_id, account_id, kind, status, true_clan, true_sect, true_generation,
                                age_tier, consequence_level, content_limits, concept)
  values (p_chronicle, p_account, 'vampire', 'active', p_data ->> 'clan', 'camarilla',
          (p_data -> 'derived' ->> 'generation')::smallint, 'fledgling',
          1, -- nykomlingsskydd: konsekvensnivå 1 de två första kapitlen
          coalesce(p_data -> 'content_limits', '{}'), p_data ->> 'concept')
  returning id into v_char;

  insert into public.character_sheet (character_id, attributes, abilities, specialties, disciplines, backgrounds,
                                      virtues, humanity, willpower_perm, willpower_cur, blood_cur, nature, demeanor)
  values (v_char, p_data -> 'attributes', coalesce(p_data -> 'abilities', '{}'), coalesce(p_data -> 'specialties', '{}'),
          coalesce(p_data -> 'disciplines', '{}'), coalesce(p_data -> 'backgrounds', '{}'), p_data -> 'virtues',
          (p_data -> 'derived' ->> 'humanity')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'bloodStart')::smallint,
          p_data ->> 'nature', p_data ->> 'demeanor');

  insert into public.appearance (character_id, description, kind)
  values (v_char, coalesce(p_data -> 'persona' ->> 'appearance', ''), 'base')
  returning id into v_app;

  insert into public.persona (character_id, display_name, short_desc, appearance_id, is_primary, claimed_clan)
  values (v_char, p_data -> 'persona' ->> 'name', coalesce(p_data -> 'persona' ->> 'short_desc', ''), v_app, true,
          p_data ->> 'clan')
  returning id into v_persona;

  v_event := public.new_event(p_chronicle, 'character.created', 'character', v_char,
                              jsonb_build_object('clan', p_data ->> 'clan'), jsonb_build_object('accountId', p_account));
  perform public.emit(v_event, v_char, null, 'character.created',
                      jsonb_build_object('name', p_data -> 'persona' ->> 'name'), array[v_persona], 'feed');
  return v_char;
end;
$$;

-- ---------- Scener ----------

create or replace function public.leave_scene(p_character uuid, p_scene uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_chronicle uuid;
  v_event bigint;
  r record;
begin
  update public.scene_participant set left_at = now()
   where scene_id = p_scene and character_id = p_character and left_at is null
  returning persona_id into v_persona;
  if v_persona is null then
    return;
  end if;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'scene.left', 'scene', p_scene, '{}',
                              jsonb_build_object('personaId', v_persona));
  perform public.emit(v_event, p_character, p_scene, 'scene.you_left', '{}', '{}');
  for r in select * from public.active_participants(p_scene) loop
    perform public.emit(v_event, r.character_id, p_scene, 'scene.left', jsonb_build_object('persona_id', v_persona),
                        array[v_persona]);
  end loop;
  if not exists (select 1 from public.active_participants(p_scene)) then
    update public.scene set status = 'closed', closed_at = now() where id = p_scene;
  end if;
end;
$$;

-- Gå in på en plats. Varje plats har en öppen offentlig scen åt gången.
create or replace function public.join_scene(p_character uuid, p_place uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_place public.place;
  v_scene uuid;
  v_persona uuid;
  v_event bigint;
  v_others uuid[];
  r record;
begin
  select * into v_char from public.character where id = p_character for update;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into v_place from public.place where id = p_place and chronicle_id = v_char.chronicle_id;
  if v_place.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;

  -- Lämna en tidigare scen.
  for r in select sp.scene_id from public.scene_participant sp
            where sp.character_id = p_character and sp.left_at is null loop
    perform public.leave_scene(p_character, r.scene_id);
  end loop;

  select id into v_scene from public.scene
   where place_id = p_place and status = 'open' and room_id is null
   order by created_at desc limit 1
   for update;
  if v_scene is null then
    insert into public.scene (chronicle_id, place_id, pace, host_persona_id)
    values (v_char.chronicle_id, p_place, 'live', v_persona)
    returning id into v_scene;
  end if;

  -- Två rollpersoner från samma konto får inte vara i samma scen.
  if exists (select 1 from public.active_participants(v_scene) ap
              join public.character c on c.id = ap.character_id
             where c.account_id = v_char.account_id) then
    raise exception 'SAME_ACCOUNT_IN_SCENE' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(persona_id), '{}') into v_others from public.active_participants(v_scene);

  insert into public.scene_participant (scene_id, character_id, persona_id) values (v_scene, p_character, v_persona);

  v_event := public.new_event(v_char.chronicle_id, 'scene.joined', 'scene', v_scene, '{}',
                              jsonb_build_object('personaId', v_persona));

  -- Alla som är i rummet ser varandra: ansiktet blir känt, nivå minst 1.
  for r in select * from public.active_participants(v_scene) where character_id <> p_character loop
    perform public.raise_recognition(p_character, r.persona_id, 1::smallint, true, false);
    perform public.raise_recognition(r.character_id, v_persona, 1::smallint, true, false);
    perform public.emit(v_event, r.character_id, v_scene, 'scene.arrived', jsonb_build_object('persona_id', v_persona),
                        array[v_persona]);
  end loop;

  perform public.emit(v_event, p_character, v_scene, 'scene.you_entered',
                      jsonb_build_object('place', v_place.name, 'mood', v_place.mood, 'present', to_jsonb(v_others)),
                      v_others);
  return v_scene;
end;
$$;

-- Inlägg i en scen: Säg, Gestalta, Viska eller Presentera dig.
create or replace function public.post_in_scene(
  p_character uuid, p_scene uuid, p_mode text, p_body text, p_to_persona uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid;
  v_chronicle uuid;
  v_post uuid;
  v_event bigint;
  v_to_char uuid;
  v_name text;
  r record;
begin
  select persona_id into v_persona from public.scene_participant
   where scene_id = p_scene and character_id = p_character and left_at is null;
  if v_persona is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  if p_mode not in ('say', 'emote', 'whisper', 'introduce') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if p_to_persona is not null then
    select character_id into v_to_char from public.active_participants(p_scene) where persona_id = p_to_persona;
    if v_to_char is null or v_to_char = p_character then
      raise exception 'NOT_PRESENT' using errcode = 'P0001';
    end if;
  end if;
  if p_mode = 'whisper' and v_to_char is null then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;

  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  insert into public.post (scene_id, author_character_id, author_persona_id, mode, body, addressed_to)
  values (p_scene, p_character, v_persona, p_mode, p_body,
          case when p_to_persona is null then null else array[p_to_persona] end)
  returning id into v_post;
  v_event := public.new_event(v_chronicle, 'post.' || p_mode, 'scene', p_scene,
                              jsonb_build_object('postId', v_post), jsonb_build_object('personaId', v_persona));

  if p_mode = 'introduce' then
    select display_name into v_name from public.persona where id = v_persona;
    for r in select * from public.active_participants(p_scene) loop
      if r.character_id <> p_character then
        perform public.raise_recognition(r.character_id, v_persona, 2::smallint, true, true);
      end if;
      perform public.emit(v_event, r.character_id, p_scene, 'post.introduce',
                          jsonb_build_object('author', v_persona, 'name', v_name, 'body', p_body), array[v_persona]);
    end loop;
    return v_post;
  end if;

  for r in select * from public.active_participants(p_scene) loop
    if p_mode = 'whisper' and r.character_id not in (p_character, v_to_char) then
      -- Andra ser att någon viskar, aldrig vad.
      perform public.emit(v_event, r.character_id, p_scene, 'post.whisper_seen',
                          jsonb_build_object('author', v_persona, 'to', p_to_persona), array[v_persona, p_to_persona]);
    else
      perform public.emit(v_event, r.character_id, p_scene, 'post.' || p_mode,
                          jsonb_build_object('author', v_persona, 'to', p_to_persona, 'body', p_body, 'post_id', v_post),
                          case when p_to_persona is null then array[v_persona] else array[v_persona, p_to_persona] end);
    end if;
  end loop;

  -- Riktat inlägg: nivå minst 3 för båda.
  if v_to_char is not null then
    perform public.raise_recognition(v_to_char, v_persona, 3::smallint, true, false);
    perform public.raise_recognition(p_character, p_to_persona, 3::smallint, true, false);
  end if;
  return v_post;
end;
$$;

-- ---------- Läsfunktion: scenen så som rollpersonen uppfattar den ----------

create or replace function public.my_scene(p_character uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_scene uuid;
  v_result jsonb;
begin
  if not public.owns_character(p_character) then
    return null;
  end if;
  select scene_id into v_scene from public.scene_participant
   where character_id = p_character and left_at is null
   order by joined_at desc limit 1;
  if v_scene is null then
    return null;
  end if;
  -- Perceptionsfilter (Obfuscate m.m.) kommer i fas 1. Tills dess uppfattar alla alla i scenen.
  select jsonb_build_object(
    'scene_id', s.id,
    'pace', s.pace,
    'place', jsonb_build_object('id', p.id, 'name', p.name, 'mood', p.mood, 'is_elysium', p.is_elysium,
                                'rules', p.rules),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'persona_id', ap.persona_id,
        'label', public.persona_label(p_character, ap.persona_id),
        'level', coalesce(rc.level, 0),
        'is_me', ap.character_id = p_character
      ) order by ap.character_id = p_character desc, public.persona_label(p_character, ap.persona_id))
      from public.active_participants(s.id) ap
      left join public.recognition rc on rc.observer_character_id = p_character and rc.persona_id = ap.persona_id
    ), '[]'::jsonb)
  )
  into v_result
  from public.scene s join public.place p on p.id = s.place_id
  where s.id = v_scene;
  return v_result;
end;
$$;

-- ---------- Disciplines: spara ett utfall från regelmotorn ----------
-- p jsonb: idempotency_key, actor_character_id, actor_persona_id, scene_id, power_id, target_persona_id,
-- text, willpower, profile_version, engine_version, rng_ref, outcome (UseOutcome), roll_view, hidden_inputs, result_view
create or replace function public.record_discipline_use(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.action;
  v_action uuid;
  v_actor uuid := (p ->> 'actor_character_id')::uuid;
  v_scene uuid := (p ->> 'scene_id')::uuid;
  v_chronicle uuid;
  v_out jsonb := p -> 'outcome';
  v_wp int := coalesce((v_out -> 'cost' ->> 'willpower')::int, 0);
  v_event bigint;
  v_window uuid;
  v_windows jsonb := '{}';
  o jsonb;
  w jsonb;
  e jsonb;
  t jsonb;
begin
  select * into v_existing from public.action where idempotency_key = (p ->> 'idempotency_key')::uuid;
  if v_existing.id is not null then
    return jsonb_build_object('action_id', v_existing.id, 'result', v_existing.result_view, 'replayed', true);
  end if;

  if not exists (select 1 from public.scene_participant
                  where scene_id = v_scene and character_id = v_actor and left_at is null) then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;

  -- Kostnad i Vilja. Raden låses så att två handlingar inte kan spendera samma poäng.
  perform 1 from public.character_sheet where character_id = v_actor for update;
  if v_wp > 0 then
    update public.character_sheet set willpower_cur = willpower_cur - v_wp
     where character_id = v_actor and willpower_cur >= v_wp;
    if not found then
      raise exception 'INSUFFICIENT_WILLPOWER' using errcode = 'P0001';
    end if;
  end if;

  select chronicle_id into v_chronicle from public.scene where id = v_scene;

  insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, scene_id, targets,
                             choices, status, result_view, profile_version, engine_version, resolved_at)
  values ((p ->> 'idempotency_key')::uuid, 'discipline.' || (p ->> 'power_id'), v_actor,
          (p ->> 'actor_persona_id')::uuid, v_scene, jsonb_build_array(p ->> 'target_persona_id'),
          jsonb_build_object('text', p ->> 'text', 'willpower', (p ->> 'willpower')::boolean),
          'resolved', p -> 'result_view', p ->> 'profile_version', p ->> 'engine_version', now())
  returning id into v_action;

  -- Den del av slaget som användaren får se (p.roll_view). Utelämnad svårighet = dold.
  insert into public.roll (action_id, roller_character_id, pool, difficulty, dice, willpower, result, rng_ref)
  values (v_action, v_actor, (p -> 'roll_view' ->> 'pool')::smallint, (p -> 'roll_view' ->> 'difficulty')::smallint,
          array(select jsonb_array_elements_text(p -> 'roll_view' -> 'dice')::smallint),
          coalesce((p ->> 'willpower')::boolean, false), p -> 'roll_view', p ->> 'rng_ref');

  insert into game_private.action_outcome (action_id, hidden_inputs, outcome, internal_reason)
  values (v_action, coalesce(p -> 'hidden_inputs', '{}'), v_out, v_out ->> 'internalReason');

  v_event := public.new_event(v_chronicle, 'discipline.used', 'action', v_action,
                              jsonb_build_object('power', p ->> 'power_id'),
                              jsonb_build_object('personaId', p ->> 'actor_persona_id'), v_action);

  for w in select * from jsonb_array_elements(coalesce(v_out -> 'responseWindows', '[]')) loop
    insert into public.response_window (action_id, character_id, view, choices, default_choice, deadline)
    values (v_action, (w ->> 'characterId')::uuid,
            jsonb_build_object('power', p ->> 'power_id',
                               'from', public.persona_label((w ->> 'characterId')::uuid, (p ->> 'actor_persona_id')::uuid),
                               'text', p ->> 'text'),
            array(select jsonb_array_elements_text(w -> 'choices')), w ->> 'defaultChoice',
            now() + make_interval(secs => (w ->> 'seconds')::int))
    returning id into v_window;
    insert into game_private.response_window_effect (window_id, pending_effect) values (v_window, w -> 'pendingEffect');
    v_windows := v_windows || jsonb_build_object(w ->> 'characterId', v_window);
  end loop;

  for o in select * from jsonb_array_elements(coalesce(v_out -> 'observations', '[]')) loop
    perform public.emit(
      v_event, (o ->> 'recipientCharacterId')::uuid, v_scene, o ->> 'template',
      coalesce(o -> 'params', '{}') || jsonb_build_object('action_id', v_action)
        || case when v_windows ? (o ->> 'recipientCharacterId')
                then jsonb_build_object('window_id', v_windows ->> (o ->> 'recipientCharacterId')) else '{}' end,
      array(select jsonb_array_elements_text(coalesce(o -> 'shownPersonaIds', '[]'))::uuid));
  end loop;

  for e in select * from jsonb_array_elements(coalesce(v_out -> 'effects', '[]')) loop
    insert into public.status_effect (character_id, kind, source_persona_id, scene_id, duration, params,
                                      caused_by_action_id)
    values ((e ->> 'characterId')::uuid, e ->> 'kind', (e ->> 'sourcePersonaId')::uuid, v_scene, e ->> 'duration',
            coalesce(e -> 'params', '{}'), v_action);
  end loop;

  for t in select * from jsonb_array_elements(coalesce(v_out -> 'traces', '[]')) loop
    insert into game_private.trace (chronicle_id, scene_id, kind, payload, caused_by_action_id)
    values (v_chronicle, v_scene, t ->> 'kind', t, v_action);
  end loop;

  return jsonb_build_object('action_id', v_action, 'result', p -> 'result_view', 'replayed', false);
end;
$$;

-- ---------- Svarsfönster ----------

-- Verkställ ett svar. p_resolution kommer från regelmotorns respond().
create or replace function public.answer_response_window(p_character uuid, p_window uuid, p_resolution jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.response_window;
  v_scene uuid;
  v_chronicle uuid;
  v_event bigint;
  v_wp int := coalesce((p_resolution -> 'cost' ->> 'willpower')::int, 0);
  v_effect jsonb := p_resolution -> 'effect';
begin
  select * into v_w from public.response_window where id = p_window for update;
  if v_w.id is null or v_w.character_id <> p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_w.status <> 'open' or (v_w.deadline < now() and not coalesce((p_resolution ->> 'timedOut')::boolean, false)) then
    raise exception 'WINDOW_CLOSED' using errcode = 'P0001';
  end if;
  if v_wp > 0 then
    update public.character_sheet set willpower_cur = willpower_cur - v_wp
     where character_id = p_character and willpower_cur >= v_wp;
    if not found then
      raise exception 'INSUFFICIENT_WILLPOWER' using errcode = 'P0001';
    end if;
  end if;
  select a.scene_id, s.chronicle_id into v_scene, v_chronicle
    from public.action a join public.scene s on s.id = a.scene_id where a.id = v_w.action_id;

  update public.response_window
     set status = case when (p_resolution ->> 'timedOut')::boolean then 'expired' else 'answered' end,
         choice = p_resolution ->> 'choice', answered_at = now()
   where id = p_window;

  if v_effect is not null and jsonb_typeof(v_effect) = 'object' then
    insert into public.status_effect (character_id, kind, source_persona_id, scene_id, duration, params,
                                      caused_by_action_id)
    values (p_character, v_effect ->> 'kind', (v_effect ->> 'sourcePersonaId')::uuid, v_scene, v_effect ->> 'duration',
            coalesce(v_effect -> 'params', '{}'), v_w.action_id);
  end if;

  v_event := public.new_event(v_chronicle, 'response.' || (p_resolution ->> 'choice'), 'action', v_w.action_id,
                              jsonb_build_object('window', p_window,
                                                 'contentLimit', (p_resolution ->> 'contentLimitUsed')::boolean),
                              jsonb_build_object('characterId', p_character), v_w.action_id);
  perform public.emit(v_event, p_character, v_scene,
                      case when (p_resolution ->> 'timedOut')::boolean then 'response.timed_out' else 'response.done' end,
                      jsonb_build_object('choice', p_resolution ->> 'choice', 'window_id', p_window,
                                         'effect', coalesce(v_effect ->> 'kind', 'none')),
                      '{}', case when (p_resolution ->> 'timedOut')::boolean then 'notice' else 'scene' end);
end;
$$;

-- Förfallna fönster: standardvalet gäller och spelaren får en notis i efterhand (T46).
create or replace function public.expire_response_windows()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  w record;
  n integer := 0;
begin
  for w in
    select rw.id, rw.character_id, rw.default_choice, e.pending_effect
      from public.response_window rw
      join game_private.response_window_effect e on e.window_id = rw.id
     where rw.status = 'open' and rw.deadline < now()
     for update of rw skip locked
  loop
    perform public.answer_response_window(
      w.character_id, w.id,
      jsonb_build_object('choice', w.default_choice, 'timedOut', true,
                         'effect', case when w.default_choice in ('play', 'struggle') then w.pending_effect else null end,
                         'cost', jsonb_build_object('willpower', 0), 'contentLimitUsed', false));
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Varje minut, om pg_cron finns (det finns i Supabase, inte i en vanlig Postgres).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('expire-response-windows', '* * * * *', 'select public.expire_response_windows()');
  end if;
end;
$$;

-- ---------- Behörigheter ----------
-- Skrivfunktioner och hjälpfunktioner: bara servern. my_scene: inloggade, med egen kontroll.

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.persona_label(uuid, uuid)',
    'public.labels_for(uuid, uuid[])',
    'public.new_event(uuid, text, text, uuid, jsonb, jsonb, uuid)',
    'public.emit(bigint, uuid, uuid, text, jsonb, uuid[], text)',
    'public.raise_recognition(uuid, uuid, smallint, boolean, boolean)',
    'public.active_participants(uuid)',
    'public.complete_onboarding(uuid, text)',
    'public.create_character(uuid, uuid, jsonb)',
    'public.leave_scene(uuid, uuid)',
    'public.join_scene(uuid, uuid)',
    'public.post_in_scene(uuid, uuid, text, text, uuid)',
    'public.record_discipline_use(jsonb)',
    'public.answer_response_window(uuid, uuid, jsonb)',
    'public.expire_response_windows()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

revoke execute on function public.my_scene(uuid) from public, anon;
grant execute on function public.my_scene(uuid) to authenticated, service_role;

-- Tidigare hjälpfunktioner som inte heller ska kunna anropas av spelare.
revoke execute on function public.in_scene(uuid, uuid) from public, anon, authenticated;
grant execute on function public.in_scene(uuid, uuid) to service_role;
