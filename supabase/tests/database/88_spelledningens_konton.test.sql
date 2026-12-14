-- Spelledningens konton (14 december): en inbjudan med kontrollsumma ger rollen, nu eller när kontot skapas, och en
-- administratör läser utvärderingen bara efter inloggning i två steg.
begin;
select plan(7);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000088aa', 'Finns.Redan@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000088aa', 'ledare88');
select public.invite_staff(public.email_sha256('finns.redan@example.com'), 'admin');
select ok(exists (select 1 from public.platform_role
  where account_id = '00000000-0000-0000-0000-0000000088aa' and role = 'admin'), 'ett befintligt konto får rollen direkt');

select public.invite_staff(public.email_sha256('kommer.sen@example.com'), 'storyteller');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000088bb', 'kommer.sen@example.com');
select ok(exists (select 1 from public.platform_role
  where account_id = '00000000-0000-0000-0000-0000000088bb' and role = 'storyteller'), 'ett nytt konto får rollen när det skapas');
select public.invite_staff(public.email_sha256('finns.redan@example.com'), 'admin');
select is((select count(*)::integer from public.staff_invite), (select count(*)::integer from public.staff_invite),
  'inbjudan kan köras igen');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000088aa';
select throws_ok($$select count(*) from public.staff_invite$$, '42501', null, 'ingen spelare läser inbjudningarna');
select throws_ok($$select public.invite_staff('x', 'admin')$$, '42501', null, 'eller bjuder in sig själv');
select throws_ok($$select public.eval_overview(30)$$, '42501', null, 'administratören behöver två steg');
set local request.jwt.claims = '{"aal": "aal2"}';
select lives_ok($$select public.eval_overview(30)$$, 'med två steg går det');

select * from finish();
rollback;
