-- Startdata för lokal utveckling och förhandsmiljöer: Vinterhamn, första kapitlet och tre platser.
-- Inga spelare eller rollpersoner: de skapas genom registrering.
--
-- Startdatan är också mallen för varje spelares egen stad (build_world): driftsättningen sparar den här filen, och
-- en ny stad byggs genom att köra den med id-prefixet 01938000-0000-7000-8000- och slugen 'vinterhamn' utbytta. Allt
-- här ska därför höra till krönikan 01938000-0000-7000-8000-000000000001, och varje uppslag på slug ska avgränsas
-- till den.

insert into public.chronicle (id, slug, name)
values ('01938000-0000-7000-8000-000000000001', 'vinterhamn', 'Vinterhamn')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8000-000000000101',
  '01938000-0000-7000-8000-000000000001',
  1, 'Isläggning',
  '2026-12-06 20:00 Europe/Stockholm', '2026-12-13 20:00 Europe/Stockholm'
)
on conflict do nothing;

insert into public.place (chronicle_id, slug, name, kind, is_elysium, mood, rules) values
  ('01938000-0000-7000-8000-000000000001', 'stadsmuseet', 'Stadsmuseet', 'elysium', true,
   'Marmorn håller kvar kylan från dagen.',
   '{"fredat": true, "jakt": false, "tilltrade": "alla"}'),
  ('01938000-0000-7000-8000-000000000001', 'sista-skiftet', 'Sista Skiftet', 'club', false,
   'Basen går genom golvet.',
   '{"fredat": false, "jakt": "begränsad", "tilltrade": "alla"}'),
  ('01938000-0000-7000-8000-000000000001', 'kaj-4', 'Kaj 4', 'permanent', false,
   'Ljuskäglorna når inte vattnet.',
   '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}')
on conflict do nothing;

-- Stadsdelar och områden. Minst två allmänningar, så att nya spelare alltid har blod.
insert into public.district (id, chronicle_id, slug, name, description) values
  ('01938000-0000-7000-8000-000000000201', '01938000-0000-7000-8000-000000000001', 'innerstaden', 'Innerstaden',
   'Gamla stan, museerna och nöjeskvarteren söder om ån.'),
  ('01938000-0000-7000-8000-000000000202', '01938000-0000-7000-8000-000000000001', 'hamnen', 'Hamnen',
   'Kajer, magasin och färjeläget.')
on conflict (chronicle_id, slug) do nothing;

insert into public.area (district_id, slug, name, description, status, hunt_difficulty, hunt_capacity, capacity_left)
values
  ('01938000-0000-7000-8000-000000000201', 'gamla-stan', 'Gamla stan',
   'Kullersten, ambassader och Stadsmuseet. Elysium: här jagar ingen.', 'elysium', 7, 0, 0),
  ('01938000-0000-7000-8000-000000000201', 'soderport', 'Söderport',
   'Barer, klubbar och nattbussar. En allmänning för alla erkända invånare.', 'commons', 6, 24, 24),
  ('01938000-0000-7000-8000-000000000201', 'centralstationen', 'Centralstationen',
   'Resande, väntande och de som inte har någonstans att ta vägen. En allmänning.', 'commons', 5, 18, 18),
  ('01938000-0000-7000-8000-000000000202', 'kajerna', 'Kajerna',
   'Tomma lastkajer och nattskift. Ingen har domän här än, men någon kan ha anspråk.', 'vacant', 7, 14, 14)
on conflict (district_id, slug) do nothing;

update public.place p set area_id = a.id
  from (values ('stadsmuseet', 'gamla-stan'), ('sista-skiftet', 'soderport'), ('kaj-4', 'kajerna')) v(place, area)
  join public.area a on a.slug = v.area
  join public.district d on d.id = a.district_id and d.chronicle_id = '01938000-0000-7000-8000-000000000001'
 where p.slug = v.place and p.chronicle_id = '01938000-0000-7000-8000-000000000001' and p.area_id is null;

-- Hovet: ämbeten. Fursten, seneschalen och sheriffen är bifigurer tills spelare tar över.
insert into public.office (chronicle_id, kind, name, piece, scope_clan, sort) values
  ('01938000-0000-7000-8000-000000000001', 'prince', 'Furste', '♔', null, 10),
  ('01938000-0000-7000-8000-000000000001', 'seneschal', 'Seneschal', '♕', null, 20),
  -- Fyra harpyor (Björn, 12 december). Platsen på brädet skiljer dem åt.
  ('01938000-0000-7000-8000-000000000001', 'harpy', 'Harpya', '♗', null, 30),
  ('01938000-0000-7000-8000-000000000001', 'harpy', 'Harpya', '♗', null, 31),
  ('01938000-0000-7000-8000-000000000001', 'harpy', 'Harpya', '♗', null, 32),
  ('01938000-0000-7000-8000-000000000001', 'harpy', 'Harpya', '♗', null, 33),
  ('01938000-0000-7000-8000-000000000001', 'sheriff', 'Sheriff', '♘', null, 40),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Brujah', '♖', 'brujah', 50),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Nosferatu', '♖', 'nosferatu', 60),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Toreador', '♖', 'toreador', 70),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Ventrue', '♖', 'ventrue', 80),
  ('01938000-0000-7000-8000-000000000001', 'herald', 'Härold', '♙', null, 90)
on conflict do nothing;

insert into public.character (id, chronicle_id, account_id, is_npc, kind, status, true_clan, true_sect, true_generation,
                              age_tier, court_standing) values
  ('01938000-0000-7000-8000-000000000301', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'ventrue', 'camarilla', 7, 'elder', 'recognized'),
  ('01938000-0000-7000-8000-000000000302', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'toreador', 'camarilla', 9, 'ancilla', 'recognized'),
  ('01938000-0000-7000-8000-000000000303', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'brujah', 'camarilla', 10, 'ancilla', 'recognized')
on conflict (id) do nothing;

insert into public.character_sheet (character_id, attributes, abilities, disciplines, virtues, humanity,
                                    willpower_perm, willpower_cur, blood_cur, nature, demeanor) values
  ('01938000-0000-7000-8000-000000000301',
   '{"strength":2,"dexterity":2,"stamina":3,"charisma":4,"manipulation":5,"appearance":3,"perception":4,"intelligence":4,"wits":4}',
   '{"leadership":5,"intimidation":4,"politics":5,"etiquette":4,"subterfuge":4,"awareness":3}',
   '{"dominate":5,"presence":4,"fortitude":3,"auspex":2}',
   '{"conscience":3,"self_control":5,"courage":4}', 6, 9, 9, 18, 'Autocrat', 'Traditionalist'),
  ('01938000-0000-7000-8000-000000000302',
   '{"strength":2,"dexterity":3,"stamina":2,"charisma":4,"manipulation":4,"appearance":4,"perception":3,"intelligence":3,"wits":4}',
   '{"etiquette":5,"empathy":3,"politics":3,"subterfuge":3,"expression":3,"awareness":2}',
   '{"auspex":3,"presence":3,"celerity":1}',
   '{"conscience":3,"self_control":4,"courage":3}', 7, 7, 7, 12, 'Director', 'Conformist'),
  ('01938000-0000-7000-8000-000000000303',
   '{"strength":4,"dexterity":3,"stamina":4,"charisma":2,"manipulation":2,"appearance":2,"perception":4,"intelligence":2,"wits":3}',
   '{"brawl":4,"investigation":4,"intimidation":3,"streetwise":3,"alertness":4,"awareness":2,"firearms":3}',
   '{"potence":3,"celerity":2,"presence":1,"auspex":1}',
   '{"conscience":2,"self_control":3,"courage":5}', 6, 7, 7, 10, 'Judge', 'Bravo')
on conflict (character_id) do nothing;

