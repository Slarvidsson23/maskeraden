-- Egen stad per spelare: en ny stad byggs ur mallen, med egna id:n, och spelaren ser bara sina egna städer.
begin;
select plan(11);

select ok(exists (select 1 from public.world_template), 'mallen är sparad');

create temp table w on commit drop as select public.build_world() as id;
select isnt((select id from w), '01938000-0000-7000-8000-000000000001'::uuid, 'en ny krönika');
select is((select mode from public.chronicle where id = (select id from w)), 'solo', 'i enspelarläget');
select is((select count(*)::int from public.place where chronicle_id = (select id from w)),
          (select count(*)::int from public.place where chronicle_id = '01938000-0000-7000-8000-000000000001'),
          'med samma platser');
select is((select count(*)::int from public.npc where chronicle_id = (select id from w)),
          (select count(*)::int from public.npc where chronicle_id = '01938000-0000-7000-8000-000000000001'),
          'och samma bifigurer');
select is((select count(*)::int from public.business where chronicle_id = (select id from w) and owner_character_id is not null), 0,
          'ingen rörelse ägs');
select ok((select persona_id from public.npc where chronicle_id = (select id from w) and slug = 'agnes-wrede')
          <> '01938000-0000-7000-8000-000000000311', 'fursten är en egen persona i den nya staden');

-- En spelare i den nya staden ser bara den.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000038aa', 'a38@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a038', id, '00000000-0000-0000-0000-0000000038aa', 'vampire', 'active', 'brujah', 12,
       'recognized', false, 'fledgling' from w;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000038aa';
select is((select count(*)::int from public.chronicle), 1, 'spelaren ser bara sin egen krönika');
select ok(not exists (select 1 from public.place where chronicle_id = '01938000-0000-7000-8000-000000000001'),
          'inte den delade stadens platser');
select ok(not exists (select 1 from public.chapter where chronicle_id = '01938000-0000-7000-8000-000000000001'),
          'och inte dess kapitel');
reset role;

select throws_ok($$ select public.build_world() $$, '42501', null, 'bara spelservern bygger städer')
  from (select set_config('role', 'authenticated', true)) x;

select * from finish();
rollback;
