-- Hovet och perception: presentation, gästpass, hovets bräde, Obfuscate, Auspex och läckage.
begin;
select plan(29);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c5', 'test5', 'Test');
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000000f5', '00000000-0000-7000-8000-0000000000c5', 'gr', 'Gränden', 'permanent');
insert into public.office (id, chronicle_id, kind, name, piece)
values ('00000000-0000-7000-8000-0000000000e5', '00000000-0000-7000-8000-0000000000c5', 'prince', 'Furste', '♔');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a5', 'a5@example.com'),
  ('00000000-0000-0000-0000-0000000000b5', 'b5@example.com'),
  ('00000000-0000-0000-0000-0000000000d5', 'd5@example.com');

-- A: vanlig. B: Nosferatu med Obfuscate 2. D: Auspex 3. N: furste (bifigur).
insert into public.character (id, chronicle_id, account_id, is_npc, kind, status, true_generation) values
  ('00000000-0000-7000-8000-00000000a005', '00000000-0000-7000-8000-0000000000c5', '00000000-0000-0000-0000-0000000000a5', false, 'vampire', 'active', 13),
  ('00000000-0000-7000-8000-00000000b005', '00000000-0000-7000-8000-0000000000c5', '00000000-0000-0000-0000-0000000000b5', false, 'vampire', 'active', 13),
  ('00000000-0000-7000-8000-00000000d005', '00000000-0000-7000-8000-0000000000c5', '00000000-0000-0000-0000-0000000000d5', false, 'vampire', 'active', 13),
  ('00000000-0000-7000-8000-00000000e005', '00000000-0000-7000-8000-0000000000c5', null, true, 'vampire', 'active', 8);
insert into public.character_sheet (character_id, disciplines) values
  ('00000000-0000-7000-8000-00000000a005', '{}'),
  ('00000000-0000-7000-8000-00000000b005', '{"obfuscate": 2}'),
  ('00000000-0000-7000-8000-00000000d005', '{"auspex": 3}'),
  ('00000000-0000-7000-8000-00000000e005', '{"dominate": 5}');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0005', '00000000-0000-7000-8000-00000000a005', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0005', '00000000-0000-7000-8000-00000000b005', 'Bo', 'en skugga', true),
  ('00000000-0000-7000-8000-0000000d0005', '00000000-0000-7000-8000-00000000d005', 'Dan', 'en man', true),
  ('00000000-0000-7000-8000-0000000e0005', '00000000-0000-7000-8000-00000000e005', 'Agnes', 'en furstinna', true);
insert into public.mandate (office_id, holder_character_id, holder_persona_id)
values ('00000000-0000-7000-8000-0000000000e5', '00000000-0000-7000-8000-00000000e005', '00000000-0000-7000-8000-0000000e0005');

-- Bifigurer behöver inget konto men ingen spelare kan läsa dem.
select throws_ok($$insert into public.character (chronicle_id, kind, status) values ('00000000-0000-7000-8000-0000000000c5', 'vampire', 'draft')$$,
  '23514', null, 'en rollperson utan konto måste vara en bifigur');

-- ---------- Hovet ----------
select lives_ok($$select public.request_presentation('00000000-0000-7000-8000-00000000a005', '{"text": "Jag kommer från Göteborg."}')$$,
  'A begär presentation');
select is((select court_standing from public.character where id = '00000000-0000-7000-8000-00000000a005'), 'guest', 'A får gästpass');
select throws_ok($$select public.request_presentation('00000000-0000-7000-8000-00000000a005', '{}')$$,
  '23505', null, 'bara ett öppet ärende i taget');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a5';
select is((select count(*)::int from public.court_board('00000000-0000-7000-8000-00000000a005') where kind = 'prince' and holder_name = 'Agnes'), 1,
  'hovets bräde visar fursten');
select unalike((select json_agg(b)::text from public.court_board('00000000-0000-7000-8000-00000000a005') b), '%00000000-0000-7000-8000-00000000e005%', 'hovets bräde innehåller inga rollperson-id');
select is(public.my_court('00000000-0000-7000-8000-00000000a005') ->> 'standing', 'guest', 'A ser sin ställning');
select is(public.my_court('00000000-0000-7000-8000-00000000b005'), null, 'A ser inte B:s ställning');
select is((select count(*)::int from public.court_inbox('00000000-0000-7000-8000-00000000a005')), 0,
  'A har inget ämbete och ser inga ärenden');
