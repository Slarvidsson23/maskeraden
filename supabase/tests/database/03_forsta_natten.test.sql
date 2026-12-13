-- Första natten: onboarding, rollskapande, scener, viskningar, presentation, Disciplines och svarsfönster.
begin;
select plan(37);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c9', 'test9', 'Test');
insert into public.place (id, chronicle_id, slug, name, kind, is_elysium, mood)
values ('00000000-0000-7000-8000-0000000000f1', '00000000-0000-7000-8000-0000000000c9', 'museet', 'Museet',
        'elysium', true, 'Kallt.');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'a9@example.com'),
  ('00000000-0000-0000-0000-0000000000b9', 'b9@example.com'),
  ('00000000-0000-0000-0000-0000000000d9', 'd9@example.com');

create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated;

create function pg_temp.draft(p_name text, p_desc text) returns jsonb language sql as $$
  select jsonb_build_object(
    'clan', 'ventrue', 'concept', 'polisen', 'nature', 'Judge', 'demeanor', 'Curmudgeon',
    'attributes', '{"strength":2,"dexterity":3,"stamina":2,"charisma":2,"manipulation":3,"appearance":2,"perception":3,"intelligence":2,"wits":3}'::jsonb,
    'abilities', '{"intimidation":2,"empathy":2,"performance":1}'::jsonb,
    'disciplines', '{"dominate":2,"presence":1}'::jsonb,
    'backgrounds', '{"contacts":5}'::jsonb,
    'virtues', '{"conscience":3,"self_control":3,"courage":4}'::jsonb,
    'derived', '{"generation":12,"humanity":6,"willpower":4,"bloodStart":6}'::jsonb,
    'persona', jsonb_build_object('name', p_name, 'short_desc', p_desc, 'appearance', p_desc));
$$;

-- Onboarding krävs innan man skapar en rollperson.
select throws_ok(
  $$select public.create_character('00000000-0000-0000-0000-0000000000a9', '00000000-0000-7000-8000-0000000000c9',
                                   pg_temp.draft('Mira Lind', 'en kvinna i grå kappa'))$$,
  'P0001', 'ONBOARDING_REQUIRED', 'rollperson kräver onboarding');

select lives_ok($$select public.complete_onboarding('00000000-0000-0000-0000-0000000000a9', 'mira')$$, 'onboarding A');
select lives_ok($$select public.complete_onboarding('00000000-0000-0000-0000-0000000000b9', 'henke')$$, 'onboarding B');
select lives_ok($$select public.complete_onboarding('00000000-0000-0000-0000-0000000000d9', 'ruth')$$, 'onboarding D');

insert into ids values
  ('a', public.create_character('00000000-0000-0000-0000-0000000000a9', '00000000-0000-7000-8000-0000000000c9',
                                pg_temp.draft('Mira Lind', 'en kvinna i grå kappa'))),
  ('b', public.create_character('00000000-0000-0000-0000-0000000000b9', '00000000-0000-7000-8000-0000000000c9',
                                pg_temp.draft('Henrik Saar', 'en lång man med handskar'))),
  ('d', public.create_character('00000000-0000-0000-0000-0000000000d9', '00000000-0000-7000-8000-0000000000c9',
                                pg_temp.draft('Ruth Ek', 'en kortväxt kvinna i uniform')));
insert into ids select 'pa', id from public.persona where character_id = (select v from ids where k = 'a');
insert into ids select 'pb', id from public.persona where character_id = (select v from ids where k = 'b');
insert into ids select 'pd', id from public.persona where character_id = (select v from ids where k = 'd');

select is((select status from public.character where id = (select v from ids where k = 'a')), 'active',
  'rollpersonen är aktiv');
select is((select blood_cur from public.character_sheet where character_id = (select v from ids where k = 'a')),
  6::smallint, 'startblod sätts');
select is((select consequence_level from public.character where id = (select v from ids where k = 'a')),
  1::smallint, 'nykomlingsskydd: konsekvensnivå 1');

-- Högst tre spelomgångar per spel (startsidan).
select lives_ok($$select public.create_character('00000000-0000-0000-0000-0000000000a9', '00000000-0000-7000-8000-0000000000c9',
                                                 pg_temp.draft('Andra', 'x'))$$, 'en andra vampyr går');
select lives_ok($$select public.create_character('00000000-0000-0000-0000-0000000000a9', '00000000-0000-7000-8000-0000000000c9',
                                                 pg_temp.draft('Tredje', 'x'))$$, 'en tredje går');
