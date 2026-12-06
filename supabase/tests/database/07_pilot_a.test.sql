-- Pilot A: scenarier, status och tjänsteskulder, ekonomi och domäner, personas och misstankar, meddelanden,
-- sökning, möten, referat och sanktioner. Med läckagetester för varje ny läsväg.
begin;
select plan(74);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c7', 'test7', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a7', '00000000-0000-7000-8000-0000000000c7', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000000d7', '00000000-0000-7000-8000-0000000000c7', 'd', 'Stadsdel');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000000e7', '00000000-0000-7000-8000-0000000000d7', 'hamn', 'Hamnen', 'vacant', 6, 10, 10),
  ('00000000-0000-7000-8000-0000000000e8', '00000000-0000-7000-8000-0000000000d7', 'torg', 'Torget', 'commons', 6, 10, 10);
insert into public.asset (area_id, kind, level, name)
values ('00000000-0000-7000-8000-0000000000e7', 'industry', 3, 'Varvet');
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000000f7', '00000000-0000-7000-8000-0000000000c7', 'torg', 'Torget', 'permanent');
insert into public.office (id, chronicle_id, kind, name, piece, scope_clan) values
  ('00000000-0000-7000-8000-00000000f001', '00000000-0000-7000-8000-0000000000c7', 'prince', 'Furste', '♔', null),
  ('00000000-0000-7000-8000-00000000f002', '00000000-0000-7000-8000-0000000000c7', 'harpy', 'Harpya', '♗', null),
  ('00000000-0000-7000-8000-00000000f003', '00000000-0000-7000-8000-0000000000c7', 'primogen', 'Primogen', '♖', 'toreador');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a7', 'a7@example.com'),
  ('00000000-0000-0000-0000-0000000000b7', 'b7@example.com'),
  ('00000000-0000-0000-0000-0000000000c7', 'c7@example.com'),
  ('00000000-0000-0000-0000-0000000000d7', 'd7@example.com');
update public.account set signum = 'nattugglan' where id = '00000000-0000-0000-0000-0000000000a7';
-- A: Toreador. B: Ventrue. H: Harpya. P: Toreadorernas primogen. N: fursten (bifigur).
insert into public.character (id, chronicle_id, account_id, is_npc, kind, status, true_clan, true_generation, court_standing) values
  ('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000000c7', '00000000-0000-0000-0000-0000000000a7', false, 'vampire', 'active', 'toreador', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000b007', '00000000-0000-7000-8000-0000000000c7', '00000000-0000-0000-0000-0000000000b7', false, 'vampire', 'active', 'ventrue', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000c007', '00000000-0000-7000-8000-0000000000c7', '00000000-0000-0000-0000-0000000000c7', false, 'vampire', 'active', 'brujah', 12, 'recognized'),
  ('00000000-0000-7000-8000-00000000d007', '00000000-0000-7000-8000-0000000000c7', '00000000-0000-0000-0000-0000000000d7', false, 'vampire', 'active', 'toreador', 11, 'recognized'),
  ('00000000-0000-7000-8000-00000000e007', '00000000-0000-7000-8000-0000000000c7', null, true, 'vampire', 'active', 'ventrue', 8, 'recognized');
insert into public.character_sheet (character_id, backgrounds) values
  ('00000000-0000-7000-8000-00000000a007', '{"resources": 2}'), ('00000000-0000-7000-8000-00000000b007', '{}'),
  ('00000000-0000-7000-8000-00000000c007', '{}'), ('00000000-0000-7000-8000-00000000d007', '{}'),
  ('00000000-0000-7000-8000-00000000e007', '{}');
insert into public.appearance (id, character_id, description, kind) values
  ('00000000-0000-7000-8000-0000000aa007', '00000000-0000-7000-8000-00000000a007', 'mörkt hår', 'base');
