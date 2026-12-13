-- Låsta scener, tillstånd och ensemble (G4). Middagen låser rollen tills release; Lady Jadviga kan dominera henne;
-- gästernas öden finns i krönikan, men spelaren ser bara de gäster hon har uppfattat.
begin;
select plan(20);

create temp table k on commit drop as select public.build_world('karpaterna-1444') as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000077aa', 'a77@example.com'),
  ('00000000-0000-0000-0000-0000000077bb', 'b77@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation)
select '00000000-0000-7000-8000-00000000a077', id, '00000000-0000-0000-0000-0000000077aa', 'mortal_pc', 'active', 'ventrue', 13 from k;
insert into public.character_sheet (character_id, blood_cur, willpower_perm, willpower_cur)
values ('00000000-0000-7000-8000-00000000a077', 5, 4, 4);
select public.touch_night('00000000-0000-7000-8000-00000000a077');

-- Låset.
create temp table r on commit drop as
  select public.start_story('00000000-0000-7000-8000-00000000a077', 'middagen', 1, 'vardshuset', 0, 'once') as id;
select is(public.story_locked('00000000-0000-7000-8000-00000000a077'), false, 'en berättelse är inte låst av sig själv');
update public.story_run set locked = true where id = (select id from r);
select is(public.story_locked('00000000-0000-7000-8000-00000000a077'), true, 'middagen låser rollen');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a077', '[{"type": "release"}]', null, 10, 'Middagen', 'middagen');
select is(public.story_locked('00000000-0000-7000-8000-00000000a077'), false, 'release släpper låset');
select is((select status from public.story_run where id = (select id from r)), 'active', 'men berättelsen fortsätter');

-- Tillstånden.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a077',
  '[{"type": "condition", "kind": "dominated", "by": "Lady Jadviga"}, {"type": "condition", "kind": "dominated", "by": "Lady Jadviga"}]',
  null, 10, 'Middagen', 'middagen');
select is((select count(*)::int from public.character_condition
            where character_id = '00000000-0000-7000-8000-00000000a077' and ended_at is null), 1, 'dominerad en gång, inte två');
select is((select by_label from public.character_condition
            where character_id = '00000000-0000-7000-8000-00000000a077' and ended_at is null), 'Lady Jadviga', 'och av vem');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a077',
  '[{"type": "condition", "kind": "dominated", "on": false}]', null, 10, 'Middagen', 'middagen');
select is((select count(*)::int from public.character_condition
            where character_id = '00000000-0000-7000-8000-00000000a077' and ended_at is null), 0, 'tills det släpper');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a077', '[{"type": "condition", "kind": "förhäxad"}]',
           null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged', 'ett okänt tillstånd ändrar ingenting');

-- Ensemblen.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a077',
  '[{"type": "meet", "ensemble": "middagen", "member": "marianna"},
    {"type": "meet", "ensemble": "middagen", "member": "paul", "name": true},
    {"type": "fate", "ensemble": "middagen", "member": "andras", "fate": "dead"}]', null, 10, 'Middagen', 'middagen');
select is(public.ensemble_for('00000000-0000-7000-8000-00000000a077') -> 'middagen' -> 'marianna',
          '{"fate": "alive", "named": false}'::jsonb, 'Marianna är sedd men namnlös');
select is(public.ensemble_for('00000000-0000-7000-8000-00000000a077') -> 'middagen' -> 'paul' ->> 'named', 'true', 'Paul har sagt sitt namn');
select ok(not (public.ensemble_for('00000000-0000-7000-8000-00000000a077') -> 'middagen' ? 'andras'),
          'en gäst rollen inte har uppfattat syns inte, fast han är död');
select is((select fate from public.ensemble_fate where chronicle_id = (select id from k) and member = 'andras'), 'dead',
          'men ödet finns i krönikan');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a077',
  '[{"type": "meet", "ensemble": "middagen", "member": "marianna", "name": true},
    {"type": "meet", "ensemble": "middagen", "member": "paul"}]', null, 10, 'Middagen', 'middagen');
select is(public.ensemble_for('00000000-0000-7000-8000-00000000a077') -> 'middagen' -> 'marianna' ->> 'named', 'true',
          'Marianna säger sitt namn');
select is(public.ensemble_for('00000000-0000-7000-8000-00000000a077') -> 'middagen' -> 'paul' ->> 'named', 'true',
          'och ett namn glöms inte');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a077',
           '[{"type": "fate", "ensemble": "middagen", "member": "paul", "fate": "förvandlad"}]', null, 10, 'X', 'x') -> 0 ->> 'result'),
          'unchanged', 'ett okänt öde ändrar ingenting');

-- Läsvägen.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000077aa';
select ok(public.my_ensemble('00000000-0000-7000-8000-00000000a077') -> 'middagen' ? 'marianna', 'ägaren ser sina gäster');
select throws_ok($$ select count(*) from public.ensemble_seen $$, '42501', null, 'ensemblen läses inte direkt');
select throws_ok($$ select count(*) from public.character_condition $$, '42501', null, 'inte tillstånden heller');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000077bb';
select is(public.my_ensemble('00000000-0000-7000-8000-00000000a077'), '{}'::jsonb, 'en annan spelare ser ingen ensemble');
reset role;

select throws_ok($$ select public.story_locked('00000000-0000-7000-8000-00000000a077') $$, '42501', null,
                 'bara spelservern frågar efter låset')
  from (select set_config('role', 'authenticated', true)) x;

select * from finish();
rollback;
