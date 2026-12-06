-- Rörelserna upptäcks: man ser bara det man har varit nära, hört om eller äger. Pratar folk redan om en ägare
-- anar man att någon står bakom. Ingen ser vem.
begin;
select plan(8);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e4', 'test24', 'Test');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000004d1', '00000000-0000-7000-8000-0000000000e4', 'hamnen', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000004a1', '00000000-0000-7000-8000-0000000004d1', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10),
  ('00000000-0000-7000-8000-0000000004a2', '00000000-0000-7000-8000-0000000004d1', 'farjelaget', 'Färjeläget', 'vacant', 6, 10, 10);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name) values
  ('00000000-0000-7000-8000-0000000004b1', '00000000-0000-7000-8000-0000000000e4', 'kafe-sundet', '00000000-0000-7000-8000-0000000004a1', 'nightlife', 2, 'Kafé Sundet'),
  ('00000000-0000-7000-8000-0000000004b2', '00000000-0000-7000-8000-0000000000e4', 'varvet', '00000000-0000-7000-8000-0000000004a1', 'industry', 2, 'Varvet'),
  ('00000000-0000-7000-8000-0000000004b3', '00000000-0000-7000-8000-0000000000e4', 'natt-akuten', '00000000-0000-7000-8000-0000000004a2', 'hospital', 2, 'Natt-akuten');
insert into public.place (id, chronicle_id, slug, name, kind, is_elysium, area_id)
values ('00000000-0000-7000-8000-0000000004f1', '00000000-0000-7000-8000-0000000000e4', 'kaj-4', 'Kaj 4', 'permanent', false,
        '00000000-0000-7000-8000-0000000004a1');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000024aa', 'a24@example.com'),
  ('00000000-0000-0000-0000-0000000024bb', 'b24@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a024', '00000000-0000-7000-8000-0000000000e4', '00000000-0000-0000-0000-0000000024aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b024', '00000000-0000-7000-8000-0000000000e4', '00000000-0000-0000-0000-0000000024bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a024'), ('00000000-0000-7000-8000-00000000b024');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0024', '00000000-0000-7000-8000-00000000a024', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0024', '00000000-0000-7000-8000-00000000b024', 'Bo', 'en man', true);

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000024aa';
select is(public.business_list('00000000-0000-7000-8000-00000000a024'), '[]'::jsonb, 'Ada har inte sett något än');
select throws_ok($$ select public.business_acquire('00000000-0000-7000-8000-00000000a024', 'kafe-sundet') $$,
  'P0001', 'NOT_FOUND', 'man köper inte in sig i det man aldrig sett');

select public.join_scene('00000000-0000-7000-8000-00000000a024', '00000000-0000-7000-8000-0000000004f1');
select is(jsonb_array_length(public.business_list('00000000-0000-7000-8000-00000000a024')), 2,
  'efter en natt på kaj 4 ser hon kajernas två rörelser');
select ok(not exists (select 1 from jsonb_array_elements(public.business_list('00000000-0000-7000-8000-00000000a024')) x
                       where x ->> 'slug' = 'natt-akuten'), 'men inte färjelägets');
select is((public.business_list('00000000-0000-7000-8000-00000000a024') -> 0 ->> 'seen'), 'Du har varit på Kaj 4',
  'och hon ser var hon såg dem');

-- Ada köper Kafé Sundet, och det börjar pratas.
update public.purse set capital = 2000 where character_id = '00000000-0000-7000-8000-00000000a024';
select public.business_acquire('00000000-0000-7000-8000-00000000a024', 'kafe-sundet');
update public.business set visibility = 2 where id = '00000000-0000-7000-8000-0000000004b1';

select is(public.discover_area_slug('00000000-0000-7000-8000-00000000b024', 'kajerna', 'Du har hört om kajerna'), 2,
  'Bo kommer till kajerna');
select is((select level from public.business_knowledge where character_id = '00000000-0000-7000-8000-00000000b024'
            and business_id = '00000000-0000-7000-8000-0000000004b1'), 1::smallint, 'och anar att någon står bakom kaféet');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000024bb';
select ok(position('Ada' in public.business_list('00000000-0000-7000-8000-00000000b024')::text) = 0, 'men inte vem');
reset role;

select * from finish();
rollback;