insert into public.persona (id, character_id, display_name, epithet, short_desc, is_primary, claimed_clan) values
  ('01938000-0000-7000-8000-000000000311', '01938000-0000-7000-8000-000000000301', 'Agnes Wrede', 'Isens furstinna',
   'en äldre kvinna i svart sammet med en ring av is på handen', true, 'ventrue'),
  ('01938000-0000-7000-8000-000000000312', '01938000-0000-7000-8000-000000000302', 'Carl Holm', null,
   'en smal man med pincené och anteckningsbok', true, 'toreador'),
  ('01938000-0000-7000-8000-000000000313', '01938000-0000-7000-8000-000000000303', 'Ruth', 'Hamnens hund',
   'en kortväxt kvinna i sliten skinnjacka', true, 'brujah')
on conflict (id) do nothing;

insert into public.mandate (office_id, holder_character_id, holder_persona_id)
select o.id, x.c::uuid, x.p::uuid
from (values ('prince', '01938000-0000-7000-8000-000000000301', '01938000-0000-7000-8000-000000000311'),
             ('seneschal', '01938000-0000-7000-8000-000000000302', '01938000-0000-7000-8000-000000000312'),
             ('sheriff', '01938000-0000-7000-8000-000000000303', '01938000-0000-7000-8000-000000000313')) as x (k, c, p)
join public.office o on o.kind = x.k and o.chronicle_id = '01938000-0000-7000-8000-000000000001'
where not exists (select 1 from public.mandate m where m.office_id = o.id and m.revoked_at is null);

-- Påbud som gäller från start.
insert into public.edict (id, chronicle_id, issuer_label, title, body, effective_from) values
  ('01938000-0000-7000-8000-000000000401', '01938000-0000-7000-8000-000000000001', 'Agnes Wrede, Furste',
   'Elysium på Stadsmuseet',
   'Stadsmuseet är Elysium. Ingen våld, ingen jakt och ingen Discipline som tvingar någon inom dess väggar. Den som bryter friden svarar inför hovet.',
   '2026-12-01 20:00 Europe/Stockholm'),
  ('01938000-0000-7000-8000-000000000402', '01938000-0000-7000-8000-000000000001', 'Agnes Wrede, Furste',
   'Gästfrihet',
   'Den som kommer till Vinterhamn presenterar sig vid hovet inom tre nätter. Under tiden gäller gästpass.',
   '2026-12-01 20:00 Europe/Stockholm'),
  ('01938000-0000-7000-8000-000000000403', '01938000-0000-7000-8000-000000000001', 'Agnes Wrede, Furste',
   'Allmänningarna',
   'Söderport och Centralstationen är allmänningar. Alla erkända invånare och gäster får jaga där, med måtta.',
   '2026-12-01 20:00 Europe/Stockholm')
on conflict (id) do nothing;

-- Elysium varje lördag under det första kapitlet, med Agnes Wrede som värd.
insert into public.event (id, chronicle_id, host_character_id, host_persona_id, place_id, title, description, starts_at, ends_at,
                          visibility)
select ('01938000-0000-7000-8000-0000000005' || lpad(n::text, 2, '0'))::uuid, '01938000-0000-7000-8000-000000000001',
       '01938000-0000-7000-8000-000000000301', '01938000-0000-7000-8000-000000000311', p.id,
       'Elysium på Stadsmuseet',
       'Fursten tar emot i stora salen. Gäster presenterar sig, ärenden läggs fram och freden gäller inom museets väggar.',
       (d + time '21:00') at time zone 'Europe/Stockholm', (d + time '21:00') at time zone 'Europe/Stockholm' + interval '4 hours',
       'public'
  from generate_series(0, 8) n
  cross join lateral (select date '2026-12-05' + n * 7 as d) dd
  join public.place p on p.chronicle_id = '01938000-0000-7000-8000-000000000001' and p.slug = 'stadsmuseet'
on conflict (id) do nothing;

-- Ett ledigt område till, så att fler än en kan söka domän.
insert into public.area (district_id, slug, name, description, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('01938000-0000-7000-8000-000000000202', 'farjelaget', 'Färjeläget',
        'Terminalen, långtradarna och de sista färjorna. Fursten har ännu inte gett någon domän här.', 'vacant', 6, 12, 12)
on conflict (district_id, slug) do nothing;

-- Tillgångarna i områdena.
insert into public.asset (id, area_id, kind, level, name)
select v.id::uuid, a.id, v.kind, v.level, v.name
  from (values
    ('01938000-0000-7000-8000-000000000601', 'gamla-stan', 'city_hall', 2, 'Stadshuset'),
    ('01938000-0000-7000-8000-000000000602', 'gamla-stan', 'university', 1, 'Hamnstadens högskola'),
    ('01938000-0000-7000-8000-000000000603', 'soderport', 'nightlife', 2, 'Klubbarna vid Södra torget'),
    ('01938000-0000-7000-8000-000000000604', 'soderport', 'residential', 3, 'Hyreshusen'),
    ('01938000-0000-7000-8000-000000000605', 'centralstationen', 'mall', 2, 'Stationsgallerian'),
    ('01938000-0000-7000-8000-000000000606', 'centralstationen', 'crime', 1, 'Biljetthallens nätter'),
    ('01938000-0000-7000-8000-000000000607', 'kajerna', 'harbour', 3, 'Containerterminalen'),
    ('01938000-0000-7000-8000-000000000608', 'kajerna', 'industry', 2, 'Varvet'),
    ('01938000-0000-7000-8000-000000000609', 'farjelaget', 'harbour', 2, 'Färjerederiet'),
    ('01938000-0000-7000-8000-000000000610', 'farjelaget', 'hospital', 1, 'Nattkliniken vid terminalen')
  ) v(id, area, kind, level, name)
  join public.area a on a.slug = v.area
  join public.district d on d.id = a.district_id and d.chronicle_id = '01938000-0000-7000-8000-000000000001'
on conflict (id) do nothing;

-- Klanernas trådar.
insert into public.thread (chronicle_id, kind, name, clan)
select '01938000-0000-7000-8000-000000000001', 'clan', 'Klanen ' || initcap(k), k
  from unnest(array['brujah', 'nosferatu', 'toreador', 'ventrue', 'malkavian', 'tremere', 'gangrel']) k
on conflict do nothing;

-- Pilotens scenario: Vittnet från kaj 4. Planerat; spelledaren startar det.
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary,
                             max_chapters)
values ('01938000-0000-7000-8000-000000000701', '01938000-0000-7000-8000-000000000001', 'vittnet-fran-kaj-4',
        'Vittnet från kaj 4',
        'En film verkar visa en vampyr som överlever en dödlig skada vid kajen. Filmen är tagen av hamnbolagets kamera fyra '
        'natten mot tisdag. Den som föll var Sheriffen Ruth, skjuten av en främling i grå rock under en jakt på en '
        'tjuvjägare. Ruth rapporterade det aldrig. Någon har kopierat filmen och sprider den, och en journalist är nära.',
        'Får Sheriffen behålla sitt mandat?', 'main', 'planned', true,
        'En film går runt bland stadens odöda. Den sägs visa någon som reser sig efter ett skott vid kaj 4.', 4)
on conflict (id) do nothing;

insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public) values
  ('01938000-0000-7000-8000-000000000701', 'maskeradkris', 'Maskeradkris', 6, 0, 1, true),
  ('01938000-0000-7000-8000-000000000701', 'sheriffen', 'Sheriffens ställning', 6, 3, 0, false),
  -- Färjan vid gate 3 hålls kvar i natt. Delad: den som kommer efter ser att den ligger kvar, inte vem som bad om det.
  ('01938000-0000-7000-8000-000000000701', 'farjan', 'Färjan ligger kvar', 4, 0, 0, false)
on conflict do nothing;