insert into public.persona (id, character_id, display_name, short_desc, is_primary, appearance_id) values
  ('00000000-0000-7000-8000-0000000a0007', '00000000-0000-7000-8000-00000000a007', 'Ada', 'en kvinna', true, '00000000-0000-7000-8000-0000000aa007'),
  ('00000000-0000-7000-8000-0000000b0007', '00000000-0000-7000-8000-00000000b007', 'Bo', 'en man', true, null),
  ('00000000-0000-7000-8000-0000000c0007', '00000000-0000-7000-8000-00000000c007', 'Cia', 'en ung kvinna', true, null),
  ('00000000-0000-7000-8000-0000000d0007', '00000000-0000-7000-8000-00000000d007', 'Hedda', 'en dam', true, null),
  ('00000000-0000-7000-8000-0000000e0007', '00000000-0000-7000-8000-00000000e007', 'Agnes', 'en furstinna', true, null);
insert into public.mandate (office_id, holder_character_id, holder_persona_id) values
  ('00000000-0000-7000-8000-00000000f001', '00000000-0000-7000-8000-00000000e007', '00000000-0000-7000-8000-0000000e0007'),
  ('00000000-0000-7000-8000-00000000f002', '00000000-0000-7000-8000-00000000d007', '00000000-0000-7000-8000-0000000d0007');
-- B, H och A vet vad de andra heter. C känner ingen.
insert into public.recognition (observer_character_id, persona_id, level, face_known, name_known) values
  ('00000000-0000-7000-8000-00000000b007', '00000000-0000-7000-8000-0000000a0007', 3, true, true),
  ('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000b0007', 3, true, true),
  ('00000000-0000-7000-8000-00000000d007', '00000000-0000-7000-8000-0000000a0007', 3, true, true),
  ('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000d0007', 3, true, true);
select public.touch_night(c) from (values ('00000000-0000-7000-8000-00000000a007'::uuid),
  ('00000000-0000-7000-8000-00000000b007'::uuid), ('00000000-0000-7000-8000-00000000c007'::uuid)) v(c);

-- ---------- Scenarier ----------
insert into public.scenario (id, chronicle_id, slug, title, question, status, is_public, public_summary, max_chapters)
values ('00000000-0000-7000-8000-00000000a700', '00000000-0000-7000-8000-0000000000c7', 'test-scenario', 'Vittnet',
        'Vem sköt?', 'planned', true, 'Något hände vid kajen.', 2);
insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public) values
  ('00000000-0000-7000-8000-00000000a700', 'kris', 'Kris', 4, 2, 1, true),
  ('00000000-0000-7000-8000-00000000a700', 'dold', 'Dold', 4, 0, 0, false);
insert into public.scenario_hook (scenario_id, target_kind, target_value, from_label, body)
values ('00000000-0000-7000-8000-00000000a700', 'clan', 'toreador', 'Okänd', 'Ett kuvert under dörren.');
insert into public.scenario_clue (id, scenario_id, place_id, title, body, requirement, hint)
values ('00000000-0000-7000-8000-00000000a701', '00000000-0000-7000-8000-00000000a700', '00000000-0000-7000-8000-0000000000f7',
        'Väktaren', 'Han såg skytten.', '{}', 'En väktare röker vid grinden.');
insert into public.scenario_outcome (id, scenario_id, key, title, effects)
values ('00000000-0000-7000-8000-00000000a702', '00000000-0000-7000-8000-00000000a700', 'calm', 'Lugnt',
        '[{"type": "exposure", "area": "torg", "amount": 1}]');

select throws_ok($$select public.scenario_set_status('00000000-0000-7000-8000-00000000a700', 'epilogue')$$,
  'P0001', 'INVALID', 'livscykeln går ett steg i taget');
select lives_ok($$select public.scenario_set_status('00000000-0000-7000-8000-00000000a700', 'active')$$, 'scenariot startar');
select is((select count(*)::int from public.observation where template = 'scenario.hook'), 2,
  'kroken når klanens två medlemmar, inte andra');
select is((select count(*)::int from public.observation where template = 'scenario.hook'
            and recipient_character_id = '00000000-0000-7000-8000-00000000b007'), 0, 'Ventrue får ingen krok');
select is((select count(*)::int from public.seekable_clues('00000000-0000-7000-8000-00000000a007',
            '00000000-0000-7000-8000-0000000000f7')), 1, 'ledtråden går att söka på platsen');
