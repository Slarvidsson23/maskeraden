-- Staden lever: tillhåll, träning, rutiner, brev, rykten, kalender, stories och Merits/Flaws, med läckagetester.
begin;
select plan(50);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c6', 'test6', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a6', '00000000-0000-7000-8000-0000000000c6', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000d6', '00000000-0000-7000-8000-0000000000c6', 'd', 'Stadsdel');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000000e6', '00000000-0000-7000-8000-0000000000d6', 'kaj', 'Kajen', 'commons', 6, 10, 10),
  ('00000000-0000-7000-8000-0000000000e7', '00000000-0000-7000-8000-0000000000d6', 'ely', 'Elysium', 'elysium', 7, 0, 0);
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000000f6', '00000000-0000-7000-8000-0000000000c6', 'gr', 'Gränden', 'permanent');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a6', 'a6@example.com'),
  ('00000000-0000-0000-0000-0000000000b6', 'b6@example.com'),
  ('00000000-0000-0000-0000-0000000000d6', 'd6@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_generation) values
  ('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000c6', '00000000-0000-0000-0000-0000000000a6', 'vampire', 'active', 13),
  ('00000000-0000-7000-8000-00000000b006', '00000000-0000-7000-8000-0000000000c6', '00000000-0000-0000-0000-0000000000b6', 'vampire', 'active', 13),
  ('00000000-0000-7000-8000-00000000d006', '00000000-0000-7000-8000-0000000000c6', '00000000-0000-0000-0000-0000000000d6', 'vampire', 'active', 13);
insert into public.character_sheet (character_id, blood_cur, willpower_perm, willpower_cur, merits) values
  ('00000000-0000-7000-8000-00000000a006', 5, 4, 4, '[{"id": "iron_will", "approved": null}]'),
  ('00000000-0000-7000-8000-00000000b006', 5, 4, 4, '[]'),
  ('00000000-0000-7000-8000-00000000d006', 5, 4, 4, '[]');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0006', '00000000-0000-7000-8000-00000000a006', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0006', '00000000-0000-7000-8000-00000000b006', 'Bo', 'en man i rock', true),
  ('00000000-0000-7000-8000-0000000d0006', '00000000-0000-7000-8000-00000000d006', 'Dan', 'en man', true);
-- A vet vad B heter. B vet ingenting om A.
select public.raise_recognition('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000b0006', 2::smallint, true, true);
select public.touch_night(c) from (values ('00000000-0000-7000-8000-00000000a006'::uuid), ('00000000-0000-7000-8000-00000000b006'::uuid),
                                          ('00000000-0000-7000-8000-00000000d006'::uuid)) v(c);

-- ---------- Tillhåll ----------
select throws_ok($$select public.create_haven('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000e7', 'Valvet')$$,
  'P0001', 'SCENE_RULE', 'inget tillhåll i Elysium');
create temp table h (id uuid);
insert into h select public.create_haven('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000e6', 'Lagret');
select is((select hours_left from public.character_night where character_id = '00000000-0000-7000-8000-00000000a006'), 5::smallint,
  'att skaffa ett tillhåll kostar en timme');
select throws_ok($$select public.create_haven('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000e6', 'Igen')$$,
  'P0001', 'HAVEN_EXISTS', 'ett tillhåll per rollperson');
select is(public.improve_haven('00000000-0000-7000-8000-00000000a006', (select id from h), 'security', true, 2, '{}') ->> 'value', '1',
  'en lyckad förbättring höjer säkerheten');
select throws_ok($$select public.improve_haven('00000000-0000-7000-8000-00000000a006', (select id from h), 'rooms', true, 1, '{}')$$,
  'P0001', 'INVALID', 'bara kända egenskaper kan förbättras');
select throws_ok($$select public.improve_haven('00000000-0000-7000-8000-00000000b006', (select id from h), 'security', true, 1, '{}')$$,
  'P0002', 'NOT_FOUND', 'B kan inte förbättra A:s tillhåll');
select throws_ok($$select public.improve_haven('00000000-0000-7000-8000-00000000a006', (select id from h), 'security', true, 4, '{}')$$,
  'P0001', 'NO_HOURS', 'timmarna räcker inte');

-- ---------- Träning ----------
select is(public.record_training('00000000-0000-7000-8000-00000000a006', 'brawl', 1::smallint, 3::smallint, 2, 2, false, '{}') ->> 'met',
  'false', 'två av tre framsteg');
select is(public.record_training('00000000-0000-7000-8000-00000000a006', 'brawl', 1::smallint, 3::smallint, 2, 0, true, '{}') ->> 'met',
  'true', 'lärandekravet uppfyllt');
select ok(public.learning_met('00000000-0000-7000-8000-00000000a006', 'brawl', 1::smallint), 'learning_met ser det');
select is((select progress from public.training_progress where character_id = '00000000-0000-7000-8000-00000000a006'), 3::smallint,
  'framsteget stannar vid tröskeln');

