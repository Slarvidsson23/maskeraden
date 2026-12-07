-- Telefonen: bara rollens egna samtal går att läsa, och bara spelservern skriver.
begin;
select plan(8);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e9', 'test40', 'Test');
insert into public.npc (id, chronicle_id, slug, name, short_desc, kind)
values ('00000000-0000-7000-8000-0000000a0040', '00000000-0000-7000-8000-0000000000e9', 'nadja', 'Nadja Ryd', 'hon i baren', 'vampire');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000040aa', 'a40@example.com'),
  ('00000000-0000-0000-0000-0000000040bb', 'b40@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a040', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-0000-0000-0000000040aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b040', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-0000-0000-0000000040bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');

select ok(public.phone_exchange('00000000-0000-7000-8000-00000000a040', 'nadja', 'Är du vaken?', 'Alltid.') is not null,
          'Ada skriver till Nadja');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000040aa';
select is((select count(*)::int from public.phone_message), 2, 'Ada ser sitt samtal');
select is((public.phone_threads('00000000-0000-7000-8000-00000000a040') -> 0 ->> 'unread')::int, 1, 'med ett oläst svar');
select is(jsonb_array_length(public.phone_thread('00000000-0000-7000-8000-00000000a040', 'nadja')), 2, 'och kan läsa det');
select throws_ok($$ select public.phone_exchange('00000000-0000-7000-8000-00000000a040', 'nadja', 'x', null) $$,
  '42501', null, 'bara spelservern skriver');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000040bb';
select is((select count(*)::int from public.phone_message), 0, 'en annan spelare ser inget');
select is(public.phone_threads('00000000-0000-7000-8000-00000000a040'), '[]'::jsonb, 'inte heller Adas samtalslista');
select is(public.phone_thread('00000000-0000-7000-8000-00000000a040', 'nadja'), '[]'::jsonb, 'eller samtalet');
reset role;

select * from finish();
rollback;
