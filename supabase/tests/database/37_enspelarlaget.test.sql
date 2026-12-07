-- Enspelarläget: krönikans läge, och att backa ett rent steg i en berättelse.
begin;
select plan(6);

select is(public.game_mode(), (select mode from public.chronicle where slug = 'vinterhamn'), 'läget läses från krönikan');

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e7', 'test37', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000037aa', 'a37@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a037', '00000000-0000-7000-8000-0000000000e7', '00000000-0000-0000-0000-0000000037aa',
        'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a037');
insert into public.story_run (id, character_id, story_id, story_version, node_id)
values ('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037', 'test', 1, 'start');

-- Ett rent steg: inget slag, ingen följd.
select public.story_step('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037', 'b', 'Du går fram.',
  null, '[]', 'soderport', 10, 'Test', 'start', null, null);
select is((select node_id from public.story_run where id = '00000000-0000-7000-8000-0000000c0037'), 'b', 'steget togs');
select is(public.story_back('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037'), 'start',
  'backa tar tillbaka det');
select is((select jsonb_array_length(log) from public.story_run where id = '00000000-0000-7000-8000-0000000c0037'), 0,
  'och stryker det ur loggen');

-- Ett steg med slag går inte att ta tillbaka.
select public.story_step('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037', 'b', 'Det lyckas.',
  '{"dice":[8],"result":"success"}', '[]', 'soderport', 10, 'Test', 'start', null, null);
select throws_ok($$ select public.story_back('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037') $$,
  'P0001', 'CANNOT_UNDO', 'ett slag kan inte tas tillbaka');

set local role authenticated;
select throws_ok($$ select public.story_back('00000000-0000-7000-8000-0000000c0037', '00000000-0000-7000-8000-00000000a037') $$,
  '42501', null, 'bara spelservern backar');
reset role;

select * from finish();
rollback;
