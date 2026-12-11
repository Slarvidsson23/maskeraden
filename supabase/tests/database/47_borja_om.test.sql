-- Börja om, gäster och klanens försprång: bara spelservern sätter dem, och den avslutade rollpersonen spelas inte mer.
begin;
select plan(10);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000047aa', 'a47@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a047', id, '00000000-0000-0000-0000-0000000047aa', 'vampire', 'active', 'brujah', 13,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a047', 'Sanna Brink', 'en kvinna i arbetsjacka', true);

select public.start_character('00000000-0000-7000-8000-00000000a047', 'kvinna',
  '[{"npc": "ruth", "attitude": 1, "trust": 1, "belief": "rak", "note": "Har sett dig på kajerna.", "mark": "känner sedan förut"}]',
  '[{"key": "klan.brujah.skiftet", "title": "Skiftet", "text": "Tre skift utan lön."}]',
  '[{"npc": "bo-vik", "field": "routine", "body": "Kaj 4 från tolv till två."}]');
select is((select gender from public.character where id = '00000000-0000-7000-8000-00000000a047'), 'kvinna', 'könet sparas');
-- Fjärde omtestet: den som kände rollen innan minns det.
select ok((select 'känner sedan förut' = any(m.marks) from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'ruth' and m.character_id = '00000000-0000-7000-8000-00000000a047'),
          'den som kände rollen innan har minnet känner sedan förut');
select is((select attitude::int + trust::int from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'ruth' and m.character_id = '00000000-0000-7000-8000-00000000a047'), 2,
          'Ruth känner henne redan och litar lite på henne');
select is((select count(*)::int from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000a047'), 1,
          'hon vet något från början');
select is((select count(*)::int from public.npc_dossier_fact where character_id = '00000000-0000-7000-8000-00000000a047'), 1,
          'och har en rad i Bo Viks akt');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000047aa';
select throws_ok($$ select public.retire_character('00000000-0000-7000-8000-00000000a047') $$, '42501', null,
                 'bara spelservern avslutar en rollperson');
select throws_ok($$ select public.guests_last_hour() $$, '42501', null, 'och räknar gäster');
select throws_ok($$ select public.mark_guest('00000000-0000-0000-0000-0000000047aa', 'Gäst-x') $$, '42501', null,
                 'och gör ett konto till gäst');
reset role;

select public.retire_character('00000000-0000-7000-8000-00000000a047');
select is((select status from public.character where id = '00000000-0000-7000-8000-00000000a047'), 'retired',
          'hon avslutas när spelaren börjar om');
select throws_ok($$ select public.retire_character('00000000-0000-7000-8000-00000000a047') $$, 'P0001', 'SOLO',
                 'en avslutad rollperson kan inte avslutas igen');

select * from finish();
rollback;
