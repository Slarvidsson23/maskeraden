-- Rörelserna som strategispel: tryck och uppmärksamhet, kedjor, skötsel, utmaningar och trösklar. Med
-- läckagetester: uppmärksamheten och utmaningarna läses bara av den egna rollen, och ägaren får aldrig veta vem.
begin;
select plan(31);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e6', 'test26', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000006c1', '00000000-0000-7000-8000-0000000000e6', 1,
        now() - interval '3 days', now() + interval '4 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000006d1', '00000000-0000-7000-8000-0000000000e6', 'hamnen', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000006a1', '00000000-0000-7000-8000-0000000006d1', 'kajerna26', 'Kajerna', 'vacant', 6, 10, 10),
  ('00000000-0000-7000-8000-0000000006a2', '00000000-0000-7000-8000-0000000006d1', 'torget26', 'Torget', 'vacant', 6, 10, 10);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name) values
  ('00000000-0000-7000-8000-0000000006b1', '00000000-0000-7000-8000-0000000000e6', 'kajen26',
   '00000000-0000-7000-8000-0000000006a1', 'harbour', 3, 'Kajen'),
  ('00000000-0000-7000-8000-0000000006b2', '00000000-0000-7000-8000-0000000000e6', 'spelet26',
   '00000000-0000-7000-8000-0000000006a1', 'crime', 2, 'Spelet'),
  ('00000000-0000-7000-8000-0000000006b3', '00000000-0000-7000-8000-0000000000e6', 'baren26',
   '00000000-0000-7000-8000-0000000006a2', 'nightlife', 2, 'Baren');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000026aa', 'a26@example.com'),
  ('00000000-0000-0000-0000-0000000026bb', 'b26@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a026', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000026aa', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b026', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000026bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a026'), ('00000000-0000-7000-8000-00000000b026');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0026', '00000000-0000-7000-8000-00000000a026', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0026', '00000000-0000-7000-8000-00000000b026', 'Bo', 'en man', true);
update public.purse set capital = 5000, intel = 3000
 where character_id in ('00000000-0000-7000-8000-00000000a026', '00000000-0000-7000-8000-00000000b026');

-- Ada tar kajen och spelet: samma område och en kedja.
update public.business set owner_character_id = '00000000-0000-7000-8000-00000000a026',
                           owner_persona_id = '00000000-0000-7000-8000-0000000a0026'
 where id in ('00000000-0000-7000-8000-0000000006b1', '00000000-0000-7000-8000-0000000006b2');

select is((select heat from public.character_empire where character_id = '00000000-0000-7000-8000-00000000a026'),
  2::smallint, 'två köp ger två i uppmärksamhet direkt');
select is(public.empire_pressure('00000000-0000-7000-8000-00000000a026'),
  '{"holdings": 3, "concentration": 1, "chains": 1, "total": 5}'::jsonb,
  'trycket: niveråerna, samling i ett område och Smuggelvägen');

-- Skötsel.
select is(public.business_tend('00000000-0000-7000-8000-00000000a026', 'kajen26', 'tend') ->> 'cost', '300',
  'att vårda kostar nivå × 1 K');
select is((select keeper_loyalty from public.business where slug = 'kajen26'), 4::smallint, 'lojaliteten stiger');
select throws_ok($$ select public.business_tend('00000000-0000-7000-8000-00000000a026', 'kajen26', 'expand') $$,
  'P0001', 'ALREADY_TENDED', 'en gång per kapitel');
select throws_ok($$ select public.business_tend('00000000-0000-7000-8000-00000000b026', 'kajen26', 'tend') $$,
  'P0001', 'NOT_FOUND', 'bara ägaren sköter');
select is(public.business_tend('00000000-0000-7000-8000-00000000a026', 'spelet26', 'expand') ->> 'cost', '2400',
  'att bygga ut kostar ny nivå × 8 K');
select is((select level from public.business where slug = 'spelet26'), 3::smallint, 'spelet växer');
select is((select heat from public.character_empire where character_id = '00000000-0000-7000-8000-00000000a026'),
  3::smallint, 'och syns');

-- Angrepp: bara där man misstänker någon.
select throws_ok($$ select public.business_attack('00000000-0000-7000-8000-00000000b026', 'spelet26', 'svaltning', 2) $$,
  'P0001', 'OWNER_UNKNOWN', 'utan misstanke inget angrepp');
select public.business_learn('00000000-0000-7000-8000-00000000b026', '00000000-0000-7000-8000-0000000006b2', 2,
                             '00000000-0000-7000-8000-0000000a0026', 'test');
select is(public.business_attack('00000000-0000-7000-8000-00000000b026', 'spelet26', 'svaltning', 2) ->> 'result',
  'opened', 'Bo svälter spelet');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000b026'), 4400,
  'två poäng kostar 6 K');
