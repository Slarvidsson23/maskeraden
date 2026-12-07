-- Verksamhetsbågar: följder för en rörelse, direkt och fördröjt, bara för ägaren.
begin;
select plan(5);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ed', 'test33', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-000000000dc1', '00000000-0000-7000-8000-0000000000ed', 1,
        now() - interval '3 days', now() + interval '4 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-000000000dd1', '00000000-0000-7000-8000-0000000000ed', 'd33', 'D');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-000000000da1', '00000000-0000-7000-8000-000000000dd1', 'a33', 'A', 'vacant', 6, 10, 10);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name) values
  ('00000000-0000-7000-8000-000000000db1', '00000000-0000-7000-8000-0000000000ed', 'kafe33',
   '00000000-0000-7000-8000-000000000da1', 'nightlife', 2, 'Kaféet');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000033aa', 'a33@example.com'),
  ('00000000-0000-0000-0000-0000000033bb', 'b33@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a033', '00000000-0000-7000-8000-0000000000ed', '00000000-0000-0000-0000-0000000033aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b033', '00000000-0000-7000-8000-0000000000ed', '00000000-0000-0000-0000-0000000033bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a033'), ('00000000-0000-7000-8000-00000000b033');
update public.purse set capital = 200 where character_id = '00000000-0000-7000-8000-00000000a033';
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0033', '00000000-0000-7000-8000-00000000a033', 'Ada', 'en kvinna', true);
update public.business set owner_character_id = '00000000-0000-7000-8000-00000000a033',
                           owner_persona_id = '00000000-0000-7000-8000-0000000a0033' where slug = 'kafe33';

select is(public.business_story_effect('00000000-0000-7000-8000-00000000b033', 'kafe33', 2, 0, 0, 0, 'x'), false,
  'bara ägaren');
select is(public.business_story_effect('00000000-0000-7000-8000-00000000a033', 'kafe33', 5, 1, 0, -300, 'Marja'), true,
  'ägarens rörelse ändras');
select is((select keeper_loyalty from public.business where slug = 'kafe33'), 5::smallint, 'högst två steg åt gången');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a033'), 0,
  'kapitalet tas så långt det räcker');

insert into public.delayed_consequence (character_id, run_at, effects, note, title) values
  ('00000000-0000-7000-8000-00000000a033', now() - interval '1 minute',
   '[{"type":"business","slug":"kafe33","loyalty":-2,"level":-1,"note":"Stängt."}]', 'Stängt en vecka.', 'Marja');
select public.run_delayed_consequences();
select is((select level from public.business where slug = 'kafe33'), 1::smallint, 'en fördröjd följd når rörelsen');

select * from finish();
rollback;