select throws_ok('select * from public.mandate', '42501', null, 'mandaten (med rollperson-id) är stängda');
select throws_ok('select * from public.court_case', '42501', null, 'ärendena är stängda');
select is((select count(*)::int from public.character where is_npc), 0, 'bifigurer syns inte för spelare');
reset role;

select lives_ok($$select public.decide_presentation((select id from public.court_case where status = 'open'), 'recognized', 'Välkommen.', 'Agnes, Furste')$$,
  'fursten erkänner A');
select is((select court_standing from public.character where id = '00000000-0000-7000-8000-00000000a005'), 'recognized', 'A är erkänd');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a005'
            and template = 'court.decided'), 1, 'A får beskedet');

-- ---------- Perception ----------
create temp table s (id uuid);
insert into s select public.join_scene('00000000-0000-7000-8000-00000000a005', '00000000-0000-7000-8000-0000000000f5');
select throws_ok($$select public.join_scene('00000000-0000-7000-8000-00000000d005', '00000000-0000-7000-8000-0000000000f5', true)$$,
  'P0001', 'REQUIREMENT', 'att gå in dold kräver Obfuscate 2');
select public.join_scene('00000000-0000-7000-8000-00000000b005', '00000000-0000-7000-8000-0000000000f5', true);
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a005'
            and template = 'scene.arrived'), 0, 'A får ingen signal när B går in dold');
select ok(not public.perceives('00000000-0000-7000-8000-00000000a005', (select id from s), '00000000-0000-7000-8000-00000000b005'),
  'A uppfattar inte B');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a5';
select is(jsonb_array_length(public.my_scene('00000000-0000-7000-8000-00000000a005') -> 'participants'), 1,
  'B finns inte i A:s deltagarlista, inte ens som antal');
select throws_ok('select seen_by from public.scene_participant', '42501', null, 'seen_by går inte att läsa');
reset role;

-- B gestaltar dolt: A får ingenting.
select public.post_in_scene('00000000-0000-7000-8000-00000000b005', (select id from s), 'emote', 'smyger längs väggen');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a005'
            and params::text like '%smyger%'), 0, 'A ser inte den dolda gestalta');

-- D kommer in med Auspex. Ett lyckat upptäcktsprov sparas av spelservern.
select public.join_scene('00000000-0000-7000-8000-00000000d005', '00000000-0000-7000-8000-0000000000f5');
select is((select count(*)::int from public.pending_detections((select id from s))), 1, 'ett upptäcktsprov väntar för D');
select public.record_detection((select id from s), '00000000-0000-7000-8000-00000000d005', '00000000-0000-7000-8000-00000000b005', true, '{}');
select ok(public.perceives('00000000-0000-7000-8000-00000000d005', (select id from s), '00000000-0000-7000-8000-00000000b005'),
  'D ser igenom');
select is((select count(*)::int from public.observation where template = 'perception.noticed_hidden'), 1,
  'bara D får en observation om det');
select is((select count(*)::int from public.pending_detections((select id from s))), 0, 'provet görs en gång per scen');

-- B gestaltar igen: D ser det, A inte.
select public.post_in_scene('00000000-0000-7000-8000-00000000b005', (select id from s), 'emote', 'ler i mörkret');
select is((select array_agg(recipient_character_id order by recipient_character_id)::text from public.observation
            where params::text like '%ler i mörkret%'),
  '{00000000-0000-7000-8000-00000000b005,00000000-0000-7000-8000-00000000d005}', 'bara B och D ser det');

-- Att gömma sig inför andras ögon går inte.
select throws_ok($$select public.hide_in_scene('00000000-0000-7000-8000-00000000b005', (select id from s))$$,
  'P0001', 'OBSERVED', 'ingen kan gömma sig medan andra ser');

-- B talar högt: Obfuscate bryts och A ser B kliva fram.
select public.post_in_scene('00000000-0000-7000-8000-00000000b005', (select id from s), 'say', 'God afton.');
select ok(public.perceives('00000000-0000-7000-8000-00000000a005', (select id from s), '00000000-0000-7000-8000-00000000b005'),
  'att tala bryter Obfuscate');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a005'
            and template = 'scene.revealed'), 1, 'A ser B kliva fram');

select * from finish();
rollback;