select throws_ok($$ select public.business_attack('00000000-0000-7000-8000-00000000b026', 'spelet26', 'uppkop', 1) $$,
  'P0001', 'ALREADY_CHALLENGED', 'en sak i taget mot samma verksamhet');

-- Läckage: ingen läser tabellerna direkt, ägaren ser inte vem, angriparen ser inte försvaret.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000026aa';
select throws_ok($$ select * from public.business_challenge $$, '42501', null, 'utmaningarna läses aldrig direkt');
select throws_ok($$ select * from public.character_empire $$, '42501', null, 'uppmärksamheten läses aldrig direkt');
select is(public.my_empire('00000000-0000-7000-8000-00000000a026') -> 'defending' -> 0 ->> 'kind', 'svaltning',
  'Ada ser att någon svälter spelet');
select ok(not (public.my_empire('00000000-0000-7000-8000-00000000a026') -> 'defending' -> 0 ? 'attacker'),
  'men inte vem');
select is(public.my_empire('00000000-0000-7000-8000-00000000b026'), null, 'Ada läser inte Bos rike');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000026bb';
select is(public.my_empire('00000000-0000-7000-8000-00000000b026') -> 'attacking' -> 0 ->> 'status', 'open',
  'Bo ser sitt angrepp');
select ok(not (public.my_empire('00000000-0000-7000-8000-00000000b026') -> 'attacking' -> 0 ? 'defense'),
  'men inte försvaret');
reset role;
select throws_ok($$ select public.business_defend('00000000-0000-7000-8000-00000000b026', (select id from public.business_challenge limit 1), 1) $$,
  'P0001', 'NOT_FOUND', 'angriparen kan inte försvara åt ägaren');
select is(public.business_defend('00000000-0000-7000-8000-00000000a026',
  (select id from public.business_challenge limit 1), 1) ->> 'defense', '1',
  'Ada försvarar med en poäng');

-- Avgörandet: 2 mot 1. Spelet svälts.
update public.business_challenge set opened_at = now() - interval '3 days';
select is(public.resolve_business_challenges('00000000-0000-7000-8000-0000000006c1'), 1, 'en utmaning avgörs');
select is((select status from public.business_challenge), 'lost', 'försvaret räckte inte');
select public.settle_businesses('00000000-0000-7000-8000-0000000006c1');
select is((select count(*)::int from public.economy_ledger
            where character_id = '00000000-0000-7000-8000-00000000a026' and kind = 'business' and note = 'Spelet'),
  0, 'ingen avkastning från det svultna spelet');
select is((select capital from public.economy_ledger
            where character_id = '00000000-0000-7000-8000-00000000a026' and kind = 'business' and note = 'Kajen'),
  (select capital * 4 from public.asset_yield('harbour')), 'kedjan räknar kajen en nivå högre');

-- Trösklar: på 8 rör sig en rival och hovet tar sin del.
update public.character_empire set heat = 5 where character_id = '00000000-0000-7000-8000-00000000a026';
select public.settle_empire('00000000-0000-7000-8000-0000000006c1');
select is((select heat from public.character_empire where character_id = '00000000-0000-7000-8000-00000000a026'),
  8::smallint, 'trycket 6 minus 3 som glöms');
select is((select count(*)::int from public.business_challenge
            where attacker_character_id is null and status = 'open'), 1, 'en rival rör sig');
select ok(exists (select 1 from public.economy_ledger
                   where character_id = '00000000-0000-7000-8000-00000000a026' and kind = 'tithe_paid'),
  'hovet tar en fjärdedel');

-- Uppköp som lyckas: verksamheten går fri.
select public.business_learn('00000000-0000-7000-8000-00000000b026', '00000000-0000-7000-8000-0000000006b1', 2,
                             '00000000-0000-7000-8000-0000000a0026', 'test');
select public.business_attack('00000000-0000-7000-8000-00000000b026', 'kajen26', 'uppkop', 5);
update public.business_challenge set opened_at = now() - interval '3 days' where status = 'open';
select public.resolve_business_challenges('00000000-0000-7000-8000-0000000006c1');
select is((select owner_character_id from public.business where slug = 'kajen26'), null::uuid, 'kajen går fri');

-- Att släppa.
select is(public.business_tend('00000000-0000-7000-8000-00000000a026', 'spelet26', 'release') ->> 'result', 'released',
  'Ada släpper spelet');

select * from finish();
rollback;