select lives_ok($$select public.record_clue_search('00000000-0000-7000-8000-00000000a007',
  '[{"clue_id": "00000000-0000-7000-8000-00000000a701", "found": true}]')$$, 'A hittar ledtråden');
select is((select count(*)::int from public.scenario_contribution where character_id = '00000000-0000-7000-8000-00000000a007'),
  1, 'fyndet räknas som bidrag');
select is((select count(*)::int from public.seekable_clues('00000000-0000-7000-8000-00000000a007',
            '00000000-0000-7000-8000-0000000000f7')), 0, 'en hittad ledtråd går inte att hitta igen');
select lives_ok($$select public.apply_world_effects('00000000-0000-7000-8000-00000000a700',
  '[{"type": "clock", "key": "kris", "by": 5}]', 'Test')$$, 'klockan flyttas');
select is((select end_proposal from public.scenario where id = '00000000-0000-7000-8000-00000000a700'), 'clock:kris',
  'ett fullt ur ger ett förslag om avslut');
select is((public.scenario_resolve('00000000-0000-7000-8000-00000000a700', '00000000-0000-7000-8000-00000000a702',
  'Det lugnade sig.', 'Spelledningen') ->> 'xp_awarded')::int, 1, 'den som bidrog får XP för berättelseavslut');
select is((select exposure from public.area where id = '00000000-0000-7000-8000-0000000000e8'), 1::smallint,
  'följden verkställs i staden');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
select is((select jsonb_array_length(clocks) from public.scenarios_public('00000000-0000-7000-8000-00000000a007')), 1,
  'bara offentliga klockor syns');
select is((select count(*)::int from public.my_clues('00000000-0000-7000-8000-00000000a007')), 1, 'A ser sin ledtråd');
select throws_ok('select * from public.scenario_clue', '42501', null, 'ledtrådarna är stängda');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
select is((select count(*)::int from public.my_clues('00000000-0000-7000-8000-00000000a007')), 0, 'B ser inte A:s ledtrådar');
reset role;

-- ---------- Status, prestige och tjänsteskulder ----------
select throws_ok($$select public.give_status_marker('00000000-0000-7000-8000-00000000b007', 'Bo',
  '00000000-0000-7000-8000-0000000a0007', true, 'Hedervärd', 'Hjälpte en gäst.', 'e1', 'camarilla')$$,
  'P0001', 'NOT_ALLOWED', 'bara en Harpya ger markörer med formell verkan');
select public.give_status_marker('00000000-0000-7000-8000-00000000d007', 'Hedda', '00000000-0000-7000-8000-0000000a0007',
  true, 'Hedervärd', 'Hjälpte en gäst ' || n, 'e' || n, 'camarilla') from generate_series(1, 3) n;
select is((select (backgrounds ->> 'status')::int from public.character_sheet
            where character_id = '00000000-0000-7000-8000-00000000a007'), 1, 'tre markörer höjer Status med 1');
select throws_ok($$select public.give_status_marker('00000000-0000-7000-8000-00000000d007', 'Hedda',
  '00000000-0000-7000-8000-0000000a0007', true, 'Hedervärd', 'Igen', 'e1', 'camarilla')$$,
  '23505', null, 'samma händelse ger högst en ändring per krets');
