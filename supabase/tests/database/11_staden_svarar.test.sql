-- Staden svarar: ringar på vattnet, vändpunkter och säsongsövergången. Med läckagetester.
begin;
select plan(45);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000cb', 'test11', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000001aa', '00000000-0000-7000-8000-0000000000cb', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000001da', '00000000-0000-7000-8000-0000000000cb', 'd', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-0000000001ea', '00000000-0000-7000-8000-0000000001da', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000011aa', 'a11@example.com'),
  ('00000000-0000-0000-0000-0000000011bb', 'b11@example.com'),
  ('00000000-0000-0000-0000-0000000011cc', 'c11@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a011', '00000000-0000-7000-8000-0000000000cb', '00000000-0000-0000-0000-0000000011aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b011', '00000000-0000-7000-8000-0000000000cb', '00000000-0000-0000-0000-0000000011bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c011', '00000000-0000-7000-8000-0000000000cb', '00000000-0000-0000-0000-0000000011cc', 'vampire', 'active', 'toreador', 11, 'recognized', false, 'neonate');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a011'), ('00000000-0000-7000-8000-00000000b011'), ('00000000-0000-7000-8000-00000000c011');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0011', '00000000-0000-7000-8000-00000000a011', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0011', '00000000-0000-7000-8000-00000000b011', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0011', '00000000-0000-7000-8000-00000000c011', 'Cleo', 'en ung kvinna', true);

insert into public.season (id, chronicle_id, number, title, public_summary, status, started_at) values
  ('00000000-0000-7000-8000-0000000005a1', '00000000-0000-7000-8000-0000000000cb', 1, 'Natten som saknas', 'Första.', 'active', now()),
  ('00000000-0000-7000-8000-0000000005a2', '00000000-0000-7000-8000-0000000000cb', 2, 'Staden till salu', 'Andra.', 'planned', null);
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary,
                             max_chapters, season_id, fallback_outcome)
values ('00000000-0000-7000-8000-0000000c4011', '00000000-0000-7000-8000-0000000000cb', 'kaj4', 'Kaj 4', 'p', 'q', 'main',
        'active', true, 's', 4, '00000000-0000-7000-8000-0000000005a1', 'nobody'),
       ('00000000-0000-7000-8000-0000000c5011', '00000000-0000-7000-8000-0000000000cb', 'nasta', 'Nästa', 'p', 'q', 'main',
        'planned', true, 's', 2, '00000000-0000-7000-8000-0000000005a2', null);
insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public) values
  ('00000000-0000-7000-8000-0000000c4011', 'kris', 'Kris', 6, 0, 0, true),
  ('00000000-0000-7000-8000-0000000c4011', 'sheriff', 'Sheriffen', 6, 3, 0, false);
insert into public.scenario_outcome (scenario_id, key, title, description, effects) values
  ('00000000-0000-7000-8000-0000000c4011', 'revoke', 'Mandatet dras in', 'Dras in.', '[]'),
  ('00000000-0000-7000-8000-0000000c4011', 'nobody', 'Ingen avgjorde', 'Viktor reste.', '[]');
insert into public.scenario_turn (scenario_id, key, clock_key, at, direction, title, public_text, effects) values
  ('00000000-0000-7000-8000-0000000c4011', 'oro', 'kris', 3, 'up', 'Filmen syns', 'Filmen går inte att tysta ner.',
   '[{"type":"phase","phase":2},{"type":"opening","key":"kaj4.forvaltare","from":"Tove","title":"Förvara filmen",
     "text":"Någon måste förvara filmen.","audience":"everyone","nights":7,"thanks":"Tack."}]'),
  ('00000000-0000-7000-8000-0000000c4011', 'svag', 'sheriff', 1, 'down', 'Sheriffen är svag', '',
   '[{"type":"propose","outcome":"revoke"}]');
insert into public.scenario_ripple (scenario_id, key, threshold, headline, body, area_slug, rumor_claim, rumor_teller,
                                    rumor_reach, effects, receipt) values
  ('00000000-0000-7000-8000-0000000c4011', 'kaj4.lea', 2, 'Nattarbetare: jag såg henne resa sig', 'Två källor.',
   'kajerna', 'Fler har sett filmen.', 'en bartender', 5, '[{"type":"clock","key":"kris","by":1}]',
   'Lea fick sin andra källa.');
insert into public.scenario_hook (scenario_id, phase, target_kind, target_value, from_label, body, legacy_when) values
  ('00000000-0000-7000-8000-0000000c5011', 1, 'all', '', 'Härolden', 'Anbud tas emot.', null),
  ('00000000-0000-7000-8000-0000000c5011', 1, 'all', '', 'Ruth', 'Jag har en akt.', 'kaj4:revoke'),
  ('00000000-0000-7000-8000-0000000c5011', 1, 'all', '', 'Lea', 'Viktor ringde från färjan.', 'kaj4:nobody');

