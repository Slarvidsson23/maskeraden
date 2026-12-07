-- Hovets bräde visar bara den egna stadens ämbeten, ett kort per ämbete. Läckagetest: ingen läser en annan stads bräde
-- eller ett bräde genom någon annans rollperson.
begin;
select plan(4);

insert into public.chronicle (id, slug, name) values
  ('00000000-0000-7000-8000-0000000560c1', 'test56a', 'A'),
  ('00000000-0000-7000-8000-0000000560c2', 'test56b', 'B');
insert into public.office (chronicle_id, kind, name, piece, sort) values
  ('00000000-0000-7000-8000-0000000560c1', 'prince', 'Furste', '♔', 1),
  ('00000000-0000-7000-8000-0000000560c1', 'sheriff', 'Sheriff', '♞', 2),
  ('00000000-0000-7000-8000-0000000560c2', 'prince', 'Furste', '♔', 1),
  ('00000000-0000-7000-8000-0000000560c2', 'sheriff', 'Sheriff', '♞', 2);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000056aa', 'a56@example.com'),
  ('00000000-0000-0000-0000-0000000056bb', 'b56@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_generation) values
  ('00000000-0000-7000-8000-00000000a056', '00000000-0000-7000-8000-0000000560c1', '00000000-0000-0000-0000-0000000056aa', 'vampire', 'active', 12),
  ('00000000-0000-7000-8000-00000000b056', '00000000-0000-7000-8000-0000000560c2', '00000000-0000-0000-0000-0000000056bb', 'vampire', 'active', 12);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000056aa';
select is((select count(*)::int from public.court_board('00000000-0000-7000-8000-00000000a056')), 2,
          'Ada ser två ämbeten, inte fyra');
select is((select count(*)::int from public.court_board('00000000-0000-7000-8000-00000000a056') where kind = 'prince'), 1,
          'ett kort för fursten');
select is((select count(*)::int from public.court_board('00000000-0000-7000-8000-00000000b056')), 0,
          'Ada läser inte Bos stad genom hans rollperson');
select throws_ok($$ select * from public.court_board() $$, '42883', null, 'brädet utan rollperson finns inte längre');
reset role;

select * from finish();
rollback;