insert into public.scenario_hook (id, scenario_id, phase, target_kind, target_value, from_label, body) values
  ('01938000-0000-7000-8000-000000000711', '01938000-0000-7000-8000-000000000701', 1, 'age', 'fledgling',
   'En okänd avsändare',
   'Ett USB-minne i ett kuvert utan frimärke. På det en film, fyrtio sekunder, kaj 4 i regn: ett skott, en kropp som '
   'faller och som reser sig igen. Någon vill att du ska ha sett den.'),
  ('01938000-0000-7000-8000-000000000712', '01938000-0000-7000-8000-000000000701', 1, 'office', 'harpy',
   'Ett anonymt brev',
   'Fråga Sheriffen vad som hände vid kaj 4 natten mot tisdag. Fråga henne varför hon inte rapporterade det.')
on conflict do nothing;

insert into public.scenario_clue (id, scenario_id, phase, place_id, title, body, requirement, hint)
select v.id::uuid, '01938000-0000-7000-8000-000000000701', 1, p.id, v.title, v.body, v.req::jsonb, v.hint
  from (values
    ('01938000-0000-7000-8000-000000000721', 'kaj-4', 'Väktaren såg mer',
     'Väktaren heter Leif och har gått nattskift vid kaj 4 i tjugo år. Han såg skytten: inte en kvinna, utan en lång man i '
     'grå rock som gick därifrån mot Gamla stan. Det var kvinnan som föll. Hon låg stilla i en minut och reste sig sedan.',
     '{"pool": ["perception", "investigation"], "difficulty": 7}',
     'En nattväktare röker vid grinden och ser ut att vilja prata med någon.'),
    ('01938000-0000-7000-8000-000000000722', 'stadsmuseet', 'Filmens ursprung',
     'I museets arkiv finns hamnbolagets band sedan nittiotalet. Bandet från kamera fyra är lånat. På lånekortet står en '
     'signatur som liknar C. Holm, och ett datum två nätter efter skottet.',
     '{"pool": ["intelligence", "investigation"], "difficulty": 6}',
     'Hamnbolagets gamla övervakningsband förvaras i museets arkiv.'),
    ('01938000-0000-7000-8000-000000000723', 'kaj-4', 'Pollarens minne',
     'Stenen minns rädsla, inte smärta. Den som föll var rädd för att bli sedd, inte för att dö.',
     '{"pool": ["perception", "empathy"], "difficulty": 7, "discipline": {"name": "auspex", "min": 3}}', '')
  ) v(id, place, title, body, req, hint)
  join public.place p on p.slug = v.place and p.chronicle_id = '01938000-0000-7000-8000-000000000001'
on conflict (id) do nothing;

insert into public.scenario_agenda (id, scenario_id, actor_label, intent, after_nights, effects) values
  ('01938000-0000-7000-8000-000000000731', '01938000-0000-7000-8000-000000000701', 'Journalisten på Vinterhamns Tidning',
   'Publicerar en artikel om filmen från kaj 4 om ingen stoppar henne.', 3,
   '[{"type": "clock", "key": "maskeradkris", "by": 2}, {"type": "exposure", "area": "kajerna", "amount": 2},
     {"type": "news", "text": "Vinterhamns Tidning skriver om en film från kaj 4. Polisen säger att den är manipulerad."}]')
on conflict do nothing;

insert into public.scenario_outcome (scenario_id, key, title, description, effects) values
  ('01938000-0000-7000-8000-000000000701', 'revoke', 'Mandatet dras in',
   'Fursten drar in Sheriffens mandat. Ämbetet är ledigt.',
   '[{"type": "revoke_mandate", "office": "sheriff"}, {"type": "news", "text": "Fursten har dragit in Sheriffens mandat."}]'),
  ('01938000-0000-7000-8000-000000000701', 'neutral', 'Filmen hamnar hos en neutral förvaltare',
   'Filmen lämnas till hovets förvaltare. Krisen lugnar sig.',
   '[{"type": "clock", "key": "maskeradkris", "by": -2}, {"type": "news", "text": "Filmen från kaj 4 har lämnats till hovets förvaltare."}]'),
  ('01938000-0000-7000-8000-000000000701', 'keep', 'Sheriffen behåller sitt mandat',
   'Fursten låter Ruth behålla sitt mandat.',
   '[{"type": "news", "text": "Fursten låter Sheriffen behålla sitt mandat."}]')
on conflict do nothing;

-- Säsonger (Vinterhamnstrilogin). Säsong I pågår; II och III börjar när spelledningen avslutar den föregående.
insert into public.season (id, chronicle_id, number, title, public_summary, status, started_at) values
  ('01938000-0000-7000-8000-000000000801', '01938000-0000-7000-8000-000000000001', 1, 'Natten som saknas',
   'En film från kaj 4, ett vittne som vill bort och ett avtal som ingen minns. Vem talar för natten?', 'active', now()),
  ('01938000-0000-7000-8000-000000000802', '01938000-0000-7000-8000-000000000001', 2, 'Staden till salu',
   'Hamnens arrende ska säljas. Tre anbud, ett tionde, och någon måste gå i borgen för den som vinner.', 'planned', null),
  ('01938000-0000-7000-8000-000000000803', '01938000-0000-7000-8000-000000000001', 3, 'Vem äger natten?',
   'Camarillan skickar någon utifrån. Vem kan företräda Vinterhamn?', 'planned', null)
on conflict (id) do nothing;

update public.scenario set season_id = '01938000-0000-7000-8000-000000000801', fallback_outcome = 'nobody'
 where id = '01938000-0000-7000-8000-000000000701';

insert into public.scenario_outcome (scenario_id, key, title, description, effects) values
  ('01938000-0000-7000-8000-000000000701', 'nobody', 'Ingen avgjorde frågan',
   'Viktor Ed reste till sin syster utanför staden, och Vinterhamns Tidning publicerade en snävare text om kaj 4.',
   '[{"type": "news", "text": "Nattarbetaren från kaj 4 har lämnat staden. Tidningen skriver om en olycka som aldrig utreddes."}]')
on conflict do nothing;

-- Vändpunkter. En vändpunkt öppnar en möjlighet eller lägger en åtgärd hos spelledningen; den avgör aldrig själv.
insert into public.scenario_turn (scenario_id, key, clock_key, at, direction, title, public_text, effects) values
  ('01938000-0000-7000-8000-000000000701', 'oro', 'maskeradkris', 3, 'up', 'Filmen syns på fler ställen',
   'Filmen från kaj 4 går inte längre att tysta ner. Elysiums väktare söker någon som kan förvara den.',
   '[{"type": "phase", "phase": 2},
     {"type": "opening", "key": "kaj4.forvaltare", "from": "Tove Svarte, Elysiums väktare",
      "title": "Någon måste förvara filmen",
      "text": "Hovet behöver en förvaltare för filmen från kaj 4, någon som varken sheriffen eller seneschalen äger. Svara om du kan ta på dig det.",
      "audience": "everyone", "nights": 7, "thanks": "Tove Svarte har fått ett svar. Filmen har en möjlig förvaltare."}]'),
  ('01938000-0000-7000-8000-000000000701', 'kris', 'maskeradkris', 5, 'up', 'Polisen efterlyser tips',
   'Polisen ber allmänheten om tips om händelsen vid kaj 4. Kajerna är fulla av folk som inte borde vara där.',
   '[{"type": "exposure", "area": "kajerna", "amount": 2}, {"type": "propose", "outcome": "revoke"}]'),
  ('01938000-0000-7000-8000-000000000701', 'svag', 'sheriffen', 1, 'down', 'Sheriffen har tappat hovets förtroende', '',
   '[{"type": "propose", "outcome": "revoke"},
     {"type": "rumor", "teller": "en tjänare på Stadsmuseet", "claim": "Fursten har slutat ta emot Sheriffen.", "reach": 4}]'),
  ('01938000-0000-7000-8000-000000000701', 'stark', 'sheriffen', 5, 'up', 'Sheriffen har stöd', '',
   '[{"type": "propose", "outcome": "keep"}]')
on conflict do nothing;

