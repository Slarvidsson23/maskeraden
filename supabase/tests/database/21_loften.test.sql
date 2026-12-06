-- Löftena från första natten och förvandlingen. Bara rollen själv ser sina löften.
begin;
select plan(7);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e1', 'test21', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000021aa', 'a21@example.com'),
  ('00000000-0000-0000-0000-0000000021bb', 'b21@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a021', '00000000-0000-7000-8000-0000000000e1', '00000000-0000-0000-0000-0000000021aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b021', '00000000-0000-7000-8000-0000000000e1', '00000000-0000-0000-0000-0000000021bb', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a021'), ('00000000-0000-7000-8000-00000000b021');

select public.choose_vows('00000000-0000-7000-8000-00000000a021', array['sovande', 'karlek']);
select throws_ok($$ select public.choose_vows('00000000-0000-7000-8000-00000000a021', array['doda']) $$,
  'P0001', 'ALREADY_CHOSEN', 'löftena ges en gång');
select throws_ok($$ select public.choose_vows('00000000-0000-7000-8000-00000000b021', array['sovande','karlek','ljuga','minne']) $$,
  'P0001', 'INVALID', 'högst tre löften');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a021',
  '[{"type":"vow","vow":"sovande","line":"Första natten sa du: x. I natt: y."}]', 'soderport', 12, 'Prov', 'prov');
select isnt((select broken_at from public.vow where character_id = '00000000-0000-7000-8000-00000000a021' and key = 'sovande'),
  null, 'löftet är brutet');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a021',
  '[{"type":"vow","vow":"sovande","line":"igen"}]', 'soderport', 12, 'Prov', 'prov') -> 0 ->> 'result'), 'unchanged',
  'ett brutet löfte bryts bara en gång');
select is((select broken_line from public.vow where character_id = '00000000-0000-7000-8000-00000000a021' and key = 'sovande'),
  'Första natten sa du: x. I natt: y.', 'första gången står kvar');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000021bb';
select is((select count(*)::int from public.vow), 0, 'ingen annan ser löftena');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000021aa';
select is((select count(*)::int from public.vow), 2, 'rollen ser sina egna');
reset role;

select * from finish();
rollback;
