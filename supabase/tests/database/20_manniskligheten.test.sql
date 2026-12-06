-- Mänskligheten: ambition och band väljs en gång, synder sänker Humanity, insikter syns bara för ägaren.
begin;
select plan(10);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e0', 'test20', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000020aa', 'a20@example.com'),
  ('00000000-0000-0000-0000-0000000020bb', 'b20@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a020', '00000000-0000-7000-8000-0000000000e0', '00000000-0000-0000-0000-0000000020aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b020', '00000000-0000-7000-8000-0000000000e0', '00000000-0000-0000-0000-0000000020bb', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id, humanity, virtues) values
  ('00000000-0000-7000-8000-00000000a020', 1, '{"conscience": 3, "self_control": 3, "courage": 2}'),
  ('00000000-0000-7000-8000-00000000b020', 7, '{"conscience": 3, "self_control": 3, "courage": 2}');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0020', '00000000-0000-7000-8000-00000000a020', 'Ada', 'en kvinna', true);

select public.choose_ambition('00000000-0000-7000-8000-00000000a020', 'skydda', 'Elin', 'syster');
select is((select tie_state from public.character where id = '00000000-0000-7000-8000-00000000a020'), 'tryggt', 'bandet börjar tryggt');
select throws_ok($$ select public.choose_ambition('00000000-0000-7000-8000-00000000a020', 'hovet', null, null) $$,
  'P0001', 'ALREADY_CHOSEN', 'ambitionen väljs en gång');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a020',
  '[{"type":"humanity","amount":-1,"conscience":-1,"reason":"Stöld"},
    {"type":"tie","state":"oroligt","note":"Elin undrar."},
    {"type":"insight","key":"prov.ett","title":"Du stannade","text":"Det kostade."}]',
  'soderport', 12, 'Prov', 'prov');
select is((select humanity from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a020')::int, 0, 'Humanity sjunker ett steg');
select is((select (virtues ->> 'conscience')::int from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a020'), 2,
  'en botch sänker även Samvete');
select is((select count(*)::int from public.action where actor_character_id = '00000000-0000-7000-8000-00000000a020'
            and status = 'st_review'), 1, 'Humanity 0 går till spelledningen');
select is((select tie_state from public.character where id = '00000000-0000-7000-8000-00000000a020'), 'oroligt', 'bandet blir oroligt');

-- Utan band ändras inget band.
select public.apply_story_effects('00000000-0000-7000-8000-00000000b020', '[{"type":"tie","state":"hotat","note":"x"}]',
  'soderport', 12, 'Prov', 'prov');
select is((select tie_state from public.character where id = '00000000-0000-7000-8000-00000000b020'), null, 'utan band inget läge');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000020aa';
select is((select count(*)::int from public.insight), 1, 'Ada ser sin insikt');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000020bb';
select is((select count(*)::int from public.insight), 0, 'ingen annan ser den');
select throws_ok($$ insert into public.insight (character_id, key, title, text) values
  ('00000000-0000-7000-8000-00000000b020', 'fusk', 'x', 'y') $$, '42501', null, 'insikter skrivs bara av servern');
reset role;

select * from finish();
rollback;
