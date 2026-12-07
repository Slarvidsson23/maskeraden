-- Salongskalendern: värd, inbjudningar, svar och avgörandet när natten är slut. Med läckagetester: tabellerna läses
-- aldrig direkt, gästlistan syns bara för värden och för gäster som har tackat ja, och alltid med egna namn.
begin;
select plan(16);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e8', 'test28', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000008c1', '00000000-0000-7000-8000-0000000000e8', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000008b1', '00000000-0000-7000-8000-0000000000e8', 'salongen28', 'Salongen', 'elysium');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000028aa', 'a28@example.com'),
  ('00000000-0000-0000-0000-0000000028bb', 'b28@example.com'),
  ('00000000-0000-0000-0000-0000000028cc', 'c28@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a028', '00000000-0000-7000-8000-0000000000e8', '00000000-0000-0000-0000-0000000028aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b028', '00000000-0000-7000-8000-0000000000e8', '00000000-0000-0000-0000-0000000028bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c028', '00000000-0000-7000-8000-0000000000e8', '00000000-0000-0000-0000-0000000028cc', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0028', '00000000-0000-7000-8000-00000000a028', 'Ada', 'en kvinna i grönt', true),
  ('00000000-0000-7000-8000-0000000b0028', '00000000-0000-7000-8000-00000000b028', 'Bo', 'en man med ärr', true),
  ('00000000-0000-7000-8000-0000000c0028', '00000000-0000-7000-8000-00000000c028', 'Cia', 'en kvinna i grått', true);
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a028'), ('00000000-0000-7000-8000-00000000b028'), ('00000000-0000-7000-8000-00000000c028');
update public.purse set capital = 1000 where character_id = '00000000-0000-7000-8000-00000000a028';
-- Ada känner igen Bo och Cia. Bo och Cia känner inte varandra.
insert into public.recognition (observer_character_id, persona_id, level) values
  ('00000000-0000-7000-8000-00000000a028', '00000000-0000-7000-8000-0000000b0028', 1),
  ('00000000-0000-7000-8000-00000000a028', '00000000-0000-7000-8000-0000000c0028', 1);

select throws_ok($$ select public.salon_host('00000000-0000-7000-8000-00000000a028', 'salongen28',
  (now() at time zone 'Europe/Stockholm')::date, 'kultur', 'En kväll med Schubert') $$,
  'P0001', 'INVALID', 'inte i natt: gästerna behöver tid');
select ok(public.salon_host('00000000-0000-7000-8000-00000000a028', 'salongen28',
  (now() at time zone 'Europe/Stockholm')::date + 2, 'kultur', 'En kväll med Schubert') is not null, 'Ada bjuder till salong');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a028'), 900,
  'det kostar 1 K');
select throws_ok($$ select public.salon_host('00000000-0000-7000-8000-00000000a028', 'salongen28',
  (now() at time zone 'Europe/Stockholm')::date + 3, 'kultur', 'En till') $$,
  'P0001', 'ALREADY_HOSTING', 'en salong åt gången');

select public.salon_invite('00000000-0000-7000-8000-00000000a028', (select id from public.salon where title = 'En kväll med Schubert'),
  '00000000-0000-7000-8000-0000000b0028', 'Kära Bo, du är välkommen till en kväll med Schubert.');
select public.salon_invite('00000000-0000-7000-8000-00000000a028', (select id from public.salon where title = 'En kväll med Schubert'),
  '00000000-0000-7000-8000-0000000c0028', 'Kära Cia, du är välkommen till en kväll med Schubert.');
select throws_ok($$ select public.salon_invite('00000000-0000-7000-8000-00000000b028',
  (select id from public.salon where title = 'En kväll med Schubert'), '00000000-0000-7000-8000-0000000c0028',
  'Jag bjuder in dig till någon annans salong.') $$, 'P0001', 'NOT_FOUND', 'bara värden bjuder in');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000b028'
            and template = 'salon.invited'), 1, 'Bo får inbjudan');

-- Läckage.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000028bb';
select throws_ok($$ select * from public.salon_invitation $$, '42501', null, 'inbjudningarna läses aldrig direkt');
select is(public.my_salons('00000000-0000-7000-8000-00000000b028') -> 'invitations' -> 0 ->> 'text',
  'Kära Bo, du är välkommen till en kväll med Schubert.', 'Bo läser värdens egna ord');
select is(public.my_salons('00000000-0000-7000-8000-00000000b028') -> 'invitations' -> 0 -> 'coming', 'null'::jsonb,
  'innan han tackar ja ser han inte vilka som kommer');
select is(public.my_salons('00000000-0000-7000-8000-00000000b028') -> 'hosting', 'null'::jsonb, 'och inte gästlistan');
select is(public.my_salons('00000000-0000-7000-8000-00000000a028'), null, 'Bo läser inte Adas salonger');
reset role;

select public.salon_answer('00000000-0000-7000-8000-00000000c028', (select id from public.salon), 'accepted');
select public.salon_answer('00000000-0000-7000-8000-00000000b028', (select id from public.salon), 'accepted');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000028bb';
select is(public.my_salons('00000000-0000-7000-8000-00000000b028') -> 'invitations' -> 0 -> 'coming' ->> 0,
  'en kvinna i grått', 'när Bo har tackat ja ser han vem mer som kommer, som han känner henne');
reset role;

-- Natten är slut: två kom, salongen blev av.
select is(public.resolve_salons('00000000-0000-7000-8000-0000000000e8', (now() at time zone 'Europe/Stockholm')::date + 2),
  1, 'salongen avgörs');
select is((select status from public.salon), 'held', 'den blev av');
select is((select label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a028'),
  'Värd', 'Ada får anseende som värd');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a028'
            and template = 'salon.held'), 1, 'och vet hur det gick');

select * from finish();
rollback;