-- ---------- Rutiner ----------
select public.save_routine('00000000-0000-7000-8000-00000000a006', 'hunt', '{}');
select public.save_routine('00000000-0000-7000-8000-00000000a006', 'train', '{"ability": "brawl"}');
select public.save_routine('00000000-0000-7000-8000-00000000a006', 'hunt', '{}');
select throws_ok($$select public.save_routine('00000000-0000-7000-8000-00000000a006', 'hunt', '{}')$$,
  'P0001', 'ROUTINE_LIMIT', 'högst tre rutiner');
select public.finish_routines('00000000-0000-7000-8000-00000000a006', public.current_night('00000000-0000-7000-8000-0000000000c6'),
  '[{"kind": "hunt", "text": "Du jagade på Kajen."}]',
  jsonb_build_array(jsonb_build_object('id', (select id from public.routine where kind = 'train'), 'reason', 'complication')));
select is((select count(*)::int from public.routine where character_id = '00000000-0000-7000-8000-00000000a006' and not active), 1,
  'en komplikation pausar rutinen');
select is((select channel from public.observation where template = 'routine.report'), 'notice', 'rapporten blir en notis');

-- ---------- Brev ----------
select throws_ok($$select public.send_letter('00000000-0000-7000-8000-00000000b006', '00000000-0000-7000-8000-0000000a0006', 'Hej', interval '0')$$,
  'P0002', 'NOT_FOUND', 'B kan inte skriva till någon vars namn hen inte känner');
select lives_ok($$select public.send_letter('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000b0006', 'Möt mig vid kaj 4.', interval '0')$$,
  'A skriver till Bo');
select public.send_letter('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000b0006', 'Senare.', interval '1 hour');
select is(public.deliver_letters(), 1, 'bara brev vars tid har kommit levereras');
select ok((select name_known and level >= 3 from public.recognition where observer_character_id = '00000000-0000-7000-8000-00000000b006'
           and persona_id = '00000000-0000-7000-8000-0000000a0006'), 'Bo lär sig avsändarens namn');
select ok(not (select face_known from public.recognition where observer_character_id = '00000000-0000-7000-8000-00000000b006'
           and persona_id = '00000000-0000-7000-8000-0000000a0006'), 'men inte ansiktet');

-- ---------- Rykten ----------
create temp table s (id uuid);
insert into s select public.join_scene('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000f6');
select public.join_scene('00000000-0000-7000-8000-00000000d006', '00000000-0000-7000-8000-0000000000f6');
create temp table rv (id uuid);
insert into rv select public.tell_rumor('00000000-0000-7000-8000-00000000a006', null, 'Fursten har en ghoul i hamnen.', 'en hamnarbetare',
                                        (select id from s), null);
select is((select count(*)::int from public.rumor_hearing where version_id = (select id from rv)), 1, 'Dan i rummet hör ryktet');
select throws_ok($$select public.tell_rumor('00000000-0000-7000-8000-00000000b006', (select id from rv), 'Fursten har två ghouler.', '', null,
                   '00000000-0000-7000-8000-0000000d0006')$$, 'P0002', 'NOT_FOUND', 'den som inte hört ryktet kan inte föra det vidare');
select throws_ok($$select public.tell_rumor('00000000-0000-7000-8000-00000000a006', null, 'Ingen hör det här.', '', null, null)$$,
  'P0001', 'NO_AUDIENCE', 'ett rykte behöver någon som hör');
select lives_ok($$select public.hear_rumor('00000000-0000-7000-8000-00000000b006', 'Jonas, en truckförare', 'Lådor i container sju.', 'Jonas')$$,
  'en dödlig kan berätta ett rykte');

-- ---------- Kalender ----------
create temp table ev (id uuid);
insert into ev select public.create_event('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000f6', 'Salong',
  'Bara för inbjudna.', now() + interval '1 hour', now() + interval '3 hours', 'invite', array['00000000-0000-7000-8000-0000000b0006'::uuid]);
select public.create_event('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000f6', 'Öppet hus', '',
  now() + interval '1 hour', now() + interval '2 hours', 'public', '{}');
select throws_ok($$select public.create_event('00000000-0000-7000-8000-00000000a006', '00000000-0000-7000-8000-0000000000f6', 'Förr', '',
  now() - interval '1 hour', now() + interval '1 hour', 'public', '{}')$$, 'P0001', 'INVALID', 'ett evenemang kan inte börja i det förflutna');
select throws_ok($$select public.rsvp_event('00000000-0000-7000-8000-00000000d006', (select id from ev), 'yes')$$,
  'P0002', 'NOT_FOUND', 'den som inte är bjuden kan inte tacka ja');
