-- Egen jakt i en rörelse och att ta föreståndaren.
begin;
select plan(9);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000eb', 'test31', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-000000000bc1', '00000000-0000-7000-8000-0000000000eb', 1,
        now() - interval '3 days', now() + interval '4 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-000000000bd1', '00000000-0000-7000-8000-0000000000eb', 'd31', 'D');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-000000000ba1', '00000000-0000-7000-8000-000000000bd1', 'a31', 'A', 'vacant', 6, 10, 10);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name, hunt) values
  ('00000000-0000-7000-8000-000000000bb1', '00000000-0000-7000-8000-0000000000eb', 'kafe31',
   '00000000-0000-7000-8000-000000000ba1', 'nightlife', 2, 'Kaféet', 2);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000031aa', 'a31@example.com'),
  ('00000000-0000-0000-0000-0000000031bb', 'b31@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a031', '00000000-0000-7000-8000-0000000000eb', '00000000-0000-0000-0000-0000000031aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b031', '00000000-0000-7000-8000-0000000000eb', '00000000-0000-0000-0000-0000000031bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0031', '00000000-0000-7000-8000-00000000a031', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0031', '00000000-0000-7000-8000-00000000b031', 'Bo', 'en man', true);
insert into public.character_sheet (character_id, blood_cur) values
  ('00000000-0000-7000-8000-00000000a031', 3), ('00000000-0000-7000-8000-00000000b031', 5);
update public.purse set capital = 5000 where character_id = '00000000-0000-7000-8000-00000000b031';
update public.business set owner_character_id = '00000000-0000-7000-8000-00000000a031',
                           owner_persona_id = '00000000-0000-7000-8000-0000000a0031'
 where id = '00000000-0000-7000-8000-000000000bb1';

-- Egen jakt.
insert into public.character_night (character_id, night_id)
values ('00000000-0000-7000-8000-00000000a031', public.current_night('00000000-0000-7000-8000-0000000000eb'));
select throws_ok($$ select public.business_hunt('00000000-0000-7000-8000-00000000b031', 'kafe31') $$,
  'P0001', 'NOT_FOUND', 'bara ägaren jagar där');
select is(public.business_hunt('00000000-0000-7000-8000-00000000a031', 'kafe31') ->> 'blood', '2', 'Ada jagar bland sina egna');
select is((select blood_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a031'),
  5::smallint, 'och får blod');
select is((select visibility from public.business where slug = 'kafe31'), 1::smallint, 'det syns');
select throws_ok($$ select public.business_hunt('00000000-0000-7000-8000-00000000a031', 'kafe31') $$,
  'P0001', 'ALREADY_HUNTED', 'en gång per natt');

-- Blod från rörelsen vid kapitelskiftet, upp till taket.
update public.business set blood = 1 where slug = 'kafe31';
select public.settle_businesses('00000000-0000-7000-8000-000000000bc1');
select is((select blood_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a031'),
  6::smallint, 'rörelsen ger blod vid kapitelskiftet');

-- Att ta föreståndaren.
select public.business_learn('00000000-0000-7000-8000-00000000b031', '00000000-0000-7000-8000-000000000bb1', 2,
                             '00000000-0000-7000-8000-0000000a0031', 'test');
select is(public.business_attack('00000000-0000-7000-8000-00000000b031', 'kafe31', 'forestandaren', 2) ->> 'result',
  'opened', 'Bo köper föreståndaren');
update public.business_challenge set opened_at = now() - interval '3 days';
select public.resolve_business_challenges('00000000-0000-7000-8000-000000000bc1');
select is((select keeper_loyalty from public.business where slug = 'kafe31'), 0::smallint,
  'föreståndaren bryr sig inte längre om Ada');
select is((select level from public.business_knowledge where character_id = '00000000-0000-7000-8000-00000000b031'
            and business_id = '00000000-0000-7000-8000-000000000bb1'), 3::smallint, 'och Bo vet vem som äger');

select * from finish();
rollback;
