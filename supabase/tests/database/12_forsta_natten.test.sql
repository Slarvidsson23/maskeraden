-- Första natten i Vinterhamn: en avbruten story kan börjas om, och en tråd kan sätta igång ett planerat scenario.
begin;
select plan(9);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000cc', 'test12', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000002aa', '00000000-0000-7000-8000-0000000000cc', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000012aa', 'a12@example.com'),
  ('00000000-0000-0000-0000-0000000012bb', 'b12@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a012', '00000000-0000-7000-8000-0000000000cc', '00000000-0000-0000-0000-0000000012aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b012', '00000000-0000-7000-8000-0000000000cc', '00000000-0000-0000-0000-0000000012bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a012'), ('00000000-0000-7000-8000-00000000b012');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0012', '00000000-0000-7000-8000-00000000a012', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0012', '00000000-0000-7000-8000-00000000b012', 'Bo', 'en man', true);
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary, max_chapters)
values ('00000000-0000-7000-8000-0000000c4012', '00000000-0000-7000-8000-0000000000cc', 'kaj4', 'Kaj 4', 'p', 'q', 'main',
        'planned', true, 'Något har hänt vid kaj 4.', 4);
insert into public.scenario_hook (scenario_id, phase, target_kind, target_value, from_label, body) values
  ('00000000-0000-7000-8000-0000000c4012', 1, 'all', '', 'En okänd avsändare', 'Någon vill att du ska ha sett filmen.');

-- ---------- En avbruten story kan börjas om ----------
select public.touch_night('00000000-0000-7000-8000-00000000a012');
select lives_ok($$select public.start_story('00000000-0000-7000-8000-00000000a012', 'fn-nadja', 1, 'start', 1, 'once')$$,
  'Ada börjar tråden');
update public.story_run set status = 'abandoned', ended_at = now()
 where character_id = '00000000-0000-7000-8000-00000000a012' and status = 'active';
select lives_ok($$select public.start_story('00000000-0000-7000-8000-00000000a012', 'fn-nadja', 1, 'start', 1, 'once')$$,
  'en story som hon gick ifrån kan börjas om');
update public.story_run set status = 'done', ended_at = now()
 where character_id = '00000000-0000-7000-8000-00000000a012' and status = 'active';
select throws_ok($$select public.start_story('00000000-0000-7000-8000-00000000a012', 'fn-nadja', 1, 'start', 1, 'once')$$,
  null, null, 'men en avslutad story upplevs en gång');

-- ---------- Tråden sätter igång kaj 4 ----------
select public.apply_story_effects('00000000-0000-7000-8000-00000000a012',
  '[{"type":"scenario_start","scenario":"kaj4"},{"type":"contribution","scenario":"kaj4","note":"Mötte sheriffen."}]',
  'kajerna', 12, 'Hamnens hund', 'fn-hamnens-hund');
select is((select status from public.scenario where id = '00000000-0000-7000-8000-0000000c4012'), 'active',
  'ett planerat scenario startar när tråden når dit');
select is((select count(*)::int from public.observation where template = 'scenario.hook'
            and params ->> 'body' = 'Någon vill att du ska ha sett filmen.'), 2, 'och krokarna når alla spelare');
select is((select count(*)::int from public.scenario_contribution
            where scenario_id = '00000000-0000-7000-8000-0000000c4012'), 1, 'den som kom dit har bidragit');
select public.apply_story_effects('00000000-0000-7000-8000-00000000b012', '[{"type":"scenario_start","scenario":"kaj4"}]',
  'kajerna', 12, 'Hamnens hund', 'fn-hamnens-hund');
select is((select count(*)::int from public.observation where template = 'scenario.hook'), 2,
  'ett pågående scenario startas inte igen');
update public.scenario set status = 'epilogue' where id = '00000000-0000-7000-8000-0000000c4012';
select public.apply_story_effects('00000000-0000-7000-8000-00000000b012', '[{"type":"scenario_start","scenario":"kaj4"}]',
  'kajerna', 12, 'Hamnens hund', 'fn-hamnens-hund');
select is((select status from public.scenario where id = '00000000-0000-7000-8000-0000000c4012'), 'epilogue',
  'och ett avslutat scenario börjar inte om');

-- ---------- Läckagetester ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000012bb';
select throws_ok($$select public.apply_story_effects('00000000-0000-7000-8000-00000000b012',
  '[{"type":"scenario_start","scenario":"kaj4"}]', 'kajerna', 12, 'x', 'x')$$, '42501', null,
  'klienten kan inte själv sätta igång ett scenario');
reset role;

select * from finish();
rollback;
