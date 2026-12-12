-- Rykte, epitet och föreståndarna (12 december): handlingarna loggas, epiteten sparas, och föreståndarens mått
-- ändras bara genom spelservern. Ingen annan spelare läser rollens handlingar eller epitet.
begin;
select plan(15);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e6', 'test66', 'Test');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000006d1', '00000000-0000-7000-8000-0000000000e6', 'hamnen', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left) values
  ('00000000-0000-7000-8000-0000000006a1', '00000000-0000-7000-8000-0000000006d1', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000066aa', 'a66@example.com'),
  ('00000000-0000-0000-0000-0000000066bb', 'b66@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a066', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000066aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b066', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000066bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a066'), ('00000000-0000-7000-8000-00000000b066');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0066', '00000000-0000-7000-8000-00000000a066', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0066', '00000000-0000-7000-8000-00000000b066', 'Bo', 'en man', true);
insert into public.business (id, chronicle_id, slug, area_id, kind, level, name, owner_character_id, owner_persona_id)
values ('00000000-0000-7000-8000-0000000006b1', '00000000-0000-7000-8000-0000000000e6', 'kafe-sundet',
        '00000000-0000-7000-8000-0000000006a1', 'nightlife', 2, 'Kafé Sundet',
        '00000000-0000-7000-8000-00000000a066', '00000000-0000-7000-8000-0000000a0066');
select public.purse_add('00000000-0000-7000-8000-00000000a066', null, 'start', 500, 0, null, 0, 'start');

-- En handling ur en berättelse hamnar i loggen.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a066'::uuid,
  '[{"type":"deed","deed":"holl-ord","circles":["hovet"]}]', null, 12, 'Kapitlet', 'kap-ordet');
select is((select deed from public.deed_log where character_id = '00000000-0000-7000-8000-00000000a066'), 'holl-ord',
          'handlingen loggas');
select is((select circles from public.deed_log where character_id = '00000000-0000-7000-8000-00000000a066'),
          array['hovet'], 'med kretsen');

-- Epitetet sparas, och ett hovepitet som har fäst blir personans.
select public.epithet_save('00000000-0000-7000-8000-00000000a066',
  '[{"id":"haller-ord","state":"fast","since":"2026-12-12","reinforced":"2026-12-12"}]',
  '[{"kind":"fast","epithet":"haller-ord","text":"Harpyorna kallar dig ”Den som håller sitt ord”."}]',
  'Den som håller sitt ord', null);
select is((select state from public.epithet_record where character_id = '00000000-0000-7000-8000-00000000a066'), 'fast',
          'epitetet har fäst');
select is((select epithet from public.persona where id = '00000000-0000-7000-8000-0000000a0066'),
          'Den som håller sitt ord', 'och står vid personan');
select public.epithet_save('00000000-0000-7000-8000-00000000a066',
  '[{"id":"haller-ord","state":"blekt","since":"2026-12-20","reinforced":"2026-12-12"}]', '[]', null,
  'Den som håller sitt ord');
select is((select epithet from public.persona where id = '00000000-0000-7000-8000-0000000a0066'), null,
          'ett blekt epitet tas bort från personan');

-- Föreståndaren: lönen höjs en gång per kapitel och kostar 1 K.
select public.business_keeper_act('00000000-0000-7000-8000-00000000a066', 'kafe-sundet', 'hoj-lonen', 4, 2, 0, 'vet-inte',
                                  'generos-mot-folket');
select is((select keeper_loyalty from public.business where id = '00000000-0000-7000-8000-0000000006b1'), 4::smallint,
          'lojaliteten steg');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a066'), 400,
          'lönen kostade 1 K');
select throws_ok($$select public.business_keeper_act('00000000-0000-7000-8000-00000000a066', 'kafe-sundet', 'hoj-lonen',
                                                     5, 3, 0, 'vet-inte', null)$$,
                 'P0001', 'ALREADY_CHAPTER', 'en gång per kapitel');
select throws_ok($$select public.business_keeper_act('00000000-0000-7000-8000-00000000b066', 'kafe-sundet', 'hota',
                                                     1, 0, 2, 'vet-inte', 'pressade')$$,
                 'P0001', 'NOT_OWNER', 'bara ägaren');

-- Kapitelskiftet: en föreståndare som pratar gör rörelsen synligare, en gång per kapitel.
select public.business_keeper_react('00000000-0000-7000-8000-00000000a066', 'kafe-sundet', 'pratar', 'Det pratas.', null);
select public.business_keeper_react('00000000-0000-7000-8000-00000000a066', 'kafe-sundet', 'pratar', 'Det pratas.', null);
select is((select visibility from public.business where id = '00000000-0000-7000-8000-0000000006b1'), 1::smallint,
          'synligheten steg en gång');

-- Läckage: den andra spelaren ser inget av Adas handlingar eller epitet, och ingen klient skriver.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000066bb';
select is((select count(*)::int from public.deed_log), 0, 'Bo läser inte Adas handlingar');
select is((select count(*)::int from public.epithet_record), 0, 'eller hennes epitet');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000066aa';
select is((select count(*)::int from public.deed_log), 2, 'Ada läser sina, också lönehöjningen');
select throws_ok($$insert into public.deed_log (character_id, deed, night)
                   values ('00000000-0000-7000-8000-00000000a066', 'holl-ord', '2026-12-12')$$,
                 '42501', null, 'klienten skriver inte handlingar');
select throws_ok($$select public.business_keeper_act('00000000-0000-7000-8000-00000000a066', 'kafe-sundet', 'tala',
                                                     5, 5, 0, 'vet', null)$$,
                 '42501', null, 'klienten sätter inte föreståndarens mått');

select * from finish();
rollback;
