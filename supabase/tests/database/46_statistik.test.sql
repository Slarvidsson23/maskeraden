-- Statistiken: bara spelledningen läser den, och bara spelservern skriver vyerna.
begin;
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000046aa', 'a46@example.com'),
  ('00000000-0000-0000-0000-0000000046bb', 'b46@example.com');
insert into public.platform_role (account_id, role) values ('00000000-0000-0000-0000-0000000046bb', 'storyteller');
select public.log_view('telefonen', true);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000046aa';
select throws_ok($$ select public.usage_summary(7) $$, '42501', null, 'en spelare läser ingen statistik');
select throws_ok($$ select * from public.usage_view $$, '42501', null, 'och inte vyerna direkt');
select throws_ok($$ select public.log_view('karta', true) $$, '42501', null, 'och skriver dem inte själv');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000046bb';
select ok((public.usage_summary(7) -> 'views' ->> 'telefonen')::int >= 1, 'spelledningen ser summorna');
reset role;

select * from finish();
rollback;
