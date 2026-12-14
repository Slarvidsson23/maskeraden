-- Vem du är (14 december): spelaren läser bara summorna för sin egen rollperson, och spelledningen ser
-- beskrivningen som en grupp och kurvorna per berättelse, aldrig kopplade till konto eller rollperson.
begin;
select plan(11);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000089aa', 'a89@example.com'),
  ('00000000-0000-0000-0000-0000000089cc', 'c89@example.com'),
  ('00000000-0000-0000-0000-0000000089bb', 'b89@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000089aa', 'spelare89');
select public.complete_onboarding('00000000-0000-0000-0000-0000000089cc', 'annan89');
select public.complete_onboarding('00000000-0000-0000-0000-0000000089bb', 'ledare89');
insert into public.platform_role (account_id, role) values ('00000000-0000-0000-0000-0000000089bb', 'storyteller');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values
  ('00000000-0000-7000-8000-00000000a891', (select id from v), '00000000-0000-0000-0000-0000000089aa',
   'vampire', 'active', 'brujah', 9, false, 'neonate'),
  ('00000000-0000-7000-8000-00000000a892', (select id from v), '00000000-0000-0000-0000-0000000089cc',
   'vampire', 'active', 'ventrue', 9, false, 'neonate');
insert into public.story_run (id, character_id, story_id, story_version, node_id, status) values
  ('00000000-0000-7000-8000-00000000b891', '00000000-0000-7000-8000-00000000a891', 'prov-89', 1, 'e', 'done'),
  ('00000000-0000-7000-8000-00000000b892', '00000000-0000-7000-8000-00000000a892', 'prov-89', 1, 'a', 'active');

-- Den första förlorar två i Mänsklighet på sex val; den andra gör ett enda val.
select public.log_choice_event(jsonb_build_object(
  'run_id', '00000000-0000-7000-8000-00000000b891', 'character_id', '00000000-0000-7000-8000-00000000a891',
  'game', 'giovanni', 'era', 'viktoriansk-1848', 'story_id', 'prov-89', 'node_id', 'n' || g, 'choice_id', 'x',
  'outcome', 'auto', 'humanity', case when g <= 2 then -1 else 0 end, 'blood', -1,
  'clan', 'brujah', 'kind', 'vampire'))
from generate_series(1, 6) g;
select public.log_choice_event(jsonb_build_object(
  'run_id', '00000000-0000-7000-8000-00000000b892', 'character_id', '00000000-0000-7000-8000-00000000a892',
  'game', 'giovanni', 'era', 'viktoriansk-1848', 'story_id', 'prov-89', 'node_id', 'a', 'choice_id', 'x',
  'outcome', 'auto', 'clan', 'ventrue', 'kind', 'vampire'));

select is(public.profile_key(3, 0, 0, 0, 0, 0), 'oskriven', 'för få val ger ingen beskrivning');
select is(public.profile_key(10, 2, 0, 1, 0, 0), 'trogen', 'den som höll emot och inte föll är trogen');
select is(public.profile_key(10, 6, 0, 0, 0, 0), 'djarv', 'den som slår ofta är djärv');

-- Spelaren
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000089aa';
select is(public.my_profile('00000000-0000-7000-8000-00000000a891') ->> 'key', 'fallen',
  'spelaren ser sin egen beskrivning');
select is((public.my_profile('00000000-0000-7000-8000-00000000a891') -> 'parts' -> 0 ->> 'choices')::integer, 6,
  'del för del');
select throws_ok($$select public.my_profile('00000000-0000-7000-8000-00000000a892')$$, '42501', null,
  'men aldrig någon annans');
select throws_ok($$select * from public.eval_profiles(30, null, null, null, null)$$, '42501', null,
  'och inte beskrivningarna för alla');
select throws_ok($$select public.eval_curves(30)$$, '42501', null, 'eller kurvorna');

-- Spelledningen
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000089bb';
select is((select count(*)::integer from jsonb_array_elements(
  public.eval_overview(30, 'giovanni', null, null, null, 'profile') -> 'groups') g
  where g ->> 'key' in ('fallen', 'oskriven')), 2, 'spelledningen grupperar efter beskrivningen');
select is((select (c ->> 'humanity')::numeric from jsonb_array_elements(public.eval_curves(30, 'giovanni')) c
  where c ->> 'profile' = 'fallen'), -2.00, 'och ser kurvorna per beskrivning');
select ok(position('00000000-0000-7000-8000-00000000a891' in public.eval_curves(30)::text) = 0
  and position('spelare89' in public.eval_overview(30, null, null, null, null, 'profile')::text) = 0,
  'utan rollpersonens id eller kontots namn');

select * from finish();
rollback;
