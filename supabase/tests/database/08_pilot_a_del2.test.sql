-- Pilot A, del 2: sheriffen och spåren, audienser, kartan, sidorum, nyheter, fördröjda följder,
-- notiser, blockering och konsekvensnivå. Med läckagetester.
begin;
select plan(43);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c8', 'test8', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a8', '00000000-0000-7000-8000-0000000000c8', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000d8', '00000000-0000-7000-8000-0000000000c8', 'd', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left, map_x, map_y)
values ('00000000-0000-7000-8000-0000000000e8', '00000000-0000-7000-8000-0000000000d8', 'kaj', 'Kajen', 'commons', 6, 10, 10, 50, 50);
insert into public.place (id, chronicle_id, slug, name, kind, area_id)
values ('00000000-0000-7000-8000-0000000000f8', '00000000-0000-7000-8000-0000000000c8', 'p', 'Piren', 'permanent',
        '00000000-0000-7000-8000-0000000000e8');
insert into public.office (id, chronicle_id, kind, name, piece) values
  ('00000000-0000-7000-8000-00000000f801', '00000000-0000-7000-8000-0000000000c8', 'sheriff', 'Sheriff', '♘'),
  ('00000000-0000-7000-8000-00000000f802', '00000000-0000-7000-8000-0000000000c8', 'prince', 'Furste', '♔');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a8', 'a8@example.com'),
  ('00000000-0000-0000-0000-0000000000b8', 'b8@example.com'),
  ('00000000-0000-0000-0000-0000000000c8', 'c8@example.com');
-- S: sheriffen. A och B: vanliga.
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing) values
  ('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000000c8', '00000000-0000-0000-0000-0000000000a8', 'vampire', 'active', 'brujah', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000b008', '00000000-0000-7000-8000-0000000000c8', '00000000-0000-0000-0000-0000000000b8', 'vampire', 'active', 'ventrue', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000000c8', '00000000-0000-0000-0000-0000000000c8', 'vampire', 'active', 'brujah', 11, 'recognized');
insert into public.character_sheet (character_id, backgrounds) values
  ('00000000-0000-7000-8000-00000000a008', '{}'), ('00000000-0000-7000-8000-00000000b008', '{}'),
  ('00000000-0000-7000-8000-00000000c008', '{"status": 1}');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0008', '00000000-0000-7000-8000-00000000a008', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0008', '00000000-0000-7000-8000-00000000b008', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0008', '00000000-0000-7000-8000-00000000c008', 'Siv', 'en sheriff', true);
insert into public.mandate (office_id, holder_character_id, holder_persona_id)
values ('00000000-0000-7000-8000-00000000f801', '00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000c0008');
insert into public.recognition (observer_character_id, persona_id, level, face_known, name_known) values
  ('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000a0008', 2, true, true),
  ('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000b0008', 2, true, true),
  ('00000000-0000-7000-8000-00000000b008', '00000000-0000-7000-8000-0000000a0008', 2, true, true);
select public.touch_night(c) from (values ('00000000-0000-7000-8000-00000000a008'::uuid),
  ('00000000-0000-7000-8000-00000000b008'::uuid), ('00000000-0000-7000-8000-00000000c008'::uuid)) v(c);

-- ---------- Spår och sheriffen ----------
insert into game_private.trace (id, chronicle_id, kind, severity, payload) values
  ('00000000-0000-7000-8000-00000000a801', '00000000-0000-7000-8000-0000000000c8', 'witness', 1,
   '{"area_id": "00000000-0000-7000-8000-0000000000e8", "character_id": "00000000-0000-7000-8000-00000000a008"}');
select is((select area_id from game_private.trace where id = '00000000-0000-7000-8000-00000000a801'),
  '00000000-0000-7000-8000-0000000000e8'::uuid, 'spåret får sitt område');
select is((select count(*)::int from public.pending_trace_checks('00000000-0000-7000-8000-00000000c008')), 0,
  'utan hund i stadsdelen prövas inget');
