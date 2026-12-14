-- Utvärderingen (14 december): varje val blir en händelse som bara spelservern skriver och bara spelledningen läser,
-- genom funktioner som aldrig lämnar ut namn, konto eller rollpersonens id.
begin;
select plan(14);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000087aa', 'a87@example.com'),
  ('00000000-0000-0000-0000-0000000087bb', 'b87@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000087aa', 'spelare87');
select public.complete_onboarding('00000000-0000-0000-0000-0000000087bb', 'ledare87');
insert into public.platform_role (account_id, role) values ('00000000-0000-0000-0000-0000000087bb', 'storyteller');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a871', (select id from v), '00000000-0000-0000-0000-0000000087aa',
        'vampire', 'active', 'brujah', 9, false, 'neonate');
insert into public.story_run (id, character_id, story_id, story_version, node_id, status)
values ('00000000-0000-7000-8000-00000000b871', '00000000-0000-7000-8000-00000000a871', 'prov-87', 1, 'b', 'abandoned');

select public.log_choice_event(jsonb_build_object(
  'run_id', '00000000-0000-7000-8000-00000000b871', 'character_id', '00000000-0000-7000-8000-00000000a871',
  'game', 'giovanni', 'era', 'viktoriansk-1848', 'story_id', 'prov-87', 'node_id', 'a', 'choice_id', 'ga',
  'next_node', 'b', 'outcome', 'botch', 'pool', 4, 'difficulty', 7, 'expected', 0.5, 'successes', 0,
  'humanity', -1, 'options', '[{"id": "ga", "available": true}, {"id": "lur", "available": false}]'::jsonb,
  'clan', 'brujah', 'kind', 'vampire'));

select is((select count(*)::integer from public.choice_event where story_id = 'prov-87'), 1, 'servern skriver valet');

-- Spelaren
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000087aa';
select throws_ok($$select count(*) from public.choice_event$$, '42501', null,
  'en spelare läser inga händelser, inte ens sina egna');
select throws_ok($$select public.log_choice_event('{}')$$, '42501', null, 'en spelare kan inte skriva händelser');
select throws_ok($$select public.eval_overview(30)$$, '42501', null, 'en spelare kan inte läsa översikten');
select throws_ok($$select public.eval_story('prov-87', 30)$$, '42501', null, 'eller en berättelse');
select throws_ok($$select public.eval_rolls(30)$$, '42501', null, 'eller slagen');
select throws_ok($$select public.eval_runs(30)$$, '42501', null, 'eller genomspelningarna');
select throws_ok($$select public.eval_run('00000000-0000-7000-8000-00000000b871')$$, '42501', null,
  'eller en enskild genomspelning');

-- Spelledningen
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000087bb';
select is((public.eval_overview(30, 'giovanni') -> 'totals' ->> 'choices')::integer, 1, 'spelledningen ser summorna');
select is(public.eval_overview(30, null, null, null, null, 'clan') -> 'groups' -> 0 ->> 'key', 'brujah',
  'och grupper av likar');
select is((public.eval_story('prov-87', 30) -> 'nodes' -> 0 -> 'locked' ->> 'lur')::integer, 1,
  'och hur ofta ett val var låst');
select is((public.eval_rolls(30, 'giovanni') -> 0 ->> 'botch')::numeric, 1.000, 'och slagen mot förväntan');
select ok(public.eval_runs(30) -> 0 ->> 'player' like 'S-%', 'en genomspelning har ett anonymt nummer');
select ok(position('00000000-0000-7000-8000-00000000a871' in public.eval_runs(30)::text) = 0
  and position('spelare87' in public.eval_runs(30)::text) = 0
  and position('00000000-0000-7000-8000-00000000a871' in public.eval_run('00000000-0000-7000-8000-00000000b871')::text) = 0,
  'varken rollpersonens id eller kontots namn lämnas ut');

select * from finish();
rollback;
