-- Personakterna: rollen ser bara det hon själv har tagit reda på, och bara om bifigurer hon har mött. Hemligheter
-- går att pressa eller sälja en gång, och den som förråds slår tillbaka när rollen vilar.
begin;
select plan(16);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000042aa', 'a42@example.com'),
  ('00000000-0000-0000-0000-0000000042bb', 'b42@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a042', id, '00000000-0000-0000-0000-0000000042aa', 'vampire', 'active', 'ventrue', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a042', 'Vera', 'en kvinna i grått', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a042', 8, 5, 5);
select public.touch_night('00000000-0000-7000-8000-00000000a042');

select throws_ok($$ select public.dossier_learn('00000000-0000-7000-8000-00000000a042', 'bo-vik', 1, 'home', '',
                                                'Ett radhus.', null, null) $$,
  'P0001', 'NOT_FOUND', 'ingen akt om någon hon inte har mött');

-- Hon möter Bo Vik i en berättelse: han litar lite mer på henne och tror att hon håller ord.
select public.relate('00000000-0000-7000-8000-00000000a042', 'bo-vik', 1, 'håller ord', 'Hon lovade och höll det.');
select is((public.story_world('00000000-0000-7000-8000-00000000a042') -> 'npc' -> 'bo-vik' ->> 'trust')::int, 1,
          'berättelserna ser förtroendet');
select is(public.story_world('00000000-0000-7000-8000-00000000a042') -> 'npc' -> 'bo-vik' -> 'beliefs',
          '["håller ord"]'::jsonb, 'och vad han tror');
select public.relate('00000000-0000-7000-8000-00000000a042', 'bo-vik', 5, '-håller ord', null);
select is((select trust::int from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'bo-vik' and m.character_id = '00000000-0000-7000-8000-00000000a042'), 3,
          'förtroendet stannar vid tre');
select is((select cardinality(beliefs) from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'bo-vik' and m.character_id = '00000000-0000-7000-8000-00000000a042'), 0,
          'och det han trodde kan tas tillbaka');

select lives_ok($$ select public.dossier_learn('00000000-0000-7000-8000-00000000a042', 'bo-vik', 1, 'secret', 'bo.kortet',
                                              'Bo lånade ut sitt passerkort.', 2, 'berättar') $$,
  'hon skuggar honom och får veta något');
select throws_ok($$ select public.dossier_learn('00000000-0000-7000-8000-00000000a042', 'bo-vik', 1, 'home', '',
                                                'Ett radhus.', null, null) $$,
  'P0001', 'ALREADY_TONIGHT', 'en gång per bifigur och natt');
select is((public.dossier_known('00000000-0000-7000-8000-00000000a042', 'bo-vik') -> 'secrets' ->> 'bo.kortet'), '',
          'spelservern ser att hemligheten är oanvänd');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000042aa';
select is(public.my_dossiers('00000000-0000-7000-8000-00000000a042') -> 0 -> 'facts' -> 0 ->> 'body',
          'Bo lånade ut sitt passerkort.', 'Vera läser sin akt');
select throws_ok($$ select * from public.npc_dossier_fact $$, '42501', null, 'men inte tabellen direkt');
select throws_ok($$ select public.dossier_known('00000000-0000-7000-8000-00000000a042', 'bo-vik') $$, '42501', null,
                 'eller spelserverns uppslag');
select throws_ok($$ select public.npc_press('00000000-0000-7000-8000-00000000a042', 'bo-vik', 'bo.kortet', true, false, 0, null) $$,
                 '42501', null, 'och hon kan inte bokföra en påtryckning själv');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000042bb';
select is(public.my_dossiers('00000000-0000-7000-8000-00000000a042'), '[]'::jsonb, 'en annan spelare ser ingen akt');
reset role;

-- Hon pressar honom. Han berättar vem han lånade ut kortet till, och minns att hon är en utpressare.
select public.npc_press('00000000-0000-7000-8000-00000000a042', 'bo-vik', 'bo.kortet', true, true, 0,
                        '{"key": "akt.bo.handskarna", "title": "Mannen", "text": "Han bor på hotellet."}');
select is((select count(*)::int from public.knowledge_item
            where character_id = '00000000-0000-7000-8000-00000000a042' and key = 'akt.bo.handskarna'), 1,
          'det han berättar blir hennes kunskap');
select throws_ok($$ select public.npc_sell_secret('00000000-0000-7000-8000-00000000a042', 'bo-vik', 'bo.kortet', 2) $$,
  'P0001', 'NOT_FOUND', 'en hemlighet används en gång');

-- Han slår tillbaka när hon vilar.
update public.purse set capital = 500 where character_id = '00000000-0000-7000-8000-00000000a042';
insert into public.purse (character_id, capital) values ('00000000-0000-7000-8000-00000000a042', 500)
on conflict (character_id) do nothing;
select public.rest('00000000-0000-7000-8000-00000000a042');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a042'), 300,
          'Bo slår tillbaka medan hon sover, och det kostar henne två K');

select * from finish();
rollback;