-- Ringar på vattnet: det spelarna gör i stories syns i staden när tillräckligt många har gjort det.
insert into public.scenario_ripple (scenario_id, key, threshold, medium, headline, body, area_slug, rumor_claim, rumor_teller,
                                    rumor_reach, effects, receipt) values
  ('01938000-0000-7000-8000-000000000701', 'kaj4.lea-tva-kallor', 2, 'Vinterhamns Tidning',
   'Nattarbetare: ”Jag såg henne resa sig”',
   'Två oberoende källor beskriver samma natt vid kaj 4. Polisen säger att de inte har fått in någon anmälan.',
   'kajerna', 'Det finns fler som har sett filmen än hovet tror.', 'en bartender på Sista Skiftet', 3,
   '[{"type": "clock", "key": "maskeradkris", "by": 1}]',
   'Lea Nordin fick sin andra källa. Artikeln om kaj 4 står i tidningen.'),
  ('01938000-0000-7000-8000-000000000701', 'kaj4.lea-tappar-sparet', 2, 'Vinterhamns Tidning',
   'Filmen från kaj 4 var en reklamkampanj, uppger källor',
   'Enligt flera källor spelades filmen in för en kampanj som aldrig lanserades. Tidningen lägger ner granskningen.',
   'kajerna', null, null, 0,
   '[{"type": "clock", "key": "maskeradkris", "by": -1}]',
   'Leas redaktör har lagt ner historien om kaj 4. Det du sa vägde in.'),
  ('01938000-0000-7000-8000-000000000701', 'kaj4.minnesstunden', 2, 'Vinterhamns Tidning',
   'Fackets minnesstund vid kaj 4 samlade fler än väntat',
   'Hamnarbetare och anhöriga tände ljus för dem som dött i hamnen. Kassören Marit Berg kräver svar om en ersättning från 2009.',
   'kajerna', 'Någon har lovat facket svar om 2009. Det är inte kommunen.', 'en hamnarbetare vid reservporten', 3,
   '[]',
   'Minnesstunden vid kaj 4 syns i tidningen. Marit Berg vet att hon inte stod ensam.')
on conflict do nothing;

-- Säsong II, akt 1: Budgivningen. Startar när säsong I avslutas. Krokarna beror på hur kaj 4 slutade.
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary,
                             max_chapters, season_id)
values ('01938000-0000-7000-8000-000000000741', '01938000-0000-7000-8000-000000000001', 'budgivningen', 'Budgivningen',
        'Hamnens arrende och tiondet ska säljas. Tre anbud ligger hos fursten, och varje anbud kräver en garant vid hovet. '
        'Följebrevet till 2009 års ersättning finns i Gamla arkivet.',
        'Vem är garant?', 'main', 'planned', true,
        'Tre anbud på hamnens arrende ligger hos fursten. Den som vinner behöver någon som går i borgen.', 2,
        '01938000-0000-7000-8000-000000000802')
on conflict (id) do nothing;

insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public) values
  ('01938000-0000-7000-8000-000000000741', 'brist', 'Brist', 6, 1, 1, true)
on conflict do nothing;

insert into public.scenario_hook (id, scenario_id, phase, target_kind, target_value, from_label, body, legacy_when) values
  ('01938000-0000-7000-8000-000000000751', '01938000-0000-7000-8000-000000000741', 1, 'all', '', 'Hovets härold',
   'Fursten tar emot anbud på hamnens arrende. Varje anbud behöver en garant vid hovet före kapitlets slut.', null),
  ('01938000-0000-7000-8000-000000000752', '01938000-0000-7000-8000-000000000741', 1, 'all', '', 'Ruth',
   'Jag har inget mandat längre, men jag har en akt. Den som vill veta vem som höll upp reservporten kan hitta mig vid kaj 4.',
   'vittnet-fran-kaj-4:revoke'),
  ('01938000-0000-7000-8000-000000000753', '01938000-0000-7000-8000-000000000741', 1, 'all', '', 'Ruth',
   'Jag står i skuld till den som skyddade mig. Nu vill hamnens köpare veta vem som håller i filmen.',
   'vittnet-fran-kaj-4:keep'),
  ('01938000-0000-7000-8000-000000000754', '01938000-0000-7000-8000-000000000741', 1, 'all', '', 'Tove Svarte',
   'Filmen från kaj 4 ligger hos hovets förvaltare. Två av anbudsgivarna har redan frågat efter den.',
   'vittnet-fran-kaj-4:neutral'),
  ('01938000-0000-7000-8000-000000000755', '01938000-0000-7000-8000-000000000741', 1, 'all', '', 'Lea Nordin',
   'Viktor Ed ringde från färjan. Han sa att mannen i grå rock har lagt ett anbud på hamnen.',
   'vittnet-fran-kaj-4:nobody')
on conflict do nothing;

insert into public.scenario_outcome (scenario_id, key, title, description, effects) values
  ('01938000-0000-7000-8000-000000000741', 'court', 'Hovet går i borgen', 'Fursten själv blir garant.',
   '[{"type": "news", "text": "Hamnens nya arrendator presenteras. Fursten har gått i borgen."}]'),
  ('01938000-0000-7000-8000-000000000741', 'player', 'En av natten går i borgen', 'En spelare blir garant.',
   '[{"type": "news", "text": "Hamnens nya arrendator presenteras, med en garant som ingen hade räknat med."}]')
on conflict do nothing;

-- Säsong II, akt 2 (Tiondet), som startar när budgivningen är avgjord, och säsong III (Sändebudet). Funktionen
-- räknar id:n ur krönikans prefix, så att varje ny stad får samma akter. Skrivet som en uppdatering som inte ändrar
-- något, eftersom startdatan också körs i ett DO-block och i build_world.
update public.season set status = status
 where id = '01938000-0000-7000-8000-000000000802' and public.seed_later_acts(chronicle_id);

-- Kartan: områden och platser på ett rutnät 0–100. Kartan visar aldrig var någon är.
update public.area set map_x = v.x, map_y = v.y
  from (values ('gamla-stan', 30, 35), ('soderport', 22, 62), ('centralstationen', 45, 55), ('kajerna', 72, 40),
               ('farjelaget', 84, 66)) v(slug, x, y), public.district d
 where public.area.slug = v.slug and d.id = public.area.district_id
   and d.chronicle_id = '01938000-0000-7000-8000-000000000001';
update public.place set map_x = v.x, map_y = v.y
  from (values ('stadsmuseet', 33, 30), ('sista-skiftet', 20, 66), ('kaj-4', 75, 36)) v(slug, x, y)
 where public.place.slug = v.slug and public.place.chronicle_id = '01938000-0000-7000-8000-000000000001';

-- Bifigurer som stories och öppningar refererar till (Vinterhamnstrilogin, anpassad). Vampyrer med persona kopplas
-- till den, så att ett bevis kan peka på dem vid hovet.
insert into public.npc (chronicle_id, slug, name, short_desc, kind, persona_id) values
  ('01938000-0000-7000-8000-000000000001', 'agnes-wrede', 'Agnes Wrede', 'furstinnan', 'vampire', '01938000-0000-7000-8000-000000000311'),
  ('01938000-0000-7000-8000-000000000001', 'carl-holm', 'Carl Holm', 'seneschalen', 'vampire', '01938000-0000-7000-8000-000000000312'),
  ('01938000-0000-7000-8000-000000000001', 'ruth', 'Ruth', 'sheriffen', 'vampire', '01938000-0000-7000-8000-000000000313'),
  ('01938000-0000-7000-8000-000000000001', 'nadja', 'Nadja Ryd', 'hon som driver Sista Skiftet', 'vampire', null),
  ('01938000-0000-7000-8000-000000000001', 'viktor', 'Viktor Ed', 'nattarbetare vid reservporten', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'disa', 'Disa West', 'kocken i nattköket', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'marit-berg', 'Marit Berg', 'facklig kassör', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'annika-salo', 'Annika Salo', 'hamninspektör', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'lea-nordin', 'Lea Nordin', 'lokalreporter', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'bo-vik', 'Bo Vik', 'nattchef vid reservporten', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'inez-sand', 'Inez Sand', 'administratör på Nattkliniken', 'ghoul', null),
  ('01938000-0000-7000-8000-000000000001', 'elin-strand', 'Elin Strand', 'nattkassör i kiosken vid busstationen', 'human', null),
  ('01938000-0000-7000-8000-000000000001', 'alva-hed', 'Alva Hed', 'Toreador som vill bli härold', 'vampire', null),
  ('01938000-0000-7000-8000-000000000001', 'tove-svarte', 'Tove Svarte', 'Elysiums väktare', 'vampire', null)
