-- Startdata för lokal utveckling och förhandsmiljöer: Vinterhamn, första kapitlet och tre platser.
-- Inga spelare eller rollpersoner: de skapas genom registrering.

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

update public.place set area_id = (select id from public.area where slug = 'gamla-stan')
 where slug = 'stadsmuseet' and area_id is null;
update public.place set area_id = (select id from public.area where slug = 'soderport')
 where slug = 'sista-skiftet' and area_id is null;
update public.place set area_id = (select id from public.area where slug = 'kajerna')
 where slug = 'kaj-4' and area_id is null;

-- Hovet: ämbeten. Fursten, seneschalen och sheriffen är bifigurer tills spelare tar över.
insert into public.office (chronicle_id, kind, name, piece, scope_clan, sort) values
  ('01938000-0000-7000-8000-000000000001', 'prince', 'Furste', '♔', null, 1),
  ('01938000-0000-7000-8000-000000000001', 'seneschal', 'Seneschal', '♕', null, 2),
  ('01938000-0000-7000-8000-000000000001', 'harpy', 'Harpya', '♗', null, 3),
  ('01938000-0000-7000-8000-000000000001', 'sheriff', 'Sheriff', '♘', null, 4),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Brujah', '♖', 'brujah', 5),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Nosferatu', '♖', 'nosferatu', 6),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Toreador', '♖', 'toreador', 7),
  ('01938000-0000-7000-8000-000000000001', 'primogen', 'Primogen för Ventrue', '♖', 'ventrue', 8)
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