select throws_ok($$select public.create_character('00000000-0000-0000-0000-0000000000a9', '00000000-0000-7000-8000-0000000000c9',
                                                  pg_temp.draft('Fjärde', 'x'))$$,
  'P0001', 'CHARACTER_LIMIT', 'en fjärde i samma spel nekas');

-- Tre rollpersoner går in i museet.
insert into ids values ('s', public.join_scene((select v from ids where k = 'a'), '00000000-0000-7000-8000-0000000000f1'));
select is(public.join_scene((select v from ids where k = 'b'), '00000000-0000-7000-8000-0000000000f1'),
  (select v from ids where k = 's'), 'samma öppna scen för den andra');
select public.join_scene((select v from ids where k = 'd'), '00000000-0000-7000-8000-0000000000f1');

select throws_ok(
  $$select public.join_scene((select id from public.character where account_id = '00000000-0000-0000-0000-0000000000a9'
                                and id <> (select v from ids where k = 'a') order by created_at limit 1),
                             '00000000-0000-7000-8000-0000000000f1')$$,
  'P0001', 'SAME_ACCOUNT_IN_SCENE', 'två rollpersoner från samma konto får inte vara i samma scen');

-- A såg B komma in. B:s namn är okänt för A: beskrivningen visas.
select is(
  (select params -> 'labels' ->> (select v::text from ids where k = 'pb') from public.observation
    where recipient_character_id = (select v from ids where k = 'a') and template = 'scene.arrived'
    order by observed_at limit 1),
  'en lång man med handskar', 'okänt namn: beskrivningen visas');

-- Säg: alla tre får inlägget.
select public.post_in_scene((select v from ids where k = 'b'), (select v from ids where k = 's'), 'say', 'God afton.');
select is((select count(*)::int from public.observation where template = 'post.say'), 3, 'Säg når alla i scenen');

-- Viska från B till A: A och B ser texten, D ser bara att någon viskar.
select public.post_in_scene((select v from ids where k = 'b'), (select v from ids where k = 's'), 'whisper',
                            'Gå inte ensam i natt.', (select v from ids where k = 'pa'));
select is((select count(*)::int from public.observation where template = 'post.whisper'), 2,
  'viskningen når bara avsändare och mottagare');
select is((select count(*)::int from public.observation
            where template = 'post.whisper_seen' and recipient_character_id = (select v from ids where k = 'd')), 1,
  'den tredje ser att någon viskar');
select is((select count(*)::int from public.observation
            where recipient_character_id = (select v from ids where k = 'd') and params::text like '%ensam i natt%'), 0,
  'den tredje får aldrig viskningens text');
select is((select level from public.recognition where observer_character_id = (select v from ids where k = 'a')
            and persona_id = (select v from ids where k = 'pb')), 3::smallint, 'riktat inlägg ger nivå 3');

-- Presentation: namnet blir känt.
select public.post_in_scene((select v from ids where k = 'b'), (select v from ids where k = 's'), 'introduce', '');
select ok((select name_known from public.recognition where observer_character_id = (select v from ids where k = 'd')
            and persona_id = (select v from ids where k = 'pb')), 'presentation gör namnet känt');
select is(public.persona_label((select v from ids where k = 'd'), (select v from ids where k = 'pb')), 'Henrik Saar',
  'efter presentationen visas namnet');

-- Spelare kan inte anropa skrivfunktionerna.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
select throws_ok($$select public.post_in_scene((select v from ids where k = 'a'), (select v from ids where k = 's'), 'say', 'x')$$,
  '42501', null, 'klienten kan inte skriva inlägg direkt');
select throws_ok($$select public.persona_label((select v from ids where k = 'a'), (select v from ids where k = 'pb'))$$,
  '42501', null, 'klienten kan inte slå upp namn på personas');
select throws_ok($$select public.join_scene((select v from ids where k = 'a'), '00000000-0000-7000-8000-0000000000f1')$$,
  '42501', null, 'klienten kan inte gå in i scener direkt');

-- my_scene: egen scen, deltagare som etiketter, inga rollperson-id.
select is((public.my_scene((select v from ids where k = 'a')) -> 'participants' -> 0 ->> 'is_me')::boolean, true,
  'my_scene listar en själv först');
select is(jsonb_array_length(public.my_scene((select v from ids where k = 'a')) -> 'participants'), 3,
  'my_scene visar alla tre');
select unalike(public.my_scene((select v from ids where k = 'a'))::text, '%' || (select v::text from ids where k = 'b') || '%',
  'my_scene innehåller inte andras rollperson-id');
