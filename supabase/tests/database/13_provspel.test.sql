-- Provspel: spelledningen kan spola fram sina egna rollpersoner, aldrig någon annans.
begin;
select plan(5);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000cd', 'test13', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000003aa', '00000000-0000-7000-8000-0000000000cd', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000013aa', 'a13@example.com'),
  ('00000000-0000-0000-0000-0000000013bb', 'b13@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a013', '00000000-0000-7000-8000-0000000000cd', '00000000-0000-0000-0000-0000000013aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b013', '00000000-0000-7000-8000-0000000000cd', '00000000-0000-0000-0000-0000000013bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a013'), ('00000000-0000-7000-8000-00000000b013');
select public.touch_night('00000000-0000-7000-8000-00000000a013');
select public.touch_night('00000000-0000-7000-8000-00000000b013');
select public.spend_hours('00000000-0000-7000-8000-00000000a013', 6);
select public.spend_hours('00000000-0000-7000-8000-00000000b013', 6);
insert into public.delayed_consequence (character_id, run_at, effects, note, title, source) values
  ('00000000-0000-7000-8000-00000000a013', now() + interval '1 day', '[{"type":"willpower","amount":1}]', 'Nadja räknade påsarna.', 'Nattkliniken', 'fn-nattkliniken'),
  ('00000000-0000-7000-8000-00000000b013', now() + interval '1 day', '[{"type":"willpower","amount":1}]', 'Något annat.', 'X', 'x');

select is(public.staff_test_next_night('00000000-0000-0000-0000-0000000013aa'),
  '{"characters": 1, "consequences": 1}'::jsonb, 'spelledaren spolar fram sin egen rollperson');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a013'), 6,
  'timmarna är påfyllda');
select isnt((select done_at from public.delayed_consequence where character_id = '00000000-0000-7000-8000-00000000a013'), null,
  'och den egna följden har inträffat');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000b013'), 0,
  'någon annans timmar rörs inte');
select is((select done_at from public.delayed_consequence where character_id = '00000000-0000-7000-8000-00000000b013'), null,
  'och inte heller någon annans följder');

select * from finish();
rollback;