select throws_ok($$select public.place_hound('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000000d8', false)$$,
  'P0001', 'NOT_ALLOWED', 'bara sheriffen placerar hundar');
select is(public.place_hound('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000000d8', false), 1,
  'sheriffen placerar en hund');
select is((select count(*)::int from public.pending_trace_checks('00000000-0000-7000-8000-00000000c008')), 1,
  'hunden prövar spåret');
select public.record_trace_check('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-00000000a801', false, true);
select is((select count(*)::int from public.pending_trace_checks('00000000-0000-7000-8000-00000000c008')), 0,
  'ett spår prövas en gång per natt');
select is((select count(*)::int from public.record_investigation('00000000-0000-7000-8000-00000000c008',
  '00000000-0000-7000-8000-0000000000e8', 3, true) x), 1, 'undersökningen hittar spåret');
select is((select points_to_persona_id from public.evidence where holder_character_id = '00000000-0000-7000-8000-00000000c008'),
  '00000000-0000-7000-8000-0000000a0008'::uuid, 'med tre framgångar pekar det på någon');
select throws_ok($$select * from public.place_register('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000000f8')$$,
  'P0001', 'NOT_ALLOWED', 'bara sheriffen korsrefererar');

create temp table ac (id uuid);
insert into ac select public.accuse('00000000-0000-7000-8000-00000000c008',
  (select id from public.evidence where holder_character_id = '00000000-0000-7000-8000-00000000c008'), 'Hon sågs.');
