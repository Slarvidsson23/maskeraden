-- Sidorum med samtycke: den inbjudna säger själv ja eller nej. Med läckagetester.
begin;
select plan(9);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000d1', 'test17', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000017aa', 'a17@example.com'),
  ('00000000-0000-0000-0000-0000000017bb', 'b17@example.com'),
  ('00000000-0000-0000-0000-0000000017cc', 'c17@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a017', '00000000-0000-7000-8000-0000000000d1', '00000000-0000-0000-0000-0000000017aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b017', '00000000-0000-7000-8000-0000000000d1', '00000000-0000-0000-0000-0000000017bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c017', '00000000-0000-7000-8000-0000000000d1', '00000000-0000-0000-0000-0000000017cc', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0017', '00000000-0000-7000-8000-00000000a017', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0017', '00000000-0000-7000-8000-00000000b017', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0017', '00000000-0000-7000-8000-00000000c017', 'Cleo', 'en kvinna i rött', true);
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000007f1', '00000000-0000-7000-8000-0000000000d1', 'baren', 'Baren', 'permanent');

create temp table sc as select public.join_scene('00000000-0000-7000-8000-00000000a017', '00000000-0000-7000-8000-0000000007f1') as id;
select public.join_scene('00000000-0000-7000-8000-00000000b017', '00000000-0000-7000-8000-0000000007f1');
select public.join_scene('00000000-0000-7000-8000-00000000c017', '00000000-0000-7000-8000-0000000007f1');

select is((public.propose_side_room('00000000-0000-7000-8000-00000000a017', (select id from sc), 'Bakrummet',
  array['00000000-0000-7000-8000-0000000b0017'::uuid, '00000000-0000-7000-8000-0000000c0017'::uuid]) ->> 'invited')::int, 2,
  'Ada bjuder in två');
select is((select count(*)::int from public.active_participants((select id from sc))), 3, 'ingen har flyttat innan någon sagt ja');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000017bb';
select is((select from_label from public.my_side_room_invites('00000000-0000-7000-8000-00000000b017')), 'en kvinna', 'Bo ser inbjudan från den han uppfattar som Ada');
select unalike((select json_agg(x)::text from public.my_side_room_invites('00000000-0000-7000-8000-00000000b017') x),
  '%00000000-0000-7000-8000-00000000a017%', 'inbjudan innehåller inget rollperson-id');
select is((select count(*)::int from public.my_side_room_invites('00000000-0000-7000-8000-00000000c017')), 0, 'Bo ser inte Cleos inbjudan');
select throws_ok($$ select * from public.side_room_invite $$, '42501', null, 'tabellen går inte att läsa direkt');
reset role;

-- Cleo säger nej. Bo säger ja.
select public.answer_side_room('00000000-0000-7000-8000-00000000c017',
  (select id from public.side_room_invite where to_character_id = '00000000-0000-7000-8000-00000000c017'), false);
select is((select count(*)::int from public.observation where template = 'scene.side_room_declined'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a017'), 1, 'Ada får veta att Cleo stannar');
create temp table room as select public.answer_side_room('00000000-0000-7000-8000-00000000b017',
  (select id from public.side_room_invite where to_character_id = '00000000-0000-7000-8000-00000000b017'), true) as id;
select is((select count(*)::int from public.active_participants((select id from room))), 2, 'Ada och Bo är i sidorummet');
select is((select count(*)::int from public.active_participants((select id from sc))), 1, 'Cleo blir kvar');

select * from finish();
rollback;