select is((select count(*)::int from public.observation where template = 'status.marker'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c007'), 3, 'yttrandet hörs i Camarillan');

insert into public.mandate (office_id, holder_character_id, holder_persona_id)
values ('00000000-0000-7000-8000-00000000f003', '00000000-0000-7000-8000-00000000d007', '00000000-0000-7000-8000-0000000d0007');
select is(public.set_clan_prestige('00000000-0000-7000-8000-00000000d007', '00000000-0000-7000-8000-0000000a0007', 1),
  1::smallint, 'primogen ger prestige inom klanen');
select throws_ok($$select public.set_clan_prestige('00000000-0000-7000-8000-00000000d007',
  '00000000-0000-7000-8000-0000000b0007', 1)$$, 'P0002', 'NOT_FOUND', 'men inte till andra klaner');

create temp table bn (id uuid);
insert into bn select public.propose_boon('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000b0007',
  'debtor', 'minor', 'En introduktion hos hovet.', '', '', false, true, '00000000-0000-7000-8000-0000000d0007');
select throws_ok($$select public.propose_boon('00000000-0000-7000-8000-00000000c007', '00000000-0000-7000-8000-0000000a0007',
  'debtor', 'minor', 'Något', '', '', false, true, null)$$, 'P0002', 'NOT_FOUND', 'man gör bara upp med den man vet vem det är');
select lives_ok($$select public.boon_act('00000000-0000-7000-8000-00000000b007', (select id from bn), 'accept', 'proposed',
  'active', null, false, null)$$, 'B bekräftar');
select throws_ok($$select public.boon_act('00000000-0000-7000-8000-00000000b007', (select id from bn), 'invoke', 'proposed',
  'invoked', 'Nu', false, null)$$, 'P0001', 'STALE', 'ett gammalt läge nekas');
select lives_ok($$select public.witness_boon('00000000-0000-7000-8000-00000000d007', (select id from bn), true)$$,
  'Harpyan bevittnar');
select public.boon_act('00000000-0000-7000-8000-00000000b007', (select id from bn), 'invoke', 'active', 'invoked',
  'Presentera mig i natt.', false, null);
select lives_ok($$select public.boon_act('00000000-0000-7000-8000-00000000a007', (select id from bn), 'refuse', 'invoked',
  'broken', 'Nej.', true, null)$$, 'A vägrar');
select is((select count(*)::int from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a007'
            and not positive and label = 'Löftesbrytare'), 1, 'en bruten bevittnad skuld ger en negativ markör');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
select is((select other_label from public.my_boons('00000000-0000-7000-8000-00000000b007')), 'Ada', 'B ser motpartens namn');
select unalike((select json_agg(b)::text from public.my_boons('00000000-0000-7000-8000-00000000b007') b), '%00000000-0000-7000-8000-00000000a007%',
  'skulderna innehåller inga rollperson-id');
select throws_ok('select * from public.boon', '42501', null, 'skuldtabellen är stängd');
select throws_ok('select * from public.status_marker', '42501', null, 'markörtabellen är stängd');
select is(public.harpy_ledger('00000000-0000-7000-8000-00000000b007'), null, 'bara en Harpya ser registret');
select is(public.my_standing('00000000-0000-7000-8000-00000000a007'), null, 'B ser inte A:s ställning');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d7';
select is(jsonb_array_length(public.harpy_ledger('00000000-0000-7000-8000-00000000d007') -> 'boons'), 1,
  'Harpyan ser skulden hon bevittnat');
reset role;

-- ---------- Ekonomi och domäner ----------
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a007'), 400,
  'startkapital efter Resources 2');
create temp table dc (id uuid);
insert into dc select public.request_domain('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000000e7', 'Jag vill ha varvet.');
select throws_ok($$select public.request_domain('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000000e8', '')$$,
  'P0001', 'NOT_VACANT', 'en allmänning kan inte sökas som domän');
select lives_ok($$select public.decide_case((select id from dc), 'recognized', 'Varsågod.', 'Agnes, Furste')$$,
  'fursten erkänner domänen');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
select is((select rights from public.hunting_grounds('00000000-0000-7000-8000-00000000a007') where name = 'Hamnen'),
  'domain', 'A har jakträtt i sin domän');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
select is((select rights from public.hunting_grounds('00000000-0000-7000-8000-00000000b007') where name = 'Hamnen'),
  'none', 'B har det inte');
reset role;
select is(public.settle_economy('00000000-0000-7000-8000-0000000000c7', '00000000-0000-7000-8000-0000000000a7') > 0, true,
  'kapitlet avräknas');
-- T38: Industri 3 ger 6 K och 3 I; 0,6 K till fursten och bråkdelen sparas.
select is((select capital from public.economy_ledger where character_id = '00000000-0000-7000-8000-00000000a007'
            and kind = 'yield'), 540, 'T38: 5,4 K efter tionden');
select is((select capital from public.economy_ledger where character_id = '00000000-0000-7000-8000-00000000e007'
            and kind = 'tithe_received'), 60, 'T38: 0,6 K till fursten');
select is((select (influence ->> 'industri')::int from public.purse where character_id = '00000000-0000-7000-8000-00000000a007'),
  300, 'T38: 3 I Industri');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a007'),
  400 + 540 + 400 - 200, 'inkomst och underhåll för ett område');
