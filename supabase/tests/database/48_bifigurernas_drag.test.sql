-- Bifigurernas drag: ett drag händer en gång, kan skriva i telefonen, och bara spelservern gör det.
begin;
select plan(5);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000048aa', 'a48@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a048', id, '00000000-0000-0000-0000-0000000048aa', 'vampire', 'active', 'brujah', 13,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a048', 'Sanna Brink', 'en kvinna i arbetsjacka', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a048', 5, 5, 5);

select lives_ok($$ select public.npc_move('00000000-0000-7000-8000-00000000a048', 'drag.nadja.lappen', 'nadja',
  'Nadja har lämnat en lapp.', 'Fredag. Kom efter tre.', '[]', 12) $$, 'Nadja gör sitt drag');
select is((select count(*)::int from public.phone_message where character_id = '00000000-0000-7000-8000-00000000a048'
            and not from_me), 1, 'och skriver till rollen');
select throws_ok($$ select public.npc_move('00000000-0000-7000-8000-00000000a048', 'drag.nadja.lappen', 'nadja',
  'Igen.', null, '[]', 12) $$, 'P0001', 'ALREADY_SEEN', 'samma drag händer inte två gånger');
select lives_ok($$ select public.npc_move('00000000-0000-7000-8000-00000000a048', 'drag.inez.paket', 'inez-sand',
  'Ett kylpaket.', null, '[{"type": "blood", "amount": 2}]', 12) $$, 'ett drag kan ge blod');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000048aa';
select throws_ok($$ select public.npc_move('00000000-0000-7000-8000-00000000a048', 'drag.lea.fragar', 'lea-nordin',
  'x', null, '[]', 12) $$, '42501', null, 'bara spelservern låter bifigurerna röra sig');
reset role;

select * from finish();
rollback;
