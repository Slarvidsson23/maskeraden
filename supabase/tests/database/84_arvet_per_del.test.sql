-- Arvet per del (granskningen 13 december): en ny äldste i del III ärver kontots förseglade nycklar från del I och
-- II, men inte en annan rollpersons del III. Spelaren kan inte läsa arvet direkt.
begin;
select plan(5);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000084aa', 'a84@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000084aa', 'spelare84');

insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values
  ('00000000-0000-7000-8000-00000000a841', (select id from v), '00000000-0000-0000-0000-0000000084aa', 'vampire',
   'active', 'brujah', 7, false, 'elder'),
  ('00000000-0000-7000-8000-00000000a842', (select id from v), '00000000-0000-0000-0000-0000000084aa', 'vampire',
   'active', 'giovanni', 7, false, 'elder');

-- Den första spelar del II och del III till slut, som Sabbat.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a841',
  '[{"type": "legacy", "key": "giovanni-2:rose-valde-sjalv"}, {"type": "legacy_seal", "part": 2}]',
  null, 10, 'Branden', 'slutet');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a841',
  '[{"type": "legacy", "key": "giovanni-3:sekt-sabbat"}, {"type": "legacy", "key": "giovanni-3:del-iii-slut"},
    {"type": "legacy_seal", "part": 3}]',
  null, 10, 'Lasarus grav', 'blodet');
-- Den andra är ny i del III, som Camarilla.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a842',
  '[{"type": "legacy", "key": "giovanni-3:sekt-camarilla"}]', null, 10, 'Mellanspelet', 'sekten');

select ok(public.legacy_for('00000000-0000-7000-8000-00000000a842') ? 'giovanni-3:sekt-camarilla',
  'den nya äldsten har sin egen sekt');
select ok(not (public.legacy_for('00000000-0000-7000-8000-00000000a842') ? 'giovanni-3:sekt-sabbat'),
  'och inte den andras del III');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a842') ? 'giovanni-2:rose-valde-sjalv',
  'men ärver kontots del II');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a841') ? 'giovanni-3:sekt-sabbat',
  'den första har kvar sin egen del III');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000084aa"}', true);
select throws_ok($$ select public.legacy_for('00000000-0000-7000-8000-00000000a842') $$, '42501', null,
  'spelaren kan inte läsa arvet direkt');
reset role;

select * from finish();
rollback;
