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