select is(public.settle_economy('00000000-0000-7000-8000-0000000000c7', '00000000-0000-7000-8000-0000000000a7'), 0,
  'T39: en andra körning ändrar ingenting');
select throws_ok($$select public.give_capital('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000b0007', 999, '')$$,
  'P0001', 'INSUFFICIENT_CAPITAL', 'man kan inte ge bort mer än man har');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c7';
select is((select count(*)::int from public.purse where character_id <> '00000000-0000-7000-8000-00000000c007'), 0,
  'C ser inte andras plånböcker');
select is((select holder from public.domain_register('00000000-0000-7000-8000-00000000c007') where area = 'Hamnen'),
  'en kvinna', 'domänregistret visar innehavaren som C känner henne');
select unalike((select json_agg(d)::text from public.domain_register('00000000-0000-7000-8000-00000000c007') d), '%00000000-0000-7000-8000-00000000a007%',
  'domänregistret innehåller inga rollperson-id');
reset role;

-- ---------- Personas och misstankar ----------
create temp table al (id uuid);
insert into al select public.create_alias('00000000-0000-7000-8000-00000000a007', 'Ellen Söder', 'en kvinna i hatt', null, 'base', 0::smallint);
select public.switch_persona('00000000-0000-7000-8000-00000000a007', (select id from al));
create temp table sc (id uuid);
insert into sc select public.join_scene('00000000-0000-7000-8000-00000000b007', '00000000-0000-7000-8000-0000000000f7');
select public.join_scene('00000000-0000-7000-8000-00000000a007', '00000000-0000-7000-8000-0000000000f7');
select is((select cover || ':' || same_face from public.pending_recognitions((select id from sc))
            where observer_character_id = '00000000-0000-7000-8000-00000000b007'), 'none:true',
  'T31: samma ansikte under ett nytt namn prövas');
select public.record_recognition((select id from sc), '00000000-0000-7000-8000-00000000b007', (select id from al),
  '00000000-0000-7000-8000-0000000a0007', true, false);
select is((select certainty from public.persona_link where observer_character_id = '00000000-0000-7000-8000-00000000b007'),
  'suspicion', 'ett igenkänt ansikte ger en misstanke, inte ett bekräftat samband');
