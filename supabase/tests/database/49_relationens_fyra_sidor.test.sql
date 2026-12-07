-- Relationens fyra sidor: respekt och lojalitet ändras via relate, hålls inom −3..3, och ingen spelare läser dem direkt.
begin;
select plan(6);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000049aa', 'a49@example.com'),
  ('00000000-0000-0000-0000-0000000049bb', 'b49@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select x.cid, w.id, x.aid, 'vampire', 'active', 'ventrue', 13, 'recognized', false, 'fledgling'
from w, (values ('00000000-0000-7000-8000-00000000a049'::uuid, '00000000-0000-0000-0000-0000000049aa'::uuid),
                ('00000000-0000-7000-8000-00000000b049'::uuid, '00000000-0000-0000-0000-0000000049bb'::uuid)) x(cid, aid);

select lives_ok($$ select public.relate('00000000-0000-7000-8000-00000000a049', 'nadja', 1, '', 'hjälpte henne',
  p_respect => 2, p_loyalty => 1) $$, 'relate tar respekt och lojalitet');
select lives_ok($$ select public.relate('00000000-0000-7000-8000-00000000a049', 'nadja', 0, '', 'igen', 2, 2) $$,
  'och kan anropas med alla sju argumenten');
select results_eq($$ select respect::int, loyalty::int from public.npc_memory m join public.npc n on n.id = m.npc_id
  where m.character_id = '00000000-0000-7000-8000-00000000a049' and n.slug = 'nadja' $$,
  $$ values (3, 3) $$, 'respekt och lojalitet stannar vid tre');
select lives_ok($$ select public.relate('00000000-0000-7000-8000-00000000a049', 'lea-nordin', 1, '', 'gamla anrop') $$,
  'de äldre anropen med fem argument fungerar fortfarande');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000049bb';
select throws_ok($$ select respect, loyalty from public.npc_memory $$, '42501', null,
  'ingen spelare läser relationerna direkt; de går via spelservern');
select throws_ok($$ select public.relate('00000000-0000-7000-8000-00000000b049', 'nadja', 1, '', 'x', 2, 2) $$,
  '42501', null, 'bara spelservern ändrar relationer');
reset role;

select * from finish();
rollback;
