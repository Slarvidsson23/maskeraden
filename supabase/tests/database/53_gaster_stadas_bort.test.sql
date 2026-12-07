-- Gästkonton städas bort efter två dygn. Nya gäster och vanliga konton rörs inte, och bara spelservern städar.
begin;
select plan(5);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000053aa', 'gammal@gast.maskeraden.invalid'),
  ('00000000-0000-0000-0000-0000000053bb', 'ny@gast.maskeraden.invalid'),
  ('00000000-0000-0000-0000-0000000053cc', 'vanlig@example.com');
update public.account set is_guest = true, created_at = now() - interval '3 days'
 where id = '00000000-0000-0000-0000-0000000053aa';
update public.account set is_guest = true where id = '00000000-0000-0000-0000-0000000053bb';
update public.account set created_at = now() - interval '30 days' where id = '00000000-0000-0000-0000-0000000053cc';
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a053', id, '00000000-0000-0000-0000-0000000053aa', 'vampire', 'active', 'toreador', 13,
       'recognized', false, 'fledgling' from w;

select results_eq($$ select * from public.stale_guests(10) $$,
                  $$ values ('00000000-0000-0000-0000-0000000053aa'::uuid) $$, 'bara den gamla gästen städas');
select is((select status from public.character where id = '00000000-0000-7000-8000-00000000a053'), 'retired',
          'gästens rollperson avslutas');
select is((select count(*)::int from public.stale_guests(0)), 0, 'gränsen gäller');
select ok(exists (select 1 from public.account where id = '00000000-0000-0000-0000-0000000053cc'), 'ett vanligt konto rörs inte');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000053bb';
select throws_ok($$ select * from public.stale_guests(10) $$, '42501', null, 'bara spelservern städar');
reset role;

select * from finish();
rollback;
