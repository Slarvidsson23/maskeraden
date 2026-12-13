-- Svarstiderna (granskningen 13 december): story_load läser rollens läge i ett anrop åt spelservern. Spelaren och
-- anonyma kan inte anropa den; servern får samma delar som de sjutton anropen gav förut.
begin;
select plan(5);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000086aa', 'a86@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000086aa', 'spelare86');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a861', (select id from v), '00000000-0000-0000-0000-0000000086aa',
        'vampire', 'active', 'brujah', 7, false, 'elder');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a861',
  '[{"type": "flag", "key": "prov.flagga", "value": true}, {"type": "legacy", "key": "giovanni-3:prov"}]',
  null, 10, 'Prov', 'prov');

select is(public.story_load('00000000-0000-7000-8000-00000000a861') -> 'character' ->> 'true_clan', 'brujah',
  'servern får rollen');
select ok((public.story_load('00000000-0000-7000-8000-00000000a861') -> 'flags') ? 'prov.flagga',
  'flaggorna kommer med');
select ok((public.story_load('00000000-0000-7000-8000-00000000a861') -> 'legacy') ? 'giovanni-3:prov',
  'arvet kommer med');
select ok(not has_function_privilege('authenticated', 'public.story_load(uuid)', 'execute'),
  'en spelare kan inte läsa en roll genom story_load');
select ok(not has_function_privilege('anon', 'public.story_load(uuid)', 'execute'),
  'en anonym kan inte heller');

select * from finish();
rollback;