select lives_ok($$select public.rsvp_event('00000000-0000-7000-8000-00000000b006', (select id from ev), 'yes')$$, 'Bo tackar ja');

-- ---------- Stories ----------
create temp table run (id uuid);
insert into run select public.start_story('00000000-0000-7000-8000-00000000a006', 'mannen-pa-pollaren', 1, 'start', 1, 'chapter');
select throws_ok($$select public.start_story('00000000-0000-7000-8000-00000000a006', 'ateljen', 1, 'start', 1, 'chapter')$$,
  'P0001', 'STORY_ACTIVE', 'en story i taget');
select public.story_step((select id from run), '00000000-0000-7000-8000-00000000a006', 'frenzy', 'Du kastar dig fram.', null, '[]', 'kaj', 10, 'Mannen');
select is(public.story_step((select id from run), '00000000-0000-7000-8000-00000000a006', 'END', 'Han andas.', null,
  '[{"type": "blood", "amount": 2}, {"type": "exposure", "amount": 1}, {"type": "trace", "kind": "witness", "severity": 1},
    {"type": "flag", "key": "kajerna.jonas", "value": true}, {"type": "lore", "id": "x", "title": "X", "text": "Y"},
    {"type": "rumor", "claim": "Någon dricker på kajen.", "source": "", "teller": "en vakt"},
    {"type": "humanity_check", "reason": "Drack för mycket."}]', 'kaj', 10, 'Mannen') ->> 'done', 'true', 'storyn tar slut');
select is((select blood_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a006'), 6::smallint, 'blodet ökar');
select is((select exposure from public.area where id = '00000000-0000-7000-8000-0000000000e6'), 1::smallint, 'Exponeringen ökar i området');
select is((select count(*)::int from game_private.trace where chronicle_id = '00000000-0000-7000-8000-0000000000c6'), 1, 'ett spår lämnas');
select is((select count(*)::int from public.action where actor_character_id = '00000000-0000-7000-8000-00000000a006' and status = 'st_review'),
  1, 'samvetsprovet hamnar hos spelledningen');
select throws_ok($$select public.start_story('00000000-0000-7000-8000-00000000a006', 'mannen-pa-pollaren', 1, 'start', 1, 'chapter')$$,
  'P0001', 'STORY_COOLDOWN', 'samma story bara en gång per kapitel');

-- ---------- Merits och Flaws ----------
select is(jsonb_array_length(public.staff_queue('00000000-0000-7000-8000-0000000000c6') -> 'merits'), 1, 'en Merit väntar på beslut');
select public.decide_merit('00000000-0000-7000-8000-00000000a006', 'iron_will', true);
select is(jsonb_array_length(public.staff_queue('00000000-0000-7000-8000-0000000000c6') -> 'merits'), 0, 'kön är tom efter beslutet');

-- ---------- Läckage ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b6';
select is((select count(*)::int from public.haven), 0, 'B ser inte A:s tillhåll');
select is((select count(*)::int from public.training_progress), 0, 'B ser inte A:s träning');
select is((select count(*)::int from public.routine), 0, 'B ser inte A:s rutiner');
select throws_ok('select * from public.letter', '42501', null, 'brevtabellen (med rollperson-id) är stängd');
select throws_ok('select * from public.rumor_version', '42501', null, 'ryktenas spridningsväg är stängd');
select throws_ok('select * from public.event', '42501', null, 'evenemangstabellen är stängd');
select is((select other_label from public.my_letters('00000000-0000-7000-8000-00000000b006') limit 1), 'Ada', 'Bo ser avsändarens namn');
select unalike((select json_agg(l)::text from public.my_letters('00000000-0000-7000-8000-00000000b006') l), '%00000000-0000-7000-8000-00000000a006%',
  'brevlådan innehåller inga rollperson-id');
select is((select count(*)::int from public.my_letters('00000000-0000-7000-8000-00000000a006')), 0, 'B kan inte läsa A:s brev');
select is((select count(*)::int from public.my_rumors('00000000-0000-7000-8000-00000000b006')), 1, 'B ser ryktet från Jonas');
select is((select count(*)::int from public.calendar('00000000-0000-7000-8000-00000000b006')), 2, 'Bo ser det öppna och det han är bjuden till');
select is((select going from public.calendar('00000000-0000-7000-8000-00000000b006') where title = 'Salong'), null,
  'deltagarantal visas inte för slutna evenemang');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d6';
select is((select count(*)::int from public.calendar('00000000-0000-7000-8000-00000000d006')), 1, 'Dan ser bara det öppna');
select is((select teller from public.my_rumors('00000000-0000-7000-8000-00000000d006')), 'en kvinna', 'Dan ser berättaren som en beskrivning');
select is((select count(*)::int from public.lore_fragment), 0, 'Dan ser inte A:s lore');
reset role;

select * from finish();
rollback;
