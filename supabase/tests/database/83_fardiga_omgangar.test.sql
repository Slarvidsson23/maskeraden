-- Startsidan (granskningen 13 december): en omgång som har spelat del IV, krönikans sista del, till slut är färdig
-- och räknas inte mot gränsen på tre pågående omgångar. Den som har spelat del III till slut kan gå vidare. Spelarna själva kan inte fråga om andras omgångar.
begin;
select plan(4);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000083aa', 'a83@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000083aa', 'spelare83');

insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values
  ('00000000-0000-7000-8000-00000000a831', (select id from v), '00000000-0000-0000-0000-0000000083aa', 'vampire',
   'active', 'toreador', 7, false, 'elder'),
  ('00000000-0000-7000-8000-00000000a832', (select id from v), '00000000-0000-0000-0000-0000000083aa', 'vampire',
   'active', 'brujah', 7, false, 'elder');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a831',
  '[{"type": "legacy", "key": "giovanni-4:del-iv-slut"}, {"type": "legacy_seal", "part": 4}]',
  null, 10, 'Till var och en som segrar', 'slutet');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a832',
  '[{"type": "legacy", "key": "giovanni-3:del-iii-slut"}, {"type": "legacy_seal", "part": 3}]',
  null, 10, 'Lasarus grav', 'blodet');

select is(public.round_open('00000000-0000-7000-8000-00000000a831'), false, 'del IV spelad till slut: färdig');
select is(public.round_open('00000000-0000-7000-8000-00000000a832'), true, 'del III spelad till slut: kan gå vidare');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000083aa"}', true);
select throws_ok($$ select public.round_open('00000000-0000-7000-8000-00000000a832') $$, '42501', null,
  'spelaren kan inte fråga om omgångar direkt');
reset role;

select is(
  (select count(*)::int from public.character c
    where c.account_id = '00000000-0000-0000-0000-0000000083aa' and c.status = 'active'
      and public.round_open(c.id)),
  1, 'av två aktiva omgångar räknas en');

select * from finish();
rollback;
