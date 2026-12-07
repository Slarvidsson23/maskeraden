-- Slutets arkiv: spelaren ser sina egna utfall, aldrig någon annans, och bara spelservern skriver.
begin;
select plan(5);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000051aa', 'a51@example.com'),
  ('00000000-0000-0000-0000-0000000051bb', 'b51@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a051', id, '00000000-0000-0000-0000-0000000051aa', 'vampire', 'active', 'toreador', 13,
       'recognized', false, 'fledgling' from w;

select is(public.archive_endings('00000000-0000-7000-8000-00000000a051', array['kaj4.skyddad', 'hovet.ordet']), 2,
          'två utfall arkiveras');
select is(public.archive_endings('00000000-0000-7000-8000-00000000a051', array['kaj4.skyddad']), 0,
          'samma utfall arkiveras en gång');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000051aa';
select is((select count(*)::int from public.ending_archive), 2, 'spelaren ser sina egna utfall');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000051bb';
select is((select count(*)::int from public.ending_archive), 0, 'en annan spelare ser inga');
select throws_ok($$ select public.archive_endings('00000000-0000-7000-8000-00000000a051', array['du.kand']) $$,
                 '42501', null, 'bara spelservern arkiverar');
reset role;

select * from finish();
rollback;
