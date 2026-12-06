-- Konflikt mellan spelare: en tur i taget, ingen ser den andras val, skada stannar kvar. Med läckagetester.
begin;
select plan(16);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000d9', 'test19', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000019aa', 'a19@example.com'),
  ('00000000-0000-0000-0000-0000000019bb', 'b19@example.com'),
  ('00000000-0000-0000-0000-0000000019cc', 'c19@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a019', '00000000-0000-7000-8000-0000000000d9', '00000000-0000-0000-0000-0000000019aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b019', '00000000-0000-7000-8000-0000000000d9', '00000000-0000-0000-0000-0000000019bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c019', '00000000-0000-7000-8000-0000000000d9', '00000000-0000-0000-0000-0000000019cc', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id, blood_cur) values
  ('00000000-0000-7000-8000-00000000a019', 10), ('00000000-0000-7000-8000-00000000b019', 10), ('00000000-0000-7000-8000-00000000c019', 10);
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0019', '00000000-0000-7000-8000-00000000a019', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0019', '00000000-0000-7000-8000-00000000b019', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0019', '00000000-0000-7000-8000-00000000c019', 'Cleo', 'en kvinna i rött', true);
insert into public.place (id, chronicle_id, slug, name, kind, is_elysium) values
  ('00000000-0000-7000-8000-0000000009f1', '00000000-0000-7000-8000-0000000000d9', 'graden', 'Gränden', 'permanent', false),
  ('00000000-0000-7000-8000-0000000009f2', '00000000-0000-7000-8000-0000000000d9', 'salongen', 'Salongen', 'elysium', true);

create temp table st as select '{"agg":0,"lethal":0,"bashing":0,"blood":10,"hurtOther":false,"startBlood":10,"startDamage":0}'::jsonb as s;
create temp table sc as select public.join_scene('00000000-0000-7000-8000-00000000a019', '00000000-0000-7000-8000-0000000009f1') as id;
select public.join_scene('00000000-0000-7000-8000-00000000b019', '00000000-0000-7000-8000-0000000009f1');
select public.join_scene('00000000-0000-7000-8000-00000000c019', '00000000-0000-7000-8000-0000000009f1');

create temp table cf as select public.start_conflict('00000000-0000-7000-8000-00000000a019', (select id from sc),
  '00000000-0000-7000-8000-0000000b0019', 'sla-ut', 7::smallint, (select s from st), (select s from st), 'kniv',
  '{"tactic":"anfall","useBlood":true}') as id;
select is((select count(*)::int from public.observation where template = 'conflict.started'), 3,
  'alla tre i gränden ser att striden börjar');
select is((select params ->> 'goal' from public.observation where template = 'conflict.started'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c019'), null, 'åskådaren ser inte målet');
select throws_ok($$ select public.start_conflict('00000000-0000-7000-8000-00000000c019', (select id from sc),
  '00000000-0000-7000-8000-0000000b0019', 'retirera', 3::smallint, (select s from st), (select s from st), 'hand',
  '{"tactic":"anfall","useBlood":true}') $$, 'P0001', 'IN_CONFLICT', 'en strid i taget');

-- Bo ser striden men inte Adas val.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000019bb';
select is((public.my_conflict('00000000-0000-7000-8000-00000000b019') ->> 'other_label'), 'en kvinna', 'Bo ser den han uppfattar');
select is((public.my_conflict('00000000-0000-7000-8000-00000000b019') ->> 'mine'), null, 'Bo har inte valt');
select is((public.my_conflict('00000000-0000-7000-8000-00000000b019') ->> 'other_ready')::boolean, true, 'Bo vet att Ada har valt');
select unalike(public.my_conflict('00000000-0000-7000-8000-00000000b019')::text, '%anfall%', 'men inte vad hon valde');
select unalike(public.my_conflict('00000000-0000-7000-8000-00000000b019')::text, '%00000000-0000-7000-8000-00000000a019%', 'inget rollperson-id');
select is(public.my_conflict('00000000-0000-7000-8000-00000000a019'), null, 'Bo ser inte Adas sida');
select throws_ok($$ select * from public.conflict $$, '42501', null, 'konflikterna går inte att läsa direkt');
select throws_ok($$ select * from public.conflict_declaration $$, '42501', null, 'valen går inte att läsa direkt');
reset role;

select is((public.declare_in_conflict('00000000-0000-7000-8000-00000000b019', (select id from cf), 1,
  '{"tactic":"forsvar","useBlood":false}') ->> 'ready')::boolean, true, 'när båda har valt är turen redo');
select public.resolve_conflict_turn((select id from cf), 1,
  '{"agg":0,"lethal":0,"bashing":0,"blood":9,"hurtOther":true,"startBlood":10,"startDamage":0}',
  '{"agg":0,"lethal":2,"bashing":0,"blood":10,"hurtOther":false,"startBlood":10,"startDamage":0}', 'kniv', 'hand',
  '["⟨a⟩ träffar ⟨b⟩."]', null, null);
select throws_ok($$ select public.resolve_conflict_turn((select id from cf), 1, (select s from st), (select s from st),
  'hand', 'hand', '[]', null, null) $$, 'P0001', 'CONFLICT_STALE', 'samma tur avgörs bara en gång');
select is((select health_lethal from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000b019')::int, 2,
  'skadan står på Bos rollblad');

-- Bo ger upp och lämnar gränden.
select public.declare_in_conflict('00000000-0000-7000-8000-00000000b019', (select id from cf), 2, '{"tactic":"forsvar","useBlood":false,"yield":true}');
select public.resolve_conflict_turn((select id from cf), 2,
  '{"agg":0,"lethal":0,"bashing":0,"blood":9,"hurtOther":true,"startBlood":10,"startDamage":0}',
  '{"agg":0,"lethal":2,"bashing":0,"blood":10,"hurtOther":false,"startBlood":10,"startDamage":0}', 'kniv', 'hand',
  '["⟨b⟩ ger upp."]', 'a', 'gav-upp');
select is((select count(*)::int from public.active_participants((select id from sc))
            where character_id = '00000000-0000-7000-8000-00000000b019'), 0, 'den som förlorar lämnar platsen');

-- I Elysium är våld förbjudet, och det prövas först.
create temp table ely as select public.join_scene('00000000-0000-7000-8000-00000000c019', '00000000-0000-7000-8000-0000000009f2') as id;
select throws_ok(format($$ select public.start_conflict('00000000-0000-7000-8000-00000000c019', %L,
  '00000000-0000-7000-8000-0000000a0019', 'retirera', 3::smallint, (select s from st), (select s from st), 'hand', '{"tactic":"anfall","useBlood":true}') $$,
  (select id from ely)), 'P0001', 'ELYSIUM', 'ingen strid i Elysium');

select * from finish();
rollback;