select is((select kind from public.court_case where id = (select id from ac)), 'accusation', 'anklagelsen läggs fram');
select lives_ok($$select public.decide_case((select id from ac), 'denied', 'Inte bevisat.', 'Agnes, Furste')$$, 'fursten avgör');
select is((select count(*)::int from public.observation where template = 'court.accusation_outcome'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c008'), 1, 'sheriffen får beskedet');

select lives_ok($$select public.issue_wanted('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000a0008', 2::smallint, 'Bröt freden.')$$,
  'sheriffen efterlyser');
select throws_ok($$select public.issue_wanted('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000a0008', 4::smallint, 'Mer')$$,
  'P0001', 'INVALID', 'högre nivå kräver furstens beslut');

create temp table sm (id uuid);
insert into sm select public.summon('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000a0008', 'Förhör om kajen.');
select is((select count(*)::int from public.observation where template = 'court.summons'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a008'), 1, 'den kallade får kallelsen');
update public.court_case set deadline = now() - interval '1 minute' where id = (select id from sm);
select is(public.expire_summons(), 1, 'en obesvarad kallelse går ut');
select is((select count(*)::int from game_private.trace where kind = 'summons_ignored'), 1, 'uteblivandet är ett brott i sig');

select lives_ok($$select public.send_tip('00000000-0000-7000-8000-00000000b008', 'Någon jagar på Kajen.', true)$$, 'ett anonymt tips');
select is((select shown_persona_ids from public.observation where template = 'sheriff.tip'), '{}'::uuid[],
  'ett anonymt tips visar ingen avsändare');
create temp table au (id uuid);
insert into au select public.request_audience('00000000-0000-7000-8000-00000000b008', 'Jag vill tala om Kajen.');
select is((select kind from public.court_case where id = (select id from au)), 'audience', 'en audiens begärs');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
select is(public.sheriff_desk('00000000-0000-7000-8000-00000000a008'), null, 'bara sheriffen ser skrivbordet');
select throws_ok('select * from public.evidence', '42501', null, 'bevisen läses inte direkt');
select is((select label from public.wanted_list('00000000-0000-7000-8000-00000000a008')), 'Ada', 'efterlysningen är offentlig');
select throws_ok('select * from public.tip', '42501', null, 'tipsen är stängda');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c8';
select is(jsonb_array_length(public.sheriff_desk('00000000-0000-7000-8000-00000000c008') -> 'tips'), 1, 'sheriffen ser tipset');
select is((select from_label is null from (select (t ->> 'from') as from_label
            from jsonb_array_elements(public.sheriff_desk('00000000-0000-7000-8000-00000000c008') -> 'tips') t) x), true,
  'utan avsändare');
reset role;

-- ---------- Kartan och sidorum ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
select is(jsonb_array_length(public.city_map('00000000-0000-7000-8000-00000000a008') -> 'areas'), 1, 'kartan visar området');
select unalike(public.city_map('00000000-0000-7000-8000-00000000a008')::text, '%00000000-0000-7000-8000-00000000a008%', 'kartan innehåller inga rollperson-id');
reset role;
create temp table sc (id uuid);
insert into sc select public.join_scene('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000000f8');
select public.join_scene('00000000-0000-7000-8000-00000000b008', '00000000-0000-7000-8000-0000000000f8');
select public.join_scene('00000000-0000-7000-8000-00000000c008', '00000000-0000-7000-8000-0000000000f8');
create temp table sr (id uuid);
insert into sr select public.create_side_room('00000000-0000-7000-8000-00000000a008', (select id from sc), 'Bakrummet',
  array['00000000-0000-7000-8000-0000000b0008'::uuid]);
select is((select count(*)::int from public.active_participants((select id from sr))), 2, 'två går till sidorummet');
select is((select count(*)::int from public.active_participants((select id from sc))), 1, 'sheriffen blir kvar');
select is((select count(*)::int from public.observation where template = 'scene.withdrew'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c008'), 1, 'sheriffen ser dem gå');
select public.post_in_scene('00000000-0000-7000-8000-00000000a008', (select id from sr), 'say', 'Bara mellan oss.');
select is((select count(*)::int from public.observation where template = 'post.say'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c008'), 0, 'men hör inte vad som sägs');

-- ---------- Nyheter och fördröjda följder ----------
select is(public.generate_news(), 1, 'ett synligt spår blir en nyhet');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
select unalike((select json_agg(n)::text from public.news_feed('00000000-0000-7000-8000-00000000a008') n), '%trace%',
  'nyhetsflödet visar aldrig sanningen');
select throws_ok('select * from public.news_item', '42501', null, 'nyheternas källdata är stängd');
reset role;
select public.apply_story_effects('00000000-0000-7000-8000-00000000a008',
  '[{"type": "later", "nights": 2, "note": "Någon har pratat.", "effects": [{"type": "exposure", "amount": 1}]}]',
  'kaj', 10, 'Test', 'test');
select is(public.run_delayed_consequences(), 0, 'en fördröjd följd väntar');
update public.delayed_consequence set run_at = now() - interval '1 minute';
select is(public.run_delayed_consequences(), 1, 'och inträffar när tiden har gått');
select is((select exposure from public.area where id = '00000000-0000-7000-8000-0000000000e8'), 1::smallint, 'följden verkställs');

-- ---------- Notiser, blockering och konsekvensnivå ----------
select ok((public.unread_counts('00000000-0000-7000-8000-00000000a008') ->> 'notice')::int >= 1, 'olästa räknas') ;
select public.block_persona('00000000-0000-7000-8000-00000000b008', '00000000-0000-7000-8000-0000000a0008', true);
select public.send_letter('00000000-0000-7000-8000-00000000a008', '00000000-0000-7000-8000-0000000b0008', 'Hej', interval '0');
select public.deliver_letters();
select is((select count(*)::int from public.my_letters('00000000-0000-7000-8000-00000000b008') where direction = 'in'), 0,
  'brev från ett blockerat konto syns inte');
select is((select count(*)::int from public.observation where template = 'letter.received'
            and recipient_character_id = '00000000-0000-7000-8000-00000000b008'), 0, 'och ger ingen notis');
select is(public.set_consequence_level('00000000-0000-7000-8000-00000000a008', 3::smallint) ->> 'level', '3', 'en höjning gäller direkt');
select is(public.set_consequence_level('00000000-0000-7000-8000-00000000a008', 1::smallint) ->> 'pending', '1',
  'en sänkning gäller från nästa kapitel');

select * from finish();
rollback;
