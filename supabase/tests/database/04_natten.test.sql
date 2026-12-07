-- Nattens grund: nattkostnad, timmar, jakt, nattbyte, kapitelskifte och XP-köp.
begin;
select plan(28);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c4', 'test4', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a4', '00000000-0000-7000-8000-0000000000c4', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000d4', '00000000-0000-7000-8000-0000000000c4', 'd', 'Stadsdel');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000000e1', '00000000-0000-7000-8000-0000000000d4', 'allm', 'Allmänningen', 'commons', 6, 10, 10),
  ('00000000-0000-7000-8000-0000000000e2', '00000000-0000-7000-8000-0000000000d4', 'ely', 'Elysium', 'elysium', 7, 0, 0);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a4', 'a4@example.com'),
                                          ('00000000-0000-0000-0000-0000000000b4', 'b4@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_generation) values
  ('00000000-0000-7000-8000-0000000000f4', '00000000-0000-7000-8000-0000000000c4', '00000000-0000-0000-0000-0000000000a4',
   'vampire', 'active', 13),
  ('00000000-0000-7000-8000-0000000000f5', '00000000-0000-7000-8000-0000000000c4', '00000000-0000-0000-0000-0000000000b4',
   'vampire', 'active', 13);
insert into public.character_sheet (character_id, attributes, abilities, virtues, willpower_perm, willpower_cur, blood_cur,
                                    humanity, xp_unspent) values
  ('00000000-0000-7000-8000-0000000000f4', '{"wits": 2, "perception": 3}', '{"streetwise": 2}',
   '{"conscience": 3, "self_control": 3, "courage": 3}', 4, 2, 5, 6, 10),
  ('00000000-0000-7000-8000-0000000000f5', '{}', '{}', '{}', 3, 3, 5, 7, 0);
insert into public.persona (id, character_id, display_name, is_primary)
values ('00000000-0000-7000-8000-0000000000f6', '00000000-0000-7000-8000-0000000000f4', 'Mira', true);

-- Nattkostnaden dras en gång per natt (T10: bara den aktuella natten, oavsett hur länge man varit borta).
select is((public.touch_night('00000000-0000-7000-8000-0000000000f4') ->> 'charged')::boolean, true, 'första aktiviteten kostar');
select is((public.touch_night('00000000-0000-7000-8000-0000000000f4') ->> 'charged')::boolean, false, 'andra gången kostar inget');
select is((select blood_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-0000000000f4'),
          4::smallint, 'T10: 1 blod dras');
select is((select count(*)::int from public.observation where template = 'night.awake'), 1, 'en notis om natten');

-- Jaktmarker: spelaren ser ungefärliga lägen, aldrig exakta tal.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a4';
select is((select rights from public.hunting_grounds('00000000-0000-7000-8000-0000000000f4') where name = 'Allmänningen'),
          'commons', 'allmänningen är öppen för alla');
select is((select rights from public.hunting_grounds('00000000-0000-7000-8000-0000000000f4') where name = 'Elysium'),
          'forbidden', 'Elysium är förbjudet');
select is((select plenty from public.hunting_grounds('00000000-0000-7000-8000-0000000000f4') where name = 'Allmänningen'),
          'gott', 'ungefärligt läge');
select is((select count(*)::int from public.hunting_grounds('00000000-0000-7000-8000-0000000000f5')), 0,
          'ingen kan läsa någon annans jaktmarker');
select throws_ok('select capacity_left from public.area', '42501', null, 'områdenas exakta värden är stängda');
select throws_ok($$select public.record_hunt('{}'::jsonb)$$, '42501', null, 'klienten kan inte spara en jakt');
select throws_ok($$select public.advance_time()$$, '42501', null, 'klienten kan inte flytta tiden');
reset role;

-- En jakt: blod, timmar, kapacitet och spår.
create function pg_temp.hunt(k text, blood int, result text, exposure int, traces jsonb) returns jsonb language sql as $$
  select public.record_hunt(jsonb_build_object(
    'idempotency_key', k, 'character_id', '00000000-0000-7000-8000-0000000000f4',
    'persona_id', '00000000-0000-7000-8000-0000000000f6', 'area_id', '00000000-0000-7000-8000-0000000000e1',
    'method', 'streetwise', 'desired', 2, 'willpower', false, 'blood_max', 10,
    'profile_version', 'test', 'engine_version', 'test', 'rng_ref', 'test',
    'outcome', jsonb_build_object('roll', jsonb_build_object('pool', 5, 'dice', '[7,8,2,2,2]'::jsonb, 'result', result),
                                  'difficulty', 6, 'blood', blood, 'exposureDelta', exposure, 'traces', traces,
                                  'vessel', 'fine', 'hunger', '{"required": false, "lostControl": false}'::jsonb)));
$$;

select is((pg_temp.hunt('00000000-0000-7000-8000-000000000101', 2, 'success', 0, '[]') -> 'result' ->> 'blood_now')::int, 6,
          'blodet läggs till');
select is((pg_temp.hunt('00000000-0000-7000-8000-000000000101', 2, 'success', 0, '[]') ->> 'replayed')::boolean, true,
          'samma nyckel ger samma utfall');
select is((select capacity_left from public.area where id = '00000000-0000-7000-8000-0000000000e1'), 8::smallint,
          'kapaciteten minskar');
select is((select hours_left from public.character_night where character_id = '00000000-0000-7000-8000-0000000000f4'),
          5::smallint, 'en timme av natten går åt');

select pg_temp.hunt('00000000-0000-7000-8000-000000000102', 0, 'failure', 0, '[]');
select is((select (hunt_failures ->> '00000000-0000-7000-8000-0000000000e1')::int from public.character_night
            where character_id = '00000000-0000-7000-8000-0000000000f4'), 1, 'misslyckandet räknas för natten');
select is((select hours_left from public.character_night where character_id = '00000000-0000-7000-8000-0000000000f4'),
          4::smallint, 'en misslyckad jakt tar också en timme (Björn 7 december, V20)');

select pg_temp.hunt('00000000-0000-7000-8000-000000000103', 0, 'botch', 1, '[{"kind": "witness", "severity": 1}]');
select is((select exposure from public.area where id = '00000000-0000-7000-8000-0000000000e1'), 1::smallint,
          'en botch höjer Exponeringen');
select is((select count(*)::int from game_private.trace where kind = 'witness'), 1, 'och lämnar ett vittne');

-- Kapaciteten räcker inte: bara det som finns tas.
update public.area set capacity_left = 1 where id = '00000000-0000-7000-8000-0000000000e1';
select is((pg_temp.hunt('00000000-0000-7000-8000-000000000104', 3, 'success', 0, '[]') -> 'result' ->> 'blood')::int, 1,
          'aldrig mer än områdets kapacitet');

-- Timmarna tar slut.
update public.character_night set hours_left = 0 where character_id = '00000000-0000-7000-8000-0000000000f4';
select throws_ok($$select pg_temp.hunt('00000000-0000-7000-8000-000000000105', 1, 'success', 0, '[]')$$,
                 'P0001', 'NO_HOURS', 'ingen jakt utan timmar kvar');

-- XP-köp.
select lives_ok($$select public.buy_trait('00000000-0000-7000-8000-0000000000f4', 'abilities', 'streetwise', 2, 3, 4)$$,
                'Streetwise 2 → 3 för 4 XP');
select is((select (abilities ->> 'streetwise')::int from public.character_sheet
            where character_id = '00000000-0000-7000-8000-0000000000f4'), 3, 'värdet höjs');
select throws_ok($$select public.buy_trait('00000000-0000-7000-8000-0000000000f4', 'abilities', 'streetwise', 2, 3, 4)$$,
                 'P0001', 'STALE', 'ett köp mot ett gammalt värde nekas');
select throws_ok($$select public.buy_trait('00000000-0000-7000-8000-0000000000f4', 'attributes', 'wits', 2, 3, 99)$$,
                 'P0001', 'INSUFFICIENT_XP', 'för lite XP');

-- Nattbyte och kapitelskifte.
update public.night set ends_at = now() - interval '1 minute', starts_at = now() - interval '1 day';
update public.chapter set ends_at = now() - interval '1 minute' where id = '00000000-0000-7000-8000-0000000000a4';
select public.advance_time();
select is((select capacity_left from public.area where id = '00000000-0000-7000-8000-0000000000e1'), 10::smallint,
          'nattbytet fyller på områdena');
select is((select willpower_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-0000000000f4'),
          4::smallint, 'kapitelskiftet återställer Viljan');
select is((select count(*)::int from public.chapter where chronicle_id = '00000000-0000-7000-8000-0000000000c4'), 2,
          'ett nytt kapitel öppnas');

select * from finish();
rollback;