on conflict (chronicle_id, slug) do nothing;

-- Människorna på platserna (packages/content/src/manniskor.ts). Varje bifigur har en rollperson med
-- rollblad, så att förmågor går att använda på henne, och timmar då hon finns på sin plats.
insert into public.character (id, chronicle_id, account_id, is_npc, kind, status, true_clan, true_sect, true_generation,
                              age_tier, court_standing) values
  ('01938000-0000-7000-8000-000000000321', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'brujah', 'anarch', 10, 'ancilla', 'recognized'),
  ('01938000-0000-7000-8000-000000000322', '01938000-0000-7000-8000-000000000001', null, true, 'mortal_pc', 'active',
   null, null, null, 'fledgling', 'recognized'),
  ('01938000-0000-7000-8000-000000000323', '01938000-0000-7000-8000-000000000001', null, true, 'mortal_pc', 'active',
   null, null, null, 'fledgling', 'recognized'),
  ('01938000-0000-7000-8000-000000000324', '01938000-0000-7000-8000-000000000001', null, true, 'mortal_pc', 'active',
   null, null, null, 'fledgling', 'recognized'),
  ('01938000-0000-7000-8000-000000000325', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'ventrue', 'camarilla', 9, 'ancilla', 'recognized'),
  ('01938000-0000-7000-8000-000000000326', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'toreador', 'camarilla', 11, 'neonate', 'recognized'),
  -- Harpyorna: Henrietta Löwe och Felix Ahlgren (Toreador), Oscar Rehn (ung Ventrue) och Margit Sjöö, som säger sig
  -- vara Toreador men är Malkavian.
  ('01938000-0000-7000-8000-000000000327', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'toreador', 'camarilla', 9, 'ancilla', 'recognized'),
  ('01938000-0000-7000-8000-000000000328', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'toreador', 'camarilla', 10, 'ancilla', 'recognized'),
  ('01938000-0000-7000-8000-000000000329', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'ventrue', 'camarilla', 11, 'neonate', 'recognized'),
  ('01938000-0000-7000-8000-000000000330', '01938000-0000-7000-8000-000000000001', null, true, 'vampire', 'active',
   'malkavian', 'camarilla', 10, 'ancilla', 'recognized')
on conflict (id) do nothing;

insert into public.character_sheet (character_id, attributes, abilities, disciplines, virtues, humanity,
                                    willpower_perm, willpower_cur, blood_cur, nature, demeanor) values
  ('01938000-0000-7000-8000-000000000321',
   '{"strength":3,"dexterity":3,"stamina":3,"charisma":3,"manipulation":3,"appearance":2,"perception":4,"intelligence":2,"wits":4}',
   '{"streetwise":4,"empathy":3,"alertness":3,"brawl":3,"subterfuge":2,"awareness":2}',
   '{"celerity":2,"potence":2,"presence":2}',
   '{"conscience":3,"self_control":3,"courage":4}', 6, 6, 6, 12, 'Caregiver', 'Curmudgeon'),
  ('01938000-0000-7000-8000-000000000322',
   '{"strength":2,"dexterity":2,"stamina":2,"charisma":3,"manipulation":2,"appearance":2,"perception":3,"intelligence":3,"wits":3}',
   '{"investigation":3,"expression":3,"alertness":2,"empathy":2,"computer":2}',
   '{}', '{"conscience":3,"self_control":2,"courage":3}', 6, 4, 4, 10, 'Judge', 'Competitor'),
  ('01938000-0000-7000-8000-000000000323',
   '{"strength":2,"dexterity":2,"stamina":2,"charisma":2,"manipulation":2,"appearance":2,"perception":3,"intelligence":3,"wits":2}',
   '{"law":2,"investigation":2,"alertness":2,"etiquette":1}',
   '{}', '{"conscience":3,"self_control":3,"courage":2}', 7, 3, 3, 10, 'Conformist', 'Director'),
  ('01938000-0000-7000-8000-000000000324',
   '{"strength":3,"dexterity":2,"stamina":3,"charisma":3,"manipulation":2,"appearance":2,"perception":2,"intelligence":2,"wits":2}',
   '{"leadership":1,"streetwise":2,"drive":2,"brawl":1}',
   '{}', '{"conscience":2,"self_control":2,"courage":1}', 6, 2, 2, 10, 'Bon Vivant', 'Gallant'),
  ('01938000-0000-7000-8000-000000000325',
   '{"strength":3,"dexterity":3,"stamina":4,"charisma":2,"manipulation":3,"appearance":2,"perception":4,"intelligence":3,"wits":4}',
   '{"alertness":4,"etiquette":4,"intimidation":3,"awareness":3,"melee":3,"politics":2}',
   '{"dominate":2,"fortitude":3,"presence":1,"auspex":2}',
   '{"conscience":2,"self_control":5,"courage":4}', 6, 8, 8, 14, 'Judge', 'Traditionalist'),
  ('01938000-0000-7000-8000-000000000326',
   '{"strength":2,"dexterity":3,"stamina":2,"charisma":4,"manipulation":4,"appearance":4,"perception":3,"intelligence":2,"wits":3}',
   '{"performance":4,"etiquette":3,"expression":3,"subterfuge":3,"empathy":2}',
   '{"presence":2,"auspex":1,"celerity":1}',
   '{"conscience":2,"self_control":3,"courage":3}', 5, 5, 5, 11, 'Gallant', 'Celebrant'),
  ('01938000-0000-7000-8000-000000000327',
   '{"strength":2,"dexterity":2,"stamina":2,"charisma":5,"manipulation":4,"appearance":4,"perception":3,"intelligence":3,"wits":4}',
   '{"etiquette":5,"expression":3,"subterfuge":4,"empathy":3,"politics":3,"performance":2}',
   '{"presence":3,"auspex":2,"celerity":1}',
   '{"conscience":2,"self_control":4,"courage":2}', 5, 6, 6, 13, 'Director', 'Celebrant'),
  ('01938000-0000-7000-8000-000000000328',
   '{"strength":2,"dexterity":3,"stamina":2,"charisma":4,"manipulation":4,"appearance":3,"perception":4,"intelligence":3,"wits":3}',
   '{"finance":3,"expression":2,"subterfuge":3,"etiquette":3,"academics":2,"awareness":2}',
   '{"presence":2,"auspex":2,"celerity":1}',
   '{"conscience":2,"self_control":3,"courage":2}', 5, 5, 5, 12, 'Bon Vivant', 'Gallant'),
  ('01938000-0000-7000-8000-000000000329',
   '{"strength":2,"dexterity":2,"stamina":3,"charisma":3,"manipulation":3,"appearance":3,"perception":2,"intelligence":3,"wits":3}',
   '{"finance":3,"etiquette":3,"politics":2,"leadership":1,"computer":2}',
   '{"dominate":1,"presence":2,"fortitude":1}',
   '{"conscience":3,"self_control":3,"courage":2}', 7, 4, 4, 11, 'Competitor', 'Conformist'),
  ('01938000-0000-7000-8000-000000000330',
   '{"strength":2,"dexterity":2,"stamina":2,"charisma":3,"manipulation":3,"appearance":3,"perception":5,"intelligence":3,"wits":4}',
   '{"expression":4,"empathy":4,"awareness":3,"subterfuge":3,"etiquette":2,"occult":2}',
   '{"auspex":3,"dementation":2,"obfuscate":1}',
   '{"conscience":3,"self_control":2,"courage":3}', 5, 6, 6, 12, 'Visionary', 'Celebrant')