create function pg_temp.fx(c text, e jsonb) returns jsonb language sql as $$
  select public.apply_story_effects(c::uuid, e, 'kajerna', 12, 'Två källor', 'tva-kallor');
$$;

-- ---------- 4. Ringar på vattnet ----------
select pg_temp.fx('00000000-0000-7000-8000-00000000a011',
  '[{"type":"ripple","scenario":"kaj4","key":"kaj4.lea","note":"Bekräftade."},
    {"type":"contribution","scenario":"kaj4","note":"Talade med Lea."}]');
select pg_temp.fx('00000000-0000-7000-8000-00000000a011', '[{"type":"ripple","scenario":"kaj4","key":"kaj4.lea"}]');
select is((select count(*)::int from public.ripple_mark), 1, 'samma roll räknas en gång');
select is(public.run_ripples(), 0, 'en ring under tröskeln syns inte i staden');
select is((select count(*)::int from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000cb'), 0,
  'ingen nyhet ännu');
select pg_temp.fx('00000000-0000-7000-8000-00000000b011', '[{"type":"ripple","scenario":"kaj4","key":"kaj4.lea"}]');
select is((select count(*)::int from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000cb'), 0,
  'inte heller i samma ögonblick som tröskeln nås');
select is(public.run_ripples(), 1, 'vid nattbytet når ringen staden');
select is((select headline from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000cb'),
  'Nattarbetare: jag såg henne resa sig', 'som en nyhet');
select unalike((select truth::text from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000cb'),
  '%00000000-0000-7000-8000-00000000a011%', 'nyhetens sanning nämner inte vem som låg bakom');
select is((select count(*)::int from public.observation where template = 'receipt' and params ->> 'text' = 'Lea fick sin andra källa.'
            and recipient_character_id in ('00000000-0000-7000-8000-00000000a011', '00000000-0000-7000-8000-00000000b011')), 2,
  'de som bidrog får var sitt kvitto');
select is((select count(*)::int from public.rumor_hearing where character_id = '00000000-0000-7000-8000-00000000c011'), 1,
  'ryktet når den som inte var med');
select is((select count(*)::int from public.rumor_hearing where character_id in
            ('00000000-0000-7000-8000-00000000a011', '00000000-0000-7000-8000-00000000b011')), 0,
  'men inte dem som redan vet');
select is((select value::int from public.scenario_clock where key = 'kris'
            and scenario_id = '00000000-0000-7000-8000-0000000c4011'), 1, 'ringens följd flyttar klockan');
select is(public.run_ripples(), 0, 'en ring når staden en gång');
select pg_temp.fx('00000000-0000-7000-8000-00000000c011', '[{"type":"ripple","scenario":"kaj4","key":"kaj4.lea"}]');
select is((select count(*)::int from public.ripple_mark), 2, 'en ring som redan nått staden tar inte emot fler');

-- ---------- 5. Vändpunkter ----------
select public.apply_world_effects('00000000-0000-7000-8000-0000000c4011', '[{"type":"clock","key":"kris","by":2}]', 'Test');
select isnt((select fired_at from public.scenario_turn where key = 'oro' and scenario_id = '00000000-0000-7000-8000-0000000c4011'), null, 'klockan passerar vändpunkten');
select is((select phase::int from public.scenario where id = '00000000-0000-7000-8000-0000000c4011'), 2,
  'vändpunkten för scenariot till nästa fas');
select is((select count(*)::int from public.opening_recipient r join public.opening o on o.id = r.opening_id
            where o.key = 'kaj4.forvaltare'), 3, 'och öppnar en möjlighet för alla spelare');
select is((select count(*)::int from public.observation where template = 'scenario.turn'
            and params ->> 'text' = 'Filmen går inte att tysta ner.'), 3, 'alla får veta vad som hände');
select public.apply_world_effects('00000000-0000-7000-8000-0000000c4011', '[{"type":"clock","key":"kris","by":-1}]', 'Test');
select public.apply_world_effects('00000000-0000-7000-8000-0000000c4011', '[{"type":"clock","key":"kris","by":1}]', 'Test');
select is((select count(*)::int from public.observation where template = 'scenario.turn'), 3,
  'en vändpunkt inträffar en gång');
select is((select end_proposal from public.scenario where id = '00000000-0000-7000-8000-0000000c4011'), null,
  'inget förslag ännu');
select pg_temp.fx('00000000-0000-7000-8000-00000000a011', '[{"type":"clock","scenario":"kaj4","key":"sheriff","by":-1}]');
select is((select fired_at from public.scenario_turn where key = 'svag' and scenario_id = '00000000-0000-7000-8000-0000000c4011'), null, 'en story flyttar högst ett steg');
select pg_temp.fx('00000000-0000-7000-8000-00000000b011', '[{"type":"clock","scenario":"kaj4","key":"sheriff","by":-1}]');
select is((select end_proposal from public.scenario where id = '00000000-0000-7000-8000-0000000c4011'), 'outcome:revoke',
  'en dold vändpunkt nedåt lägger ett förslag hos spelledningen');
select is((select count(*)::int from public.observation where template = 'scenario.turn'), 3,
  'utan att spelarna får veta något');
select is((select count(*)::int from public.mandate where revoked_at is not null), 0, 'och avgör ingenting själv');
select throws_ok($$insert into public.scenario_turn (scenario_id, key, clock_key, at, title, effects)
  values ('00000000-0000-7000-8000-0000000c4011', 'dom', 'kris', 6, 'Dom', '[{"type":"revoke_mandate","office":"sheriff"}]')$$,
  '23514', null, 'en vändpunkt kan inte dra in ett mandat');
select ok((public.story_world('00000000-0000-7000-8000-00000000a011') -> 'scenarios' -> 'kaj4' -> 'turns') ? 'oro',
  'storymotorn ser vilka vändpunkter som inträffat');

-- ---------- 6. Säsonger ----------
select throws_ok($$select public.close_season('00000000-0000-7000-8000-0000000000cb', '')$$, 'P0001', null,
  'en säsong avslutas inte utan epilog');
select is(public.close_season('00000000-0000-7000-8000-0000000000cb', 'Hamnen tystnade, men ingen glömde.'),
  '{"closed": 1, "opened": 2, "fallback": 1, "started": 1}'::jsonb, 'säsongen avslutas och nästa börjar');
select is((select o.key from public.scenario s join public.scenario_outcome o on o.id = s.outcome_id
            where s.id = '00000000-0000-7000-8000-0000000c4011'), 'nobody', 'en obesvarad fråga får sitt förberedda utfall');
select is((select status from public.season where id = '00000000-0000-7000-8000-0000000005a1'), 'closed', 'säsong I är avslutad');
select ok((select legacy -> 'outcomes' ? 'kaj4:nobody' and legacy -> 'turns' ? 'kaj4:turn:oro'
                  and legacy -> 'ripples' ? 'kaj4:ripple:kaj4.lea'
             from public.season where id = '00000000-0000-7000-8000-0000000005a1'), 'arvet sparar utfall, vändpunkter och ringar');
select is((select params -> 'mine' from public.observation where template = 'season.closed'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a011'), '["Kaj 4"]'::jsonb,
  'epilogen påminner Ada om vad hon bidrog till');
select is((select params -> 'mine' from public.observation where template = 'season.closed'
            and recipient_character_id = '00000000-0000-7000-8000-00000000c011'), '[]'::jsonb, 'och Cleo om att hon inte gjorde det');
select is((select status from public.season where id = '00000000-0000-7000-8000-0000000005a2'), 'active', 'säsong II pågår');
select is((select status from public.scenario where id = '00000000-0000-7000-8000-0000000c5011'), 'active',
  'och dess huvudscenario har startat');
select is((select count(*)::int from public.observation where template = 'scenario.hook'
            and recipient_character_id = '00000000-0000-7000-8000-00000000a011'
            and params ->> 'body' in ('Anbud tas emot.', 'Viktor ringde från färjan.')), 2,
  'krokarna som hör till arvet skickas');
select is((select count(*)::int from public.observation where template = 'scenario.hook' and params ->> 'body' = 'Jag har en akt.'), 0,
  'men inte de som hör till ett annat utfall');
select is((public.story_world('00000000-0000-7000-8000-00000000a011') -> 'season' ->> 'number')::int, 2,
  'storymotorn vet vilken säsong det är');
select ok((public.story_world('00000000-0000-7000-8000-00000000a011') -> 'season' -> 'legacy') ? 'kaj4:nobody',
  'och vad som ärvdes');
select is(public.story_world('00000000-0000-7000-8000-00000000a011') -> 'scenarios' -> 'kaj4' ->> 'outcome', 'nobody',
  'berättelserna ser hur frågan avgjordes');

-- ---------- Läckagetester ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000011aa';
select is((select title from public.current_season('00000000-0000-7000-8000-00000000a011')), 'Staden till salu',
  'Ada ser vilken säsong det är');
select is((select count(*)::int from public.current_season('00000000-0000-7000-8000-00000000b011')), 0,
  'men inte genom Bos rollperson');
select throws_ok($$select * from public.season$$, '42501', null, 'säsongens arv läses inte direkt');
select throws_ok($$select * from public.scenario_turn$$, '42501', null, 'eller vändpunkterna');
select throws_ok($$select * from public.ripple_mark$$, '42501', null, 'eller vem som bidragit till en ring');
select throws_ok($$select public.legacy_keys('00000000-0000-7000-8000-0000000000cb')$$, '42501', null,
  'eller arvet via en funktion');
reset role;

select * from finish();
rollback;
