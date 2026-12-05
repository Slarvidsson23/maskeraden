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