on conflict (character_id) do nothing;

insert into public.persona (id, character_id, display_name, epithet, short_desc, is_primary, claimed_clan) values
  ('01938000-0000-7000-8000-000000000331', '01938000-0000-7000-8000-000000000321', 'Nadja Ryd', null,
   'en kvinna bakom baren med en trasa i handen och ett brännmärke på handryggen', true, null),
  ('01938000-0000-7000-8000-000000000332', '01938000-0000-7000-8000-000000000322', 'Lea Nordin', null,
   'en kvinna i hörnet med en penna mellan fingrarna', true, null),
  ('01938000-0000-7000-8000-000000000333', '01938000-0000-7000-8000-000000000323', 'Annika Salo', null,
   'en kvinna i reflexväst med en pärm under armen', true, null),
  ('01938000-0000-7000-8000-000000000334', '01938000-0000-7000-8000-000000000324', 'Bo Vik', null,
   'en kraftig man i arbetsjacka som skrattar för högt', true, null),
  ('01938000-0000-7000-8000-000000000335', '01938000-0000-7000-8000-000000000325', 'Tove Svarte', 'Elysiums väktare',
   'en lång, smal kvinna med en svart bok', true, 'ventrue'),
  ('01938000-0000-7000-8000-000000000336', '01938000-0000-7000-8000-000000000326', 'Alva Hed', null,
   'en kvinna i röd kappa och handskar', true, 'toreador'),
  ('01938000-0000-7000-8000-000000000337', '01938000-0000-7000-8000-000000000327', 'Henrietta Löwe', 'Harpyan',
   'en kvinna i pärlgrått med ett glas hon aldrig dricker ur', true, 'toreador'),
  ('01938000-0000-7000-8000-000000000338', '01938000-0000-7000-8000-000000000328', 'Felix Ahlgren', null,
   'en man med silverkäpp och ett leende som räknar', true, 'toreador'),
  ('01938000-0000-7000-8000-000000000339', '01938000-0000-7000-8000-000000000329', 'Oscar Rehn', null,
   'en ung man i en kostym som är skuren för någon äldre', true, 'ventrue'),
  -- Margit säger sig vara Toreador. Hennes verkliga klan står bara på rollpersonen, aldrig på personan.
  ('01938000-0000-7000-8000-000000000340', '01938000-0000-7000-8000-000000000330', 'Margit Sjöö', null,
   'en kvinna med fjäderboa och ett skratt som kommer en sekund för sent', true, 'toreador')
on conflict (id) do nothing;

insert into public.npc (chronicle_id, slug, name, short_desc, kind, persona_id) values
  ('01938000-0000-7000-8000-000000000001', 'henrietta-lowe', 'Henrietta Löwe', 'harpya, salongens värdinna', 'vampire',
   '01938000-0000-7000-8000-000000000337'),
  ('01938000-0000-7000-8000-000000000001', 'felix-ahlgren', 'Felix Ahlgren', 'harpya och konsthandlare', 'vampire',
   '01938000-0000-7000-8000-000000000338'),
  ('01938000-0000-7000-8000-000000000001', 'oscar-rehn', 'Oscar Rehn', 'den yngste harpyan', 'vampire',
   '01938000-0000-7000-8000-000000000339'),
  ('01938000-0000-7000-8000-000000000001', 'margit-sjoo', 'Margit Sjöö', 'harpya och poet', 'vampire',
   '01938000-0000-7000-8000-000000000340')
on conflict (chronicle_id, slug) do nothing;

insert into public.mandate (office_id, holder_character_id, holder_persona_id)
select o.id, x.c::uuid, x.p::uuid
from (values (30, '01938000-0000-7000-8000-000000000327', '01938000-0000-7000-8000-000000000337'),
             (31, '01938000-0000-7000-8000-000000000328', '01938000-0000-7000-8000-000000000338'),
             (32, '01938000-0000-7000-8000-000000000329', '01938000-0000-7000-8000-000000000339'),
             (33, '01938000-0000-7000-8000-000000000330', '01938000-0000-7000-8000-000000000340')) as x (sort, c, p)
join public.office o on o.kind = 'harpy' and o.sort = x.sort and o.chronicle_id = '01938000-0000-7000-8000-000000000001'
where not exists (select 1 from public.mandate m where m.office_id = o.id and m.revoked_at is null);

insert into public.npc_presence (npc_id, place_id, from_hour, to_hour)
select n.id, p.id, v.f, v.t
  from (values ('henrietta-lowe', 'stadsmuseet', 20, 3),
               ('felix-ahlgren', 'stadsmuseet', 22, 4),
               ('oscar-rehn', 'stadsmuseet', 21, 1),
               ('margit-sjoo', 'stadsmuseet', 23, 5)) as v (npc, place, f, t)
  join public.npc n on n.slug = v.npc and n.chronicle_id = '01938000-0000-7000-8000-000000000001'
  join public.place p on p.slug = v.place and p.chronicle_id = n.chronicle_id
on conflict do nothing;

update public.npc set persona_id = v.persona::uuid
  from (values ('nadja', '01938000-0000-7000-8000-000000000331'),
               ('lea-nordin', '01938000-0000-7000-8000-000000000332'),
               ('annika-salo', '01938000-0000-7000-8000-000000000333'),
               ('bo-vik', '01938000-0000-7000-8000-000000000334'),
               ('tove-svarte', '01938000-0000-7000-8000-000000000335'),
               ('alva-hed', '01938000-0000-7000-8000-000000000336')) as v (slug, persona)
 where npc.slug = v.slug and npc.chronicle_id = '01938000-0000-7000-8000-000000000001' and npc.persona_id is null;

insert into public.npc_presence (npc_id, place_id, from_hour, to_hour)
select n.id, p.id, v.f, v.t
  from (values ('nadja', 'sista-skiftet', 0, 23),
               ('lea-nordin', 'sista-skiftet', 16, 4),
               ('annika-salo', 'kaj-4', 0, 23),
               ('bo-vik', 'kaj-4', 12, 2),
               ('tove-svarte', 'stadsmuseet', 0, 23),
               ('alva-hed', 'stadsmuseet', 18, 5),
               ('agnes-wrede', 'stadsmuseet', 21, 1),
               ('carl-holm', 'stadsmuseet', 20, 4),
               ('ruth', 'kaj-4', 23, 3)) as v (npc, place, f, t)
  join public.npc n on n.slug = v.npc and n.chronicle_id = '01938000-0000-7000-8000-000000000001'
  join public.place p on p.slug = v.place and p.chronicle_id = n.chronicle_id
on conflict do nothing;

