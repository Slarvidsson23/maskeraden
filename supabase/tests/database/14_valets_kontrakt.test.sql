-- Valets kontrakt: kvittot bygger på det som hände, samma avsikt verkställs en gång, och en story kan pausas.
begin;
select plan(14);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ce', 'test14', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000004aa', '00000000-0000-7000-8000-0000000000ce', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000004da', '00000000-0000-7000-8000-0000000000ce', 'd', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-0000000004ea', '00000000-0000-7000-8000-0000000004da', 'soderport', 'Söderport', 'vacant', 6, 10, 10);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000014aa', 'a14@example.com'),
  ('00000000-0000-0000-0000-0000000014bb', 'b14@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a014', '00000000-0000-7000-8000-0000000000ce', '00000000-0000-0000-0000-0000000014aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b014', '00000000-0000-7000-8000-0000000000ce', '00000000-0000-0000-0000-0000000014bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id, blood_cur) values
  ('00000000-0000-7000-8000-00000000a014', 9), ('00000000-0000-7000-8000-00000000b014', 5);
select public.touch_night('00000000-0000-7000-8000-00000000a014');
select public.touch_night('00000000-0000-7000-8000-00000000b014');

create temp table r (who text, id uuid);
insert into r select 'a', public.start_story('00000000-0000-7000-8000-00000000a014', 'fn-jakten', 1, 'start', 2, 'once');
insert into r select 'b', public.start_story('00000000-0000-7000-8000-00000000b014', 'fn-jakten', 1, 'start', 2, 'once');

-- ---------- Kvittot bygger på det som hände ----------
create temp table res (who text, v jsonb);
insert into res select 'a1', public.story_step((select id from r where who = 'a'), '00000000-0000-7000-8000-00000000a014', 'sleeper',
  'Du dricker.', null, '[{"type":"blood","amount":3},
   {"type":"evidence","key":"k.kvitto","title":"Kvittot","text":"Betalt.","copy":{"title":"Kroken är tom","text":"Någon har redan tagit kvittot."}}]',
  'soderport', 10, 'Klockan två', 'start', 'nyckel-a1', 0);
select is((select v -> 'applied' -> 0 ->> 'applied' from res where who = 'a1'), '2', 'blodet räknas efter taket: 8 blir 10, inte 11');
select is((select v -> 'applied' -> 1 ->> 'result' from res where who = 'a1'), 'original', 'den första får originalet');
insert into res select 'b1', public.story_step((select id from r where who = 'b'), '00000000-0000-7000-8000-00000000b014', 'sleeper',
  'Du stoppar kvittot i fickan.', null, '[{"type":"evidence","key":"k.kvitto","title":"Kvittot","text":"Betalt.","copy":{"title":"Kroken är tom","text":"Någon har redan tagit kvittot."}}]',
  'soderport', 10, 'Klockan två', 'start', 'nyckel-b1', 0);
select is((select v -> 'applied' -> 0 ->> 'result' from res where who = 'b1'), 'copy', 'den andra får kopians uppgift');
select is((select v ->> 'text' from res where who = 'b1'), 'Någon har redan tagit kvittot.',
  'och texten berättar vad hon faktiskt hittade');

-- ---------- Samma avsikt verkställs en gång ----------
insert into res select 'a1igen', public.story_step((select id from r where who = 'a'), '00000000-0000-7000-8000-00000000a014', 'sleeper',
  'Du dricker.', null, '[{"type":"blood","amount":3}]', 'soderport', 10, 'Klockan två', 'start', 'nyckel-a1', 0);
select is((select v ->> 'replay' from res where who = 'a1igen'), 'true', 'ett omsänt val ger samma resultat');
select is((select revision from public.story_run where id = (select id from r where who = 'a')), 1, 'utan att verkställas igen');
select throws_ok($$select public.story_step((select id from r where who = 'a'), '00000000-0000-7000-8000-00000000a014', 'END',
  'x', null, '[]', 'soderport', 10, 'Klockan två', 'sleeper', 'nyckel-a2', 0)$$, 'P0001', 'STORY_STALE',
  'ett val från en äldre bild av storyn verkställs inte');

-- ---------- Paus ----------
update public.story_run set status = 'paused' where id = (select id from r where who = 'a');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a014'), 4,
  'timmarna betalades när storyn började');
select is(public.start_story('00000000-0000-7000-8000-00000000a014', 'fn-jakten', 1, 'start', 2, 'once'),
  (select id from r where who = 'a'), 'en pausad story fortsätter där den slutade');
select is((select node_id from public.story_run where id = (select id from r where who = 'a')), 'sleeper', 'i samma läge');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a014'), 4,
  'utan att timmarna dras igen');
select is((select blood_cur::int from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a014'), 10,
  'och det som redan hänt står kvar');

-- ---------- Gemensam start ----------
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary, max_chapters)
values ('00000000-0000-7000-8000-0000000c4014', '00000000-0000-7000-8000-0000000000ce', 'kaj4', 'Kaj 4', 'p', 'q', 'main', 'planned', false, '', 4);
select is(public.apply_story_effects('00000000-0000-7000-8000-00000000a014', '[{"type":"scenario_start","scenario":"kaj4"}]',
  'soderport', 10, 'x', 'x') -> 0 ->> 'result', 'started', 'den första sätter igång scenariot');
select is(public.apply_story_effects('00000000-0000-7000-8000-00000000b014', '[{"type":"scenario_start","scenario":"kaj4"}]',
  'soderport', 10, 'x', 'x') -> 0 ->> 'result', 'unchanged', 'den andra får inget fel, och scenariot startar inte igen');

select * from finish();
rollback;
