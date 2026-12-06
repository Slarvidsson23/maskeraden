-- Åtgärder efter granskningen: en jakträtt, jakter som inte räknas två gånger, nattens arbete vid nattbytet
-- och deltagar-XP på registrerade bidrag. Med läckagetester.
begin;
select plan(31);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c9', 'test9', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a9', '00000000-0000-7000-8000-0000000000c9', 1,
        now() - interval '3 days', now() + interval '4 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000d9', '00000000-0000-7000-8000-0000000000c9', 'd', 'Hamnen');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'a9@example.com'),
  ('00000000-0000-0000-0000-0000000000b9', 'b9@example.com');
-- A innehar domänen Varvet. B är en vanlig rollperson.
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing) values
  ('00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-0000000000c9', '00000000-0000-0000-0000-0000000000a9', 'vampire', 'active', 'ventrue', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000000c9', '00000000-0000-0000-0000-0000000000b9', 'vampire', 'active', 'brujah', 12, 'recognized');
insert into public.character_sheet (character_id, backgrounds) values
  ('00000000-0000-7000-8000-00000000a009', '{"resources": 2}'), ('00000000-0000-7000-8000-00000000b009', '{}');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0009', '00000000-0000-7000-8000-00000000a009', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0009', '00000000-0000-7000-8000-00000000b009', 'Bo', 'en man', true);
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left,
                         holder_character_id, holder_persona_id) values
  ('00000000-0000-7000-8000-0000000009e1', '00000000-0000-7000-8000-0000000000d9', 'varvet', 'Varvet', 'domain', 6, 10, 10,
   '00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-0000000a0009'),
  ('00000000-0000-7000-8000-0000000009e2', '00000000-0000-7000-8000-0000000000d9', 'torget', 'Torget', 'commons', 6, 10, 10, null, null),
  ('00000000-0000-7000-8000-0000000009e3', '00000000-0000-7000-8000-0000000000d9', 'elysium', 'Museet', 'elysium', 6, 10, 10, null, null);
select public.touch_night(c) from (values ('00000000-0000-7000-8000-00000000a009'::uuid),
  ('00000000-0000-7000-8000-00000000b009'::uuid)) v(c);

-- ---------- 1. En jakträtt ----------
select is(public.hunt_rights('00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-0000000009e1'), 'domain',
  'innehavaren jagar i sin domän');
select is(public.hunt_rights('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009e1'), 'none',
  'i någon annans domän är det tjuvjakt');
select is(public.hunt_rights('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009e2'), 'commons',
  'en allmänning är öppen');
select is(public.hunt_rights('00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-0000000009e3'), 'forbidden',
  'Elysium är stängt för alla');
select is((select rights from public.hunting_grounds('00000000-0000-7000-8000-00000000a009')
            where area_id = '00000000-0000-7000-8000-0000000009e1'), 'domain',
  'jaktmarkerna och domänregistret är överens');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
select is((select mine from public.domain_register('00000000-0000-7000-8000-00000000a009')
            where area_id = '00000000-0000-7000-8000-0000000009e1'), true, 'registret ser innehavaren');
select is((select a ->> 'rights' from jsonb_array_elements(public.city_map('00000000-0000-7000-8000-00000000a009') -> 'areas') a
            where a ->> 'name' = 'Varvet'), 'domain', 'kartan visar samma jakträtt');
select throws_ok($$select public.hunt_rights('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009e1')$$,
  '42501', null, 'klienten räknar inte jakträtt själv');
select throws_ok($$select public.hunt_replay('00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-000000000901')$$,
  '42501', null, 'klienten läser inga sparade jakter');
reset role;

-- ---------- 2. En jakt räknas en gång ----------
create function pg_temp.hunt(k text) returns jsonb language sql as $$
  select public.record_hunt(jsonb_build_object(
    'idempotency_key', k, 'character_id', '00000000-0000-7000-8000-00000000a009',
    'persona_id', '00000000-0000-7000-8000-0000000a0009', 'area_id', '00000000-0000-7000-8000-0000000009e1',
    'method', 'streetwise', 'desired', 2, 'willpower', false, 'blood_max', 10,
    'profile_version', 'test', 'engine_version', 'test', 'rng_ref', 'test',
    'outcome', jsonb_build_object('roll', jsonb_build_object('pool', 5, 'dice', '[7,8,2,2,2]'::jsonb, 'result', 'success'),
                                  'difficulty', 6, 'blood', 2, 'exposureDelta', 0, 'traces', '[]'::jsonb,
                                  'vessel', 'fine', 'hunger', '{"required": false, "lostControl": false}'::jsonb)));
$$;
create temp table h0 as select hours_left from public.character_night
 where character_id = '00000000-0000-7000-8000-00000000a009';
