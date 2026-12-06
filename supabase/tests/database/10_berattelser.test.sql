-- Berättelser i en delad stad: storyeffekter som når staden, bevis som finns en gång, öppningar och kvitton,
-- och bifigurernas minne. Med läckagetester.
begin;
select plan(37);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ca', 'test10', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000aa', '00000000-0000-7000-8000-0000000000ca', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000da', '00000000-0000-7000-8000-0000000000ca', 'd', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-0000000000ea', '00000000-0000-7000-8000-0000000000da', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'a10@example.com'),
  ('00000000-0000-0000-0000-0000000000bb', 'b10@example.com'),
  ('00000000-0000-0000-0000-0000000000cc', 'c10@example.com');
-- A och B spelar. C är sheriff. N är en bifigur (Carl) med persona.
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a010', '00000000-0000-7000-8000-0000000000ca', '00000000-0000-0000-0000-0000000000aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b010', '00000000-0000-7000-8000-0000000000ca', '00000000-0000-0000-0000-0000000000bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c010', '00000000-0000-7000-8000-0000000000ca', '00000000-0000-0000-0000-0000000000cc', 'vampire', 'active', 'brujah', 11, 'recognized', false, 'neonate'),
  ('00000000-0000-7000-8000-00000000d010', '00000000-0000-7000-8000-0000000000ca', null, 'vampire', 'active', 'toreador', 9, 'recognized', true, 'ancilla');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a010'), ('00000000-0000-7000-8000-00000000b010'),
  ('00000000-0000-7000-8000-00000000c010'), ('00000000-0000-7000-8000-00000000d010');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0010', '00000000-0000-7000-8000-00000000a010', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0010', '00000000-0000-7000-8000-00000000b010', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0010', '00000000-0000-7000-8000-00000000c010', 'Siv', 'en sheriff', true),
  ('00000000-0000-7000-8000-0000000d0010', '00000000-0000-7000-8000-00000000d010', 'Carl', 'en smal man', true);
insert into public.office (id, chronicle_id, kind, name, piece) values
  ('00000000-0000-7000-8000-00000000f010', '00000000-0000-7000-8000-0000000000ca', 'sheriff', 'Sheriff', '♘');
insert into public.mandate (office_id, holder_character_id, holder_persona_id)
values ('00000000-0000-7000-8000-00000000f010', '00000000-0000-7000-8000-00000000c010', '00000000-0000-7000-8000-0000000c0010');
-- Ada vet vad Siv och Bo heter. Bo vet vad Ada heter.
insert into public.recognition (observer_character_id, persona_id, level, face_known, name_known) values
  ('00000000-0000-7000-8000-00000000a010', '00000000-0000-7000-8000-0000000c0010', 2, true, true),
  ('00000000-0000-7000-8000-00000000a010', '00000000-0000-7000-8000-0000000b0010', 2, true, true),
  ('00000000-0000-7000-8000-00000000b010', '00000000-0000-7000-8000-0000000a0010', 2, true, true);
insert into public.npc (id, chronicle_id, slug, name, short_desc, kind, persona_id) values
  ('00000000-0000-7000-8000-0000000c1010', '00000000-0000-7000-8000-0000000000ca', 'carl-holm', 'Carl Holm', 'seneschalen', 'vampire', '00000000-0000-7000-8000-0000000d0010'),
  ('00000000-0000-7000-8000-0000000c2010', '00000000-0000-7000-8000-0000000000ca', 'viktor', 'Viktor Ed', 'nattarbetare', 'human', null),
  ('00000000-0000-7000-8000-0000000c3010', '00000000-0000-7000-8000-0000000000ca', 'disa', 'Disa West', 'kocken', 'human', null);
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary, max_chapters)
values ('00000000-0000-7000-8000-0000000c4010', '00000000-0000-7000-8000-0000000000ca', 'kaj4', 'Kaj 4', 'p', 'q', 'main', 'active', true, 's', 4);
insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public)
values ('00000000-0000-7000-8000-0000000c4010', 'kris', 'Kris', 6, 5, 0, true);

create function pg_temp.fx(c text, e jsonb) returns jsonb language sql as $$
  select public.apply_story_effects(c::uuid, e, 'kajerna', 12, 'Garderobskvittot', 'garderobskvittot');
$$;

