-- Verksamheterna: hemligt ägarskap, kunskap om ägare, uttagsnivå, skryt, rykten och avkastning. Med läckagetester:
-- ägaren är källdata och når bara den som har sett eller hört något.
begin;
select plan(22);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e2', 'test22', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000002c1', '00000000-0000-7000-8000-0000000000e2', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000002d1', '00000000-0000-7000-8000-0000000000e2', 'hamnen', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-0000000002a1', '00000000-0000-7000-8000-0000000002d1', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name, clans)
values ('00000000-0000-7000-8000-0000000002b1', '00000000-0000-7000-8000-0000000000e2', 'kafe-sundet',
        '00000000-0000-7000-8000-0000000002a1', 'nightlife', 2, 'Kafé Sundet', '{brujah}');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000022aa', 'a22@example.com'),
  ('00000000-0000-0000-0000-0000000022bb', 'b22@example.com'),
  ('00000000-0000-0000-0000-0000000022cc', 'c22@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a022', '00000000-0000-7000-8000-0000000000e2', '00000000-0000-0000-0000-0000000022aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b022', '00000000-0000-7000-8000-0000000000e2', '00000000-0000-0000-0000-0000000022bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c022', '00000000-0000-7000-8000-0000000000e2', '00000000-0000-0000-0000-0000000022cc', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a022'), ('00000000-0000-7000-8000-00000000b022'), ('00000000-0000-7000-8000-00000000c022');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0022', '00000000-0000-7000-8000-00000000a022', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0022', '00000000-0000-7000-8000-00000000b022', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0022', '00000000-0000-7000-8000-00000000c022', 'Cleo', 'en kvinna i rött', true);
-- Ada och Bo har varit på kajerna. Cleo har inte det.
insert into public.business_seen (character_id, business_id, how) values
  ('00000000-0000-7000-8000-00000000a022', '00000000-0000-7000-8000-0000000002b1', 'prov'),
  ('00000000-0000-7000-8000-00000000b022', '00000000-0000-7000-8000-0000000002b1', 'prov');
update public.purse set capital = 2000 where character_id = '00000000-0000-7000-8000-00000000a022';
update public.purse set capital = 2000 where character_id = '00000000-0000-7000-8000-00000000b022';
insert into public.place (id, chronicle_id, slug, name, kind, is_elysium) values
  ('00000000-0000-7000-8000-0000000002f1', '00000000-0000-7000-8000-0000000000e2', 'kafet', 'Kaféet', 'permanent', false);

-- Köpet.
select is(public.business_acquire('00000000-0000-7000-8000-00000000a022', 'kafe-sundet') ->> 'result', 'acquired',
  'Ada köper in sig');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a022'), 1000,
  '10 K för nivå 2');
select is(public.business_acquire('00000000-0000-7000-8000-00000000b022', 'kafe-sundet') ->> 'result', 'taken',
  'Bo får bara veta att någon redan äger den');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000b022'), 2000,
  'Bo betalar ingenting');
select throws_ok($$ select public.business_acquire('00000000-0000-7000-8000-00000000a022', 'finns-inte') $$,
  'P0001', 'NOT_FOUND', 'okänd verksamhet');

-- Läsning direkt är stängd för alla.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000022aa';
select throws_ok($$ select owner_character_id from public.business $$, '42501', null, 'ägaren läses aldrig direkt');
select throws_ok($$ select * from public.business_knowledge $$, '42501', null, 'kunskapen läses aldrig direkt');
select is((public.business_list('00000000-0000-7000-8000-00000000a022') -> 0 ->> 'mine'), 'true', 'Ada ser att den är hennes');
select is((public.business_list('00000000-0000-7000-8000-00000000a022') -> 0 ->> 'clan_fit'), 'true', 'och att den passar hennes klan');
select is(public.business_list('00000000-0000-7000-8000-00000000b022'), '[]'::jsonb, 'ingen läser en annan rollpersons lista');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000022bb';
select is((public.business_list('00000000-0000-7000-8000-00000000b022') -> 0 ->> 'knowledge'), '1', 'Bo anar');
select is((public.business_list('00000000-0000-7000-8000-00000000b022') -> 0 ->> 'suspect'), null, 'men har inget namn');
select ok(not (public.business_list('00000000-0000-7000-8000-00000000b022') -> 0 ? 'visibility'),
  'Bo ser inte synlighet eller uttag');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000022cc';
select is(public.business_list('00000000-0000-7000-8000-00000000c022'), '[]'::jsonb, 'Cleo har inte sett kaféet');
reset role;

-- Skryt: de som ser Ada vet. Cleo har inte varit där.
select public.join_scene('00000000-0000-7000-8000-00000000a022', '00000000-0000-7000-8000-0000000002f1');
select public.join_scene('00000000-0000-7000-8000-00000000b022', '00000000-0000-7000-8000-0000000002f1');
select is(public.business_boast('00000000-0000-7000-8000-00000000a022', 'kafe-sundet', 'Kaféet är mitt.') ->> 'knew', '1',
  'Bo hör det');
select is((select level from public.business_knowledge where character_id = '00000000-0000-7000-8000-00000000b022'), 3::smallint,
  'Bo vet');
select is((select visibility from public.business where id = '00000000-0000-7000-8000-0000000002b1'), 1::smallint, 'det pratas mer');
select throws_ok($$ select public.business_boast('00000000-0000-7000-8000-00000000b022', 'kafe-sundet', 'Mitt.') $$,
  'P0001', 'NOT_FOUND', 'man skryter bara om sitt eget');

-- Rykten: vid synlighet 5 går ett namn runt, till alla utom ägaren.
update public.business set visibility = 5 where id = '00000000-0000-7000-8000-0000000002b1';
select public.business_rumors('00000000-0000-7000-8000-0000000000e2');
select is((select level from public.business_knowledge where character_id = '00000000-0000-7000-8000-00000000c022'), 2::smallint,
  'Cleo misstänker efter ryktet');
select is((select count(*)::int from public.business_knowledge where character_id = '00000000-0000-7000-8000-00000000a022'), 0,
  'ägaren hör inte rykten om sig själv');

-- Avkastning: utsugning ger dubbelt (nivå 2 + klan = 3, nattliv 1 K per nivå) och sänker lojaliteten.
select public.business_set_extraction('00000000-0000-7000-8000-00000000a022', 'kafe-sundet', 'utsugning');
select public.settle_businesses('00000000-0000-7000-8000-0000000002c1');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a022'), 1600,
  'utsugning ger 6 K');
select is((select keeper_loyalty from public.business where id = '00000000-0000-7000-8000-0000000002b1'), 1::smallint, 'Marja tröttnar');

select * from finish();
rollback;
