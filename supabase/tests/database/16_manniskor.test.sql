-- Människorna på platserna: bifigurer kommer in när någon går in på platsen och går när den sista spelaren
-- har gått. Schemat är källdata. Med läckagetester.
begin;
select plan(9);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000d0', 'test16', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000016aa', 'a16@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a016', '00000000-0000-7000-8000-0000000000d0', '00000000-0000-0000-0000-0000000016aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c016', '00000000-0000-7000-8000-0000000000d0', null, 'mortal_pc', 'active', null, null, 'recognized', true, 'fledgling'),
  ('00000000-0000-7000-8000-00000000d016', '00000000-0000-7000-8000-0000000000d0', null, 'mortal_pc', 'active', null, null, 'recognized', true, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0016', '00000000-0000-7000-8000-00000000a016', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000c0016', '00000000-0000-7000-8000-00000000c016', 'Vakten', 'en vakt', true),
  ('00000000-0000-7000-8000-0000000d0016', '00000000-0000-7000-8000-00000000d016', 'Sovaren', 'en som sover', true);
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000006f1', '00000000-0000-7000-8000-0000000000d0', 'kajen', 'Kajen', 'permanent');
insert into public.npc (id, chronicle_id, slug, name, kind, persona_id) values
  ('00000000-0000-7000-8000-0000000c1016', '00000000-0000-7000-8000-0000000000d0', 'vakten', 'Vakten', 'human', '00000000-0000-7000-8000-0000000c0016'),
  ('00000000-0000-7000-8000-0000000d1016', '00000000-0000-7000-8000-0000000000d0', 'sovaren', 'Sovaren', 'human', '00000000-0000-7000-8000-0000000d0016');
-- Vakten är alltid där. Sovaren aldrig just den här timmen.
insert into public.npc_presence (npc_id, place_id, from_hour, to_hour) values
  ('00000000-0000-7000-8000-0000000c1016', '00000000-0000-7000-8000-0000000006f1', 0, 23),
  ('00000000-0000-7000-8000-0000000d1016', '00000000-0000-7000-8000-0000000006f1',
   ((public.city_hour() + 1) % 24)::smallint, ((public.city_hour() + 1) % 24)::smallint);

select ok(public.npc_here(22::smallint, 3::smallint, 1::smallint) and not public.npc_here(22::smallint, 3::smallint, 12::smallint),
  'timmar över midnatt räknas rätt');
select is(public.populate_place('00000000-0000-7000-8000-0000000006f1'), 1, 'bara den som ska vara där kommer in');
select is(public.populate_place('00000000-0000-7000-8000-0000000006f1'), 0, 'att ställa i ordning igen gör ingenting');

-- Ada går in och hamnar i samma scen som vakten.
create temp table s as select public.join_scene('00000000-0000-7000-8000-00000000a016', '00000000-0000-7000-8000-0000000006f1') as id;
select is((select count(*)::int from public.active_participants((select id from s))), 2, 'Ada och vakten är i samma scen');

-- Spelaren ser vakten som en person i scenen, inte schemat och inte bifigurens rollperson-id.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000016aa';
select ok((public.my_scene('00000000-0000-7000-8000-00000000a016') -> 'participants')::text like '%en vakt%',
  'Ada uppfattar vakten');
select unalike((public.my_scene('00000000-0000-7000-8000-00000000a016'))::text, '%00000000-0000-7000-8000-00000000c016%',
  'vaktens rollperson-id når inte spelaren');
select throws_ok($$ select * from public.npc_presence $$, '42501', null, 'schemat går inte att läsa');
select throws_ok($$ select public.populate_place('00000000-0000-7000-8000-0000000006f1') $$, '42501', null,
  'spelaren kan inte ställa bifigurer på en plats');
reset role;

-- När Ada går stängs scenen, och vakten går också.
select public.leave_scene('00000000-0000-7000-8000-00000000a016', (select id from s));
select public.settle_npcs((select id from s));
select is((select status from public.scene where id = (select id from s)), 'closed', 'scenen stängs när den sista spelaren har gått');

select * from finish();
rollback;