select is(public.my_scene((select v from ids where k = 'b')), null, 'my_scene för någon annans rollperson ger inget');
select is((select count(*)::int from public.observation where params::text like '%ensam i natt%'), 1,
  'A ser sin egen kopia av viskningen');

reset role;

-- Discipline: Befallning från A mot B, med ett utfall från regelmotorn.
create function pg_temp.outcome() returns jsonb language sql as $$
  select jsonb_build_object(
    'idempotency_key', '00000000-0000-7000-8000-00000000ee01',
    'actor_character_id', (select v from ids where k = 'a'),
    'actor_persona_id', (select v from ids where k = 'pa'),
    'scene_id', (select v from ids where k = 's'),
    'power_id', 'dominate.command', 'target_persona_id', (select v from ids where k = 'pb'),
    'text', 'Stanna', 'willpower', true,
    'profile_version', 'vinterhamn-0.1.0', 'engine_version', '0.1.0', 'rng_ref', 'test',
    'result_view', '{"took": true}'::jsonb,
    'roll_view', '{"pool": 5, "dice": [8,7,5,2,3], "result": "success"}'::jsonb,
    'hidden_inputs', '{"targetWillpower": 4}'::jsonb,
    'outcome', jsonb_build_object(
      'roll', '{"pool": 5, "difficulty": 4, "dice": [8,7,5,2,3], "total": 3, "result": "success"}'::jsonb,
      'internalReason', 'success',
      'cost', '{"blood": 0, "willpower": 1}'::jsonb,
      'observations', jsonb_build_array(
        jsonb_build_object('recipientCharacterId', (select v from ids where k = 'a'), 'template', 'discipline.dominate.took',
                           'params', '{}'::jsonb, 'shownPersonaIds', jsonb_build_array((select v from ids where k = 'pb'))),
        jsonb_build_object('recipientCharacterId', (select v from ids where k = 'b'), 'template', 'discipline.dominate.compelled',
                           'params', '{"text":"Stanna"}'::jsonb, 'shownPersonaIds', jsonb_build_array((select v from ids where k = 'pa'))),
        jsonb_build_object('recipientCharacterId', (select v from ids where k = 'd'), 'template', 'discipline.dominate.witnessed',
                           'params', '{"text":"Stanna"}'::jsonb, 'shownPersonaIds', jsonb_build_array((select v from ids where k = 'pa'), (select v from ids where k = 'pb')))),
      'responseWindows', jsonb_build_array(jsonb_build_object(
        'characterId', (select v from ids where k = 'b'), 'choices', jsonb_build_array('play', 'struggle', 'content_limit'),
        'defaultChoice', 'play', 'seconds', 60,
        'pendingEffect', jsonb_build_object('characterId', (select v from ids where k = 'b'), 'kind', 'commanded',
                                            'sourcePersonaId', (select v from ids where k = 'pa'), 'duration', 'turn',
                                            'params', '{"text":"Stanna"}'::jsonb))),
      'effects', '[]'::jsonb,
      'traces', jsonb_build_array(jsonb_build_object('kind', 'elysium_peace_breach')))
  );
$$;

insert into ids select 'act', (public.record_discipline_use(pg_temp.outcome()) ->> 'action_id')::uuid;
select is((public.record_discipline_use(pg_temp.outcome()) ->> 'replayed')::boolean, true,
  'T6: samma idempotensnyckel ger samma utfall och inget nytt slag');
select is((select count(*)::int from public.roll), 1, 'bara ett slag sparat');
select is((select difficulty from public.roll), null, 'den dolda svårigheten (målets Vilja) sparas inte där användaren kan läsa den');
select is((select willpower_cur from public.character_sheet where character_id = (select v from ids where k = 'a')),
  3::smallint, 'Vilja dras en gång');
select is((select count(*)::int from game_private.trace where kind = 'elysium_peace_breach'), 1, 'spåret sparas');
select ok((select params ? 'window_id' from public.observation
            where template = 'discipline.dominate.compelled'), 'målets observation pekar på svarsfönstret');

-- Fönstret förfaller: standardvalet gäller och målet får en notis (T46).
update public.response_window set deadline = now() - interval '1 second';
select is(public.expire_response_windows(), 1, 'ett fönster förföll');
select is((select kind from public.status_effect where character_id = (select v from ids where k = 'b')), 'commanded',
  'standardvalets verkan gäller');
select is((select channel from public.observation where template = 'response.timed_out'), 'notice',
  'målet får en notis i efterhand');

select * from finish();
rollback;