select is((select count(*)::int from public.observation where template = 'recognition.face'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a007'), 0, 'A får ingen signal om det');
select is((select count(*)::int from public.pending_recognitions((select id from sc))), 0, 'samma par prövas inte två gånger');
select throws_ok($$select public.switch_persona('00000000-0000-7000-8000-00000000a007', null)$$, 'P0001', 'IN_SCENE',
  'man byter inte ansikte mitt i en scen');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
select is(jsonb_array_length(public.my_knowledge('00000000-0000-7000-8000-00000000b007') -> 'links'), 1, 'B ser sin misstanke');
select is((select count(*)::int from public.my_personas('00000000-0000-7000-8000-00000000a007')), 0, 'B ser inte A:s alias');
select is((select count(*)::int from public.persona_link), 1, 'B läser bara sina egna samband');
reset role;

-- ---------- Meddelanden och sökning ----------
insert into public.thread (chronicle_id, kind, name, clan) values
  ('00000000-0000-7000-8000-0000000000c7', 'clan', 'Klanen Brujah', 'brujah'),
  ('00000000-0000-7000-8000-0000000000c7', 'clan', 'Klanen Toreador', 'toreador');
create temp table th (id uuid);
grant select on th to authenticated;
insert into th select public.create_coterie('00000000-0000-7000-8000-00000000a007', 'Skiftet');
select public.invite_to_thread('00000000-0000-7000-8000-00000000a007', (select id from th), '00000000-0000-7000-8000-0000000b0007');
select public.answer_thread('00000000-0000-7000-8000-00000000b007', (select id from th), 'accept');
select public.post_thread('00000000-0000-7000-8000-00000000a007', (select id from th), 'Vi ses vid varvet efter midnatt.');
select is((select count(*)::int from public.observation where template = 'thread.post'
            and recipient_character_id = '00000000-0000-7000-8000-00000000b007'), 1, 'B får besked om inlägget');
select public.post_board('00000000-0000-7000-8000-00000000b007', '00000000-0000-7000-8000-0000000000f7', 'Söker sällskap till Elysium.');
select public.post_ooc('00000000-0000-0000-0000-0000000000a7', 'allmant', 'Hej alla!');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
select is((select author from public.thread_posts('00000000-0000-7000-8000-00000000b007', (select id from th))), 'en kvinna i hatt',
  'avsändaren visas som läsaren känner henne: aliasets beskrivning, inte namnet');
select is((select count(*)::int from public.search_mine('00000000-0000-7000-8000-00000000b007', 'varvet')), 1,
  'sökningen hittar inlägget');
select is((select signum from public.ooc_feed('allmant')), 'nattugglan', 'OOC visar signum, aldrig rollpersonens namn');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c7';
select is((select count(*)::int from public.thread_posts('00000000-0000-7000-8000-00000000c007', (select id from th))), 0,
  'C läser inte kotteriets tråd');
select is((select count(*)::int from public.search_mine('00000000-0000-7000-8000-00000000c007', 'varvet')), 0,
  'och hittar det inte i sökningen');
select is((select count(*)::int from public.my_threads('00000000-0000-7000-8000-00000000c007') where kind = 'clan'), 1,
  'C ser bara sin egen klans tråd');
select unalike((select json_agg(b)::text from public.board('00000000-0000-7000-8000-00000000c007',
  '00000000-0000-7000-8000-0000000000f7') b), '%00000000-0000-7000-8000-00000000b007%', 'anslagstavlan innehåller inga rollperson-id');
select throws_ok('select * from public.thread_post', '42501', null, 'trådarna är stängda');
reset role;

-- ---------- Möten, referat och sanktioner ----------
create temp table mt (j jsonb);
grant select on mt to authenticated;
insert into mt select public.create_meeting('00000000-0000-7000-8000-00000000b007', 'Möte på taket', '', null,
  'Taket över garaget', 'Vinden tar i.', now(), 2, 'invite', array['00000000-0000-7000-8000-0000000a0007'::uuid]);
select throws_ok($$select public.join_scene('00000000-0000-7000-8000-00000000c007', (select (j ->> 'place_id')::uuid from mt))$$,
  'P0002', 'NOT_FOUND', 'ett privat möte finns inte för den som inte är bjuden');
select ok(public.can_enter_place('00000000-0000-7000-8000-00000000a007', (select (j ->> 'place_id')::uuid from mt)),
  'gästen får gå in');
select ok(public.write_summary('00000000-0000-7000-8000-00000000b007', (select id from sc),
  'Vi pratade om varvet och om filmen.') is not null, 'B skriver ett referat');
select is((select count(*)::int from public.observation where template = 'scene.summary'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c007'), 0, 'referatet når bara dem som var med');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c7';
select is((select count(*)::int from public.place where id = (select (j ->> 'place_id')::uuid from mt)), 0,
  'mötesplatsen syns inte på kartan för obehöriga');
reset role;
insert into public.sanction (account_id, kind, reason, until, created_by)
values ('00000000-0000-0000-0000-0000000000c7', 'suspension', 'Trakasserier.', now() + interval '3 days',
        '00000000-0000-0000-0000-0000000000a7');
select ok(public.account_blocked('00000000-0000-0000-0000-0000000000c7') > now(), 'en avstängning gäller');
select is(public.account_blocked('00000000-0000-0000-0000-0000000000a7'), null, 'andra konton påverkas inte');

select * from finish();
rollback;
