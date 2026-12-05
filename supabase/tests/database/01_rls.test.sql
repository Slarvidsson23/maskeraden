-- Synlighet: en spelare får aldrig läsa en annan spelares rollpersoner, personas eller observationer.
begin;
select plan(23);

-- Alla tabeller i public har RLS påslaget.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'alla tabeller i public har RLS'
);

-- Två spelare, var sin rollperson och persona.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

select is((select count(*)::int from public.account where id in (
  '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')), 2,
  'konton skapas av triggern');

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c1', 'test', 'Test');

insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation) values
  ('00000000-0000-7000-8000-0000000000a1', '00000000-0000-7000-8000-0000000000c1',
   '00000000-0000-0000-0000-00000000000a', 'vampire', 'active', 'toreador', 12),
  ('00000000-0000-7000-8000-0000000000b1', '00000000-0000-7000-8000-0000000000c1',
   '00000000-0000-0000-0000-00000000000b', 'vampire', 'active', 'ventrue', 9);
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-0000000000a1'), ('00000000-0000-7000-8000-0000000000b1');
insert into public.persona (id, character_id, display_name, is_primary) values
  ('00000000-0000-7000-8000-0000000000a2', '00000000-0000-7000-8000-0000000000a1', 'Mira Lind', true),
  ('00000000-0000-7000-8000-0000000000b2', '00000000-0000-7000-8000-0000000000b1', 'Henrik Saar', true);

-- A har sett B men vet inte vad han heter.
insert into public.recognition (observer_character_id, persona_id, level, name_known) values
  ('00000000-0000-7000-8000-0000000000a1', '00000000-0000-7000-8000-0000000000b2', 1, false);

-- En händelse som bara B observerar.
insert into public.domain_event (id, chronicle_id, type, aggregate_type, aggregate_id)
  overriding system value
  values (900001, '00000000-0000-7000-8000-0000000000c1', 'post.created', 'scene', public.uuid_v7());
insert into public.observation (event_id, recipient_character_id, template, params)
  values (900001, '00000000-0000-7000-8000-0000000000b1', 'post.say', '{"body": "Hemligt"}');

select is((select count(*)::int from realtime.messages where topic = 'char:00000000-0000-7000-8000-0000000000b1'), 1,
  'en observation skickas till mottagarens kanal');

-- Som spelare A.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select is((select count(*)::int from public.character), 1, 'A ser bara sin egen rollperson');
select is((select id from public.character), '00000000-0000-7000-8000-0000000000a1'::uuid, 'och det är rätt rollperson');
select is((select count(*)::int from public.character_sheet), 1, 'A ser bara sitt eget rollblad');
select is((select count(*)::int from public.persona), 1, 'A ser bara sina egna personas');
select is((select count(*)::int from public.observation), 0, 'A ser inte B:s observationer');
select throws_ok('select * from public.domain_event', '42501', null, 'A kan inte läsa händelseloggen');
select is((select count(*)::int from public.account), 1, 'A ser bara sitt eget konto');
select throws_ok(
  'select * from game_private.action_outcome',
  '42501', null, 'A kan inte läsa game_private'
);

-- Kontaktboken visar personan men inte namnet när namnet är okänt.
select is((select count(*)::int from public.my_contacts('00000000-0000-7000-8000-0000000000a1')), 1,
  'kontaktboken har en persona');
select is((select display_name from public.my_contacts('00000000-0000-7000-8000-0000000000a1')), null,
  'okänt namn visas inte');
select is((select count(*)::int from public.my_contacts('00000000-0000-7000-8000-0000000000b1')), 0,
  'A kan inte läsa B:s kontaktbok');

-- Kontaktbokens retur saknar rollperson-id.
select unalike(
  pg_get_function_result('public.my_contacts(uuid)'::regprocedure),
  '%character%',
  'my_contacts lämnar aldrig ut rollperson-id'
);

-- Skrivning från klienten nekas.
select throws_ok(
  $$insert into public.observation (event_id, recipient_character_id, template)
    values (900001, '00000000-0000-7000-8000-0000000000a1', 'x')$$,
  '42501', null, 'A kan inte skriva observationer'
);
select throws_ok(
  $$update public.character_sheet set blood_cur = 99$$,
  '42501', null, 'A kan inte ändra sitt rollblad direkt'
);
select lives_ok(
  $$update public.account set locale = 'en'$$,
  'A får byta språk'
);
select throws_ok(
  $$update public.account set player_tier = 'mastare'$$,
  '42501', null, 'A kan inte ändra sin spelarnivå'
);

-- Realtid: A får lyssna på sin egen kanal men inte på B:s.
select ok(public.can_listen('char:00000000-0000-7000-8000-0000000000a1'), 'A får lyssna på sin kanal');
select ok(not public.can_listen('char:00000000-0000-7000-8000-0000000000b1'), 'A får inte lyssna på B:s kanal');
select ok(not public.can_listen('char:inte-ett-id'), 'ogiltig kanal nekas');
select ok(public.can_listen('account:00000000-0000-0000-0000-00000000000a'), 'A får lyssna på sitt konto');

select * from finish();
rollback;