-- Verksamheterna (packages/content/src/verksamheter.ts). Ingen ägs från början. Bara nya läggs till; ägare och läge
-- rörs aldrig av en ny körning.
insert into public.business (chronicle_id, slug, area_id, kind, level, name, clans, blood)
select '01938000-0000-7000-8000-000000000001', v.slug, a.id, v.kind, v.level, v.name, v.clans::text[], v.blood
  from (values
    ('kafe-sundet', 'kajerna', 'nightlife', 2, 'Kafé Sundet', '{brujah,nosferatu}', 0),
    ('nattskiftet-kaj-4', 'kajerna', 'harbour', 2, 'Nattskiftet på kaj 4', '{brujah}', 0),
    ('rederiet-norrstrom', 'farjelaget', 'harbour', 3, 'Rederiet Norrström', '{ventrue}', 0),
    ('kylhuset', 'kajerna', 'industry', 2, 'Kylhuset', '{nosferatu}', 0),
    ('varvet', 'kajerna', 'industry', 2, 'Varvet', '{brujah,gangrel}', 0),
    ('natt-akuten', 'farjelaget', 'hospital', 2, 'Natt-akuten', '{tremere,nosferatu}', 2),
    ('sjomanskyrkan', 'farjelaget', 'residential', 1, 'Sjömanskyrkan', '{gangrel,malkavian}', 0),
    ('fiskauktionen', 'kajerna', 'mall', 2, 'Fiskauktionen', '{ventrue}', 0),
    ('sista-skiftet', 'soderport', 'nightlife', 2, 'Sista Skiftet', '{brujah,toreador}', 0),
    ('roda-kvarn', 'soderport', 'nightlife', 1, 'Biograf Röda Kvarn', '{toreador,malkavian}', 0),
    ('pantbanken-lyckan', 'soderport', 'mall', 1, 'Pantbanken Lyckan', '{ventrue,nosferatu}', 0),
    ('tatueraren', 'soderport', 'nightlife', 1, 'Tatueraren på Ankargränd', '{brujah,gangrel}', 0),
    ('linje-9', 'soderport', 'residential', 1, 'Nattbussarna, linje 9', '{gangrel}', 0),
    ('hotell-ankaret', 'soderport', 'nightlife', 1, 'Hotell Ankaret', '{toreador,nosferatu}', 0),
    ('spelklubben-ess', 'soderport', 'crime', 2, 'Spelklubben Ess', '{brujah,ventrue}', 0),
    ('vantsalen', 'centralstationen', 'mall', 1, 'Väntsalen', '{nosferatu,malkavian}', 0),
    ('hittegodset', 'centralstationen', 'residential', 1, 'Hittegodset', '{nosferatu,malkavian}', 0),
    ('taxivaxeln', 'centralstationen', 'industry', 1, 'Taxiväxeln Central', '{nosferatu}', 0),
    ('natverket', 'centralstationen', 'crime', 2, 'Nätverket bakom bussterminalen', '{brujah,nosferatu}', 0),
    ('pressbyran', 'centralstationen', 'media', 1, 'Pressbyrån i tunneln', '{toreador,malkavian}', 0),
    ('folkbokforingen', 'centralstationen', 'city_hall', 1, 'Folkbokföringens nattarkiv', '{nosferatu,tremere}', 0),
    ('vinterhamns-tidning', 'gamla-stan', 'media', 2, 'Vinterhamns Tidning', '{toreador,ventrue}', 0),
    ('banken-stortorget', 'gamla-stan', 'bank', 3, 'Banken på Stortorget', '{ventrue}', 0),
    ('auktionshuset-wrede', 'gamla-stan', 'mall', 2, 'Auktionshuset Wrede', '{toreador,ventrue}', 0),
    ('stadsarkivet', 'gamla-stan', 'university', 2, 'Stadsarkivet', '{tremere,malkavian}', 0),
    ('advokatbyran', 'gamla-stan', 'police', 1, 'Advokatbyrån Lind & Ek', '{ventrue,tremere}', 0),
    ('restaurang-stjarnan', 'gamla-stan', 'city_hall', 1, 'Restaurang Stjärnan', '{toreador,ventrue}', 0),
    ('galleri-sankt-per', 'gamla-stan', 'media', 1, 'Galleri Sankt Per', '{toreador}', 0),
    ('polisens-nattreception', 'gamla-stan', 'police', 1, 'Polisens nattreception', '{ventrue,brujah}', 0),
    ('stadshusets-nattvaning', 'gamla-stan', 'city_hall', 1, 'Stadshusets nattvåning', '{ventrue}', 0)
  ) v(slug, area, kind, level, name, clans, blood)
  join public.area a on a.slug = v.area
  join public.district d on d.id = a.district_id and d.chronicle_id = '01938000-0000-7000-8000-000000000001'
on conflict (chronicle_id, slug) do nothing;

-- Bifigurernas vecka (packages/content/src/veckan.ts): vad Ruth, Viktor och Annika gör om ingen söker upp dem.
insert into public.scenario_agenda (scenario_id, actor_label, intent, after_nights, effects, npc_slug, quiet_nights, move_key)
values
  ('01938000-0000-7000-8000-000000000701', 'Ruth, sheriff',
   'Ruth erbjuder en tjänst inför vittnen, så att ett nej blir svårt.', 2,
   '[{"type": "paper", "headline": "Civilklädd kvinna frågar efter nattskiftet", "area": "kajerna",
      "body": "En kvinna som inte ville säga sitt namn har frågat efter nattskiftet på kaj 4. Polisen säger att det inte är deras ärende."},
     {"type": "opening", "key": "ruth.tjansten", "from": "Ruth, sheriff", "npc": "ruth", "audience": "knows_npc", "nights": 2,
      "title": "En tjänst inför vittnen",
      "text": "Ruth står vid bardisken på Sista Skiftet och säger det högt, så att alla hör: hon behöver någon som hämtar något åt henne vid kajerna i natt. Den som säger ja får en tjänst av sheriffen. Den som säger nej har sagt det inför alla.",
      "thanks": "Ruth nickar, en gång, så att alla ser det."}]',
   'ruth', 2, 'ruth.tjansten'),
  ('01938000-0000-7000-8000-000000000701', 'Viktor Ed',
   'Viktor ändrar sin berättelse när han blir rädd, och han gör det för fort.', 3,
   '[{"type": "paper", "headline": "Hamnarbetare drar tillbaka uppgifter", "area": "kajerna",
      "body": "En nattarbetare som tidigare sagt sig ha sett en olycka vid kaj 4 säger nu att han inte såg något."},
     {"type": "rumor", "teller": "en hamnarbetare", "reach": 5,
      "claim": "Vittnet från kaj 4 säger nu att han inte såg något alls. Han säger det lite för fort."}]',
   'viktor', 2, 'viktor.andrar-sig'),
  ('01938000-0000-7000-8000-000000000701', 'Annika Salo',
   'Annika ställer samma fråga igen och väntar.', 2,
   '[{"type": "paper", "headline": "Hamninspektör uteblev från sitt pass", "area": "farjelaget",
      "body": "Färjelägets hamninspektör kom inte till sitt pass i natt. Hon har inte varit borta en enda natt på elva år."},
     {"type": "opening", "key": "annika.samma-fraga", "from": "Annika Salo", "npc": "annika-salo", "audience": "knows_npc", "nights": 3,
      "title": "Samma fråga igen",
      "text": "Under din dörr ligger en lapp, i samma handstil som förra gången: ”Var är han?” Ingenting mer. Under står ett telefonnummer.",
      "thanks": "Hon svarar inte på det du skrev. Men lappen kommer inte tillbaka."}]',
   'annika-salo', 1, 'annika.samma-fraga')
on conflict do nothing;
-- Har kaj 4 redan startat räknas dragen från starten. Ett avgjort scenario gör inga drag.
update public.scenario_agenda g set due_at = coalesce(s.started_at, now()) + make_interval(days => g.after_nights)
  from public.scenario s
 where s.id = g.scenario_id and s.status = 'active' and g.due_at is null and g.move_key is not null;

-- Stödets marknad: loppet om härolden. Alva Hed är kandidat med seneschalens stöd. Stänger två veckor efter att
-- loppet första gången skapades; en ny driftsättning rör det inte.
insert into public.office_race (chronicle_id, slug, office_kind, title, npc_candidate, npc_weight, closes_at)
values ('01938000-0000-7000-8000-000000000001', 'harold', 'herald', 'Härold', 'alva-hed', 1, now() + interval '14 days')
on conflict do nothing;
insert into public.race_pledge (race_id, npc, candidate_character_id, level)
select r.id, 'carl-holm', null, 1 from public.office_race r
 where r.chronicle_id = '01938000-0000-7000-8000-000000000001' and r.slug = 'harold'