select pg_temp.hunt('00000000-0000-7000-8000-000000000901');
-- Svaret tappas. Klienten skickar samma nyckel igen.
select is((public.hunt_replay('00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-000000000901')
           -> 'result' ->> 'blood')::int, 2, 'den sparade jakten hittas under nyckeln');
select is((pg_temp.hunt('00000000-0000-7000-8000-000000000901') ->> 'replayed')::boolean, true,
  'samma nyckel ger samma jakt');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a009'),
  (select hours_left::int - 1 from h0), 'jakten kostade en timme, inte två');
select is((select count(*)::int from public.action where idempotency_key = '00000000-0000-7000-8000-000000000901'), 1,
  'och sparades en gång');
select is(public.hunt_replay('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-000000000901'), null,
  'någon annans nyckel ger ingenting');

-- ---------- 3. Nattens arbete vid nattbytet ----------
insert into public.night (id, chronicle_id, chapter_id, date, starts_at, ends_at, closed_at)
values ('00000000-0000-7000-8000-0000000009a1', '00000000-0000-7000-8000-0000000000c9',
        '00000000-0000-7000-8000-0000000000a9', current_date - 30, now() - interval '20 hours', now() - interval '8 hours', now());
insert into public.routine (id, character_id, kind, params) values
  ('00000000-0000-7000-8000-0000000009b1', '00000000-0000-7000-8000-00000000b009', 'business', '{"style": "intelligence"}');
select is(public.enqueue_night_work(), 2, 'rutinen och domänen ger var sitt nattarbete');
select is(public.enqueue_night_work(), 0, 'samma natt köas en gång');
select is((select hours::int from game_private.night_work where character_id = '00000000-0000-7000-8000-00000000b009'), 6,
  'den som inte var inloggad har alla timmarna till rutinerna');
select is((select count(*)::int from public.claim_night_work('00000000-0000-7000-8000-00000000b009', 5)), 1,
  'arbetaren tar raden');
select is((select count(*)::int from public.claim_night_work('00000000-0000-7000-8000-00000000b009', 5)), 0,
  'en tagen rad tas inte av någon annan');
select is(public.routine_business('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009a1',
  '00000000-0000-7000-8000-0000000009b1', 300, '[{"kind": "business", "text": "Affärerna gav 3 K."}]', null), true,
  'affärerna görs');
select is(public.routine_business('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009a1',
  '00000000-0000-7000-8000-0000000009b1', 500, '[{"kind": "business", "text": "Affärerna gav 5 K."}]', null), false,
  'en omkörning gör dem inte igen');
select is((select count(*)::int from public.economy_ledger
            where character_id = '00000000-0000-7000-8000-00000000b009' and note = 'Affärer'), 1, 'pengarna kom en gång');
select is(public.routine_step_get('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009a1',
  '00000000-0000-7000-8000-0000000009b1') -> 'line' -> 0 ->> 'text', 'Affärerna gav 3 K.', 'omkörningen läser det sparade steget');
select is(public.finish_night_work('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009a1',
  '[{"kind": "business", "text": "Affärerna gav 3 K."}]', '[]'), true, 'rapporten skickas');
select is(public.finish_night_work('00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000009a1',
  '[{"kind": "business", "text": "Affärerna gav 3 K."}]', '[]'), false, 'och bara en gång');
select is((select count(*)::int from public.observation where template = 'routine.report'
            and recipient_character_id = '00000000-0000-7000-8000-00000000b009'), 1, 'en rapport i Sedan sist');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
select throws_ok($$select * from public.claim_night_work(null, 5)$$, '42501', null, 'klienten tar inget nattarbete');
select throws_ok($$select * from game_private.night_work$$, '42501', null, 'nattarbetet läses inte av klienten');
reset role;

-- ---------- 4. Deltagar-XP på bidrag ----------
insert into public.letter (chronicle_id, from_character_id, from_persona_id, to_character_id, to_persona_id, body,
                           deliver_at, delivered_at)
values ('00000000-0000-7000-8000-0000000000c9', '00000000-0000-7000-8000-00000000a009', '00000000-0000-7000-8000-0000000a0009',
        '00000000-0000-7000-8000-00000000b009', '00000000-0000-7000-8000-0000000b0009', 'Kort.', now(), now());
select is((select array_agg(kind) from public.chapter_contributions('00000000-0000-7000-8000-00000000a009',
  now() - interval '3 days', now() + interval '1 day')), array['letter'], 'ett kort brev räknas som bidrag');
select is((select count(*)::int from public.chapter_contributions('00000000-0000-7000-8000-00000000b009',
  now() - interval '3 days', now() + interval '1 day')), 0, 'den som bara tagit emot har inget bidrag');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
select throws_ok($$select * from public.chapter_contributions('00000000-0000-7000-8000-00000000a009', now() - interval '1 day', now())$$,
  '42501', null, 'klienten läser inte bidragen');
reset role;

select * from finish();
rollback;