-- ---------- 1. Storyeffekter som når staden ----------
select pg_temp.fx('00000000-0000-7000-8000-00000000a010', '[
  {"type":"evidence","key":"kaj4.kvittot","title":"Kvittot","text":"Betalt – C.H.","pointsTo":"carl-holm",
   "copy":{"title":"Någon har redan tagit kvittot","text":"Kroken är tom."}},
  {"type":"knowledge","key":"kaj4.nota","title":"Notan","text":"Någon betalade Viktors nota.","certainty":"trolig"},
  {"type":"npc","npc":"viktor","delta":2,"mark":"ringde","note":"Ringde och frågade hur han mådde."},
  {"type":"contribution","scenario":"kaj4","note":"Hittade kvittot."},
  {"type":"clock","scenario":"kaj4","key":"kris","by":1}]');
select is((select count(*)::int from public.evidence where story_key = 'kaj4.kvittot'
            and holder_character_id = '00000000-0000-7000-8000-00000000a010'), 1, 'beviset hamnar hos den som hittade det');
select is((select points_to_persona_id from public.evidence where story_key = 'kaj4.kvittot'),
  '00000000-0000-7000-8000-0000000d0010'::uuid, 'och pekar på bifigurens persona');
select is((select certainty from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000a010' and key = 'kaj4.nota'),
  'trolig', 'kunskapen sparas med sin säkerhet');
select is((select attitude::int from public.npc_memory where character_id = '00000000-0000-7000-8000-00000000a010'), 2,
  'bifiguren minns rollen');
select is((select count(*)::int from public.scenario_contribution where character_id = '00000000-0000-7000-8000-00000000a010'
            and kind = 'story'), 1, 'storyn räknas som bidrag till scenariot');
select is((select value::int from public.scenario_clock where key = 'kris'), 6, 'klockan flyttas ett steg');
select pg_temp.fx('00000000-0000-7000-8000-00000000a010', '[{"type":"clock","scenario":"kaj4","key":"kris","by":1}]');
select is((select value::int from public.scenario_clock where key = 'kris'), 6, 'men aldrig förbi sitt tak');

select pg_temp.fx('00000000-0000-7000-8000-00000000b010', '[
  {"type":"evidence","key":"kaj4.kvittot","title":"Kvittot","text":"Betalt – C.H.","pointsTo":"carl-holm",
   "copy":{"title":"Någon har redan tagit kvittot","text":"Kroken är tom."}}]');
select is((select count(*)::int from public.evidence where story_key = 'kaj4.kvittot'), 1, 'originalet finns en gång i staden');
select is((select title from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000b010'
            and key = 'kaj4.kvittot.kopia'), 'Någon har redan tagit kvittot', 'den som kommer efter får kopians kunskap');

select is((public.story_world('00000000-0000-7000-8000-00000000a010') -> 'evidence') ? 'kaj4.kvittot', true,
  'stadens läge visar rollens bevis');
select is((public.story_world('00000000-0000-7000-8000-00000000a010') #>> '{offices,sheriff}'), 'player',
  'och vem som har ämbetet');
select is((public.story_world('00000000-0000-7000-8000-00000000b010') -> 'vouched') ? 'viktor', true,
  'Bo vet vad Ada heter, och Viktor litar på Ada');
select is((public.story_world('00000000-0000-7000-8000-00000000c010') -> 'vouched') ? 'viktor', false,
  'Siv vet inte vad Ada heter');

-- ---------- Berätta vidare och lämna över ----------
select lives_ok($$select public.share_knowledge('00000000-0000-7000-8000-00000000a010',
  (select id from public.knowledge_item where key = 'kaj4.nota' and character_id = '00000000-0000-7000-8000-00000000a010'),
  '00000000-0000-7000-8000-0000000b0010')$$, 'Ada berättar för Bo');
select is((select certainty from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000b010' and key = 'kaj4.nota'),
  'hörsägen', 'Bo får det med lägre säkerhet');
select is((select source_label from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000b010' and key = 'kaj4.nota'),
  'Ada', 'och vet vem som berättade');
select throws_ok($$select public.give_evidence('00000000-0000-7000-8000-00000000b010',
  (select id from public.evidence where story_key = 'kaj4.kvittot'), '00000000-0000-7000-8000-0000000c0010')$$,
  'P0002', 'NOT_FOUND', 'man kan bara lämna ett bevis man har');
select throws_ok($$select public.give_evidence('00000000-0000-7000-8000-00000000c010',
  (select id from public.evidence where story_key = 'kaj4.kvittot'), '00000000-0000-7000-8000-0000000a0010')$$,
  'P0002', 'NOT_FOUND', 'inte heller den som inte har det');
select lives_ok($$select public.give_evidence('00000000-0000-7000-8000-00000000a010',
  (select id from public.evidence where story_key = 'kaj4.kvittot'), '00000000-0000-7000-8000-0000000c0010')$$,
  'Ada lämnar kvittot till sheriffen');
select is((select holder_character_id from public.evidence where story_key = 'kaj4.kvittot'),
  '00000000-0000-7000-8000-00000000c010'::uuid, 'beviset finns nu hos sheriffen');
select is((select count(*)::int from public.observation where template = 'receipt'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a010'), 1, 'Ada får ett kvitto');

create temp table acc (id uuid);
insert into acc select public.accuse('00000000-0000-7000-8000-00000000c010',
  (select id from public.evidence where story_key = 'kaj4.kvittot'), 'Carl betalade för vittnets tystnad.');
select is((select subject_persona_id from public.court_case where id = (select id from acc)),
  '00000000-0000-7000-8000-0000000d0010'::uuid, 'sheriffen anklagar den beviset pekar på');
select public.decide_case((select id from acc), 'recognized', 'Bevisat.', 'Agnes, Furste');
select is((select count(*)::int from public.observation where template = 'receipt'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a010'), 2,
  'den som hittade beviset får kvitto när hovet avgjort saken');

-- ---------- 2. Öppningar och kvitton ----------
select pg_temp.fx('00000000-0000-7000-8000-00000000a010', '[
  {"type":"opening","key":"kaj4.maten","from":"Disa i nattköket","npc":"disa","title":"Mat till skiftet",
   "text":"Disa behöver mat till ett skift.","audience":"everyone","nights":3,"scenario":"kaj4",
   "thanks":"Någon har svarat Disa."}]');
select pg_temp.fx('00000000-0000-7000-8000-00000000a010', '[
  {"type":"opening","key":"kaj4.maten","from":"Disa i nattköket","npc":"disa","title":"Mat till skiftet",
   "text":"Disa behöver mat till ett skift.","audience":"everyone","nights":3,"scenario":"kaj4","thanks":"…"}]');
select is((select count(*)::int from public.opening where key = 'kaj4.maten'), 1, 'samma öppning skapas en gång');
select is((select count(*)::int from public.opening_recipient r join public.opening o on o.id = r.opening_id
            where o.key = 'kaj4.maten'), 2, 'alla spelare utom den som satte igång den får öppningen');
select is((select count(*)::int from public.opening_recipient r join public.opening o on o.id = r.opening_id
            where o.key = 'kaj4.maten' and r.character_id = '00000000-0000-7000-8000-00000000d010'), 0, 'inte bifigurer');
select lives_ok($$select public.answer_opening('00000000-0000-7000-8000-00000000b010',
  (select id from public.opening where key = 'kaj4.maten'), 'Jag ordnar soppa.')$$, 'Bo svarar');
select throws_ok($$select public.answer_opening('00000000-0000-7000-8000-00000000b010',
  (select id from public.opening where key = 'kaj4.maten'), 'Igen.')$$, 'P0001', 'OPENING_CLOSED', 'en gång');
select is((select attitude::int from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'disa' and m.character_id = '00000000-0000-7000-8000-00000000b010'), 1, 'Disa minns Bo');
select is((select count(*)::int from public.observation where template = 'receipt'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a010'
            and params ->> 'text' = 'Någon har svarat Disa.'), 1, 'Ada får veta att någon svarade, utan namn');
select is((select count(*)::int from public.scenario_contribution where character_id = '00000000-0000-7000-8000-00000000b010'
            and kind = 'opening'), 1, 'svaret räknas som bidrag');

-- ---------- Läckagetester ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000bb';
select throws_ok($$select * from public.npc_memory$$, '42501', null, 'klienten läser inte bifigurernas minne');
select throws_ok($$select * from public.evidence$$, '42501', null, 'eller bevisen direkt');
select throws_ok($$select public.story_world('00000000-0000-7000-8000-00000000b010')$$, '42501', null,
  'eller stadens läge, som innehåller dolda klockor');
select is((select count(*)::int from public.my_openings('00000000-0000-7000-8000-00000000a010')), 0,
  'Bo ser inte Adas öppningar');
select is((select count(*)::int from public.my_npcs('00000000-0000-7000-8000-00000000b010')), 1,
  'Bo ser sin egen relation till Disa');
select unalike((select json_agg(x)::text from public.known_facts('00000000-0000-7000-8000-00000000b010') x),
  '%00000000-0000-7000-8000-00000000a010%', 'kunskapen innehåller inga rollperson-id');
reset role;

select * from finish();
rollback;