on conflict do nothing;

-- Skattjakten: Tove Svartes saknade blad. Ledtrådarna går från Sista Skiftet via kaj 4 tillbaka till Stadsmuseet.
insert into public.hunt (chronicle_id, slug, title, giver_npc, giver_label, announcement, prize_text, prize_capital,
                         prize_boon, reveal_key, reveal_title, reveal_text, closes_at)
values ('01938000-0000-7000-8000-000000000001', 'det-saknade-bladet', 'Det saknade bladet', 'tove-svarte',
        'Tove Svarte',
        'Ett blad saknas ur Elysiums svarta bok, och Tove Svarte vill ha det tillbaka. Hon säger inte vad som står på det. Den som lämnar fram det får 10 K och Toves skuld. Den som vill börja leta kan fråga sig var man dricker när man inte vill bli sedd vid hovet.',
        '10 K och en mindre tjänst av Tove Svarte', 1000, 'minor', 'tove.bladet', 'Det saknade bladet',
        'Bladet är fyrtio år gammalt. Ett namn är överstruket så hårt att pennan har gått igenom papperet. Under det står, med Toves handstil: ”Får aldrig mer sätta sin fot i Elysium.”',
        now() + interval '21 days')
on conflict do nothing;
insert into public.hunt_clue (hunt_id, n, place_id, title, text)
select h.id, c.n, p.id, c.title, c.text
  from public.hunt h
  join (values
    (1, 'sista-skiftet', 'Nadjas minne',
     'Nadja torkar samma glas länge. ”Bladet? Det revs ut samma natt som de stängde kaj 4 för första gången. Den som rev ut det ville att det skulle följa med vattnet.”'),
    (2, 'kaj-4', 'Under kajkanten',
     'I en plåtlåda fastkilad under kajkanten ligger ett kuvert med Elysiums sigill, brutet. Det är tomt, men någon har skrivit på baksidan: ”Tillbaka där det hör hemma. Bakom ramen i trapphallen.”'),
    (3, 'stadsmuseet', 'Bakom ramen',
     'Bakom den största ramen i trapphallen sitter ett vikt blad fasttejpat. Du har det. Nu återstår bara att lämna fram det.')
  ) as c (n, place, title, text) on true
  join public.place p on p.chronicle_id = h.chronicle_id and p.slug = c.place
 where h.chronicle_id = '01938000-0000-7000-8000-000000000001' and h.slug = 'det-saknade-bladet'
on conflict do nothing;

-- Platserna som kom med steg 7 (20261220170000_platser_som_lever.sql), med beskrivning och bifigurernas tider.
insert into public.place (chronicle_id, slug, name, kind, is_elysium, mood, rules, area_id, map_x, map_y)
select c.id, v.slug, v.name, 'permanent', false, v.mood, v.rules::jsonb, a.id, v.x, v.y
  from public.chronicle c
  cross join (values
    ('nattkliniken', 'Nattkliniken', 'farjelaget', 'Lysrören surrar, och någon har glömt att stänga av radion.',
     '{"fredat": false, "jakt": "begränsad", "tilltrade": "alla"}', 88, 72),
    ('farjeterminalen', 'Färjeterminalen', 'farjelaget', 'Högtalarna ropar ut en avgång som ingen väntar på.',
     '{"fredat": false, "jakt": "begränsad", "tilltrade": "alla"}', 81, 61),
    ('stadsarkivet', 'Stadsarkivet', 'gamla-stan', 'Dammet lägger sig igen så fort dörren stängs.',
     '{"fredat": false, "jakt": false, "tilltrade": "alla"}', 26, 39),
    ('vantsalen', 'Väntsalen', 'centralstationen', 'Bänkarna är för korta för att sova på. Folk försöker ändå.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 47, 50),
    ('varvet', 'Varvet', 'kajerna', 'Kranarna står stilla mot himlen som skelett av något stort.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 69, 46),
    ('sodra-torget', 'Södra torget', 'soderport', 'Nattbussen går om nitton minuter. Det har den gjort länge.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 25, 58)
  ) as v (slug, name, area, mood, rules, x, y)
  join public.district d on d.chronicle_id = c.id
  join public.area a on a.district_id = d.id and a.slug = v.area
 where c.id = '01938000-0000-7000-8000-000000000001'
on conflict do nothing;

update public.place p set description = v.d
  from (values
    ('stadsmuseet', 'Stadsmuseets stora hall är Elysium. Här jagar ingen, här höjer ingen rösten, och Tove Svarte står i dörren och ser vem som kommer.'),
    ('sista-skiftet', 'Klubben under järnvägsbron i Söderport där Nadja står bakom baren. Musiken är för hög för att någon ska höra vad man säger, vilket är meningen.'),
    ('kaj-4', 'Den stängda kajen där någon filmade något natten mot tisdag. Avspärrningsbandet har blåst sönder, men ingen har satt upp nytt.'),
    ('nattkliniken', 'Akutmottagningen vid färjeläget, med väntrum som aldrig är tomt och ett blodlager som räknas varje natt.'),
    ('farjeterminalen', 'Avgångshallen där nattfärjorna går. Bagageskåpen längs väggen har nummer, och några av dem har inte öppnats på månader.'),
    ('stadsarkivet', 'Läsesalen med de höga fönstren. Stängt för allmänheten efter sex, men personalingången låser sig inte ordentligt.'),
    ('vantsalen', 'Centralstationens väntsal, där de som har missat sista tåget och de som inte har någon annanstans att gå sitter på samma bänkar.'),
    ('varvet', 'Det nedlagda varvet norr om kajerna. En container längst ut har fått gardiner. Sheriffen sitter här när natten är slut.'),
    ('sodra-torget', 'Torget i Söderport där nattbussarna vänder. En kiosk, en korvvagn och en bänk som alla har suttit på någon gång.')
  ) as v (slug, d)
 where p.slug = v.slug and p.description = '' and p.chronicle_id = '01938000-0000-7000-8000-000000000001';

-- Bifigurerna går mellan platserna och är aldrig på två ställen samtidigt.
insert into public.npc_presence (npc_id, place_id, from_hour, to_hour)
select n.id, p.id, v.f, v.t
  from (values ('carl-holm', 'stadsarkivet', 4, 6), ('ruth', 'varvet', 3, 6)) as v (npc, place, f, t)
  join public.npc n on n.slug = v.npc and n.chronicle_id = '01938000-0000-7000-8000-000000000001'
  join public.place p on p.slug = v.place and p.chronicle_id = n.chronicle_id
on conflict do nothing;

-- Primogenerna (Björn, 12 december): den äldsta, med lägst generation, i varje klan som har någon i hovet. Ruth för
-- Brujah, fast hon också är sheriff; Henrietta Löwe för Toreador, fast hon också är harpya; Tove Svarte för Ventrue,
-- eftersom furstinnan inte kan vara sin egen klans röst. Ingen Nosferatu har gett sig till känna, och platsen står tom.
insert into public.mandate (office_id, holder_character_id, holder_persona_id)
select o.id, pe.character_id, pe.id
  from public.office o
  join (values ('brujah', 'ruth'), ('toreador', 'henrietta-lowe'), ('ventrue', 'tove-svarte')) v (clan, slug)
    on v.clan = o.scope_clan
  join public.npc n on n.chronicle_id = o.chronicle_id and n.slug = v.slug
  join public.persona pe on pe.id = n.persona_id
 where o.kind = 'primogen' and o.chronicle_id = '01938000-0000-7000-8000-000000000001'
   and not exists (select 1 from public.mandate m where m.office_id = o.id and m.revoked_at is null);

-- Budgivningen avgörs av furstinnan själv om ingen annan går i borgen (Björn, 12 december: säsongerna ska gå att
-- spela till slut i en egen stad).
update public.scenario set fallback_outcome = 'court'
 where id = '01938000-0000-7000-8000-000000000741' and fallback_outcome is null;
