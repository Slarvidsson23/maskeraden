-- mall: karpaterna-1444
-- epok: 1444
-- prefix: 01938000-0000-7000-8001-
--
-- Giovannikrönikan, del I: Karpaterna 1444. Krönikan, dess första akt, landskapet med värdshuset, herresätet och
-- borgen, och vägen genom passet (G3). Bifigurer, gästerna och middagen kommer i G4 och G7 i utvecklingsplanen.
--
-- Mallen körs bara av build_world('karpaterna-1444'), aldrig som startdata. Varje id börjar med prefixet ovan och
-- krönikans id slutar på 000000000001; build_world byter prefixet och slugget 'karpaterna-1444' mot nya.
-- Allt ska gå att köra igen: on conflict do nothing.

insert into public.chronicle (id, slug, name, era)
values ('01938000-0000-7000-8001-000000000001', 'karpaterna-1444', 'Karpaterna 1444', '1444')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8001-000000000101',
  '01938000-0000-7000-8001-000000000001',
  1, 'Inbjudan',
  now(), 'infinity'
)
on conflict do nothing;

-- Landskapet: värdshuset där gästerna väntar, herresätet dit de förs, och borgen på andra sidan passet (G3).
insert into public.region (id, chronicle_id, slug, name, kind, description)
values ('01938000-0000-7000-8001-000000000201', '01938000-0000-7000-8001-000000000001', 'karpaterna', 'Karpaterna',
        'landscape', 'Granskog, pass och borgar, några dagsresor från Brassó.')
on conflict do nothing;

insert into public.place (id, chronicle_id, slug, name, kind, visibility, mood, region_id) values
  ('01938000-0000-7000-8001-000000000301', '01938000-0000-7000-8001-000000000001', 'roda-lammet',
   'Värdshuset Röda lammet', 'permanent', 'public', 'Rök, för mycket ved i spisen och tolv främlingar som väntar.',
   '01938000-0000-7000-8001-000000000201'),
  ('01938000-0000-7000-8001-000000000302', '01938000-0000-7000-8001-000000000001', 'herresatet',
   'Herresätet', 'permanent', 'hidden', 'Stengolv, fuktiga väggar och ljus som någon har tänt i förväg.',
   '01938000-0000-7000-8001-000000000201'),
  ('01938000-0000-7000-8001-000000000303', '01938000-0000-7000-8001-000000000001', 'borgen',
   'Borgen ovanför passet', 'permanent', 'public', 'Höga murar, få fönster och en portvakt som inte frågar två gånger.',
   '01938000-0000-7000-8001-000000000201')
on conflict do nothing;

-- Vägen genom passet spelas som en resescen (packages/content/src/giovanni/karpaterna.ts).
insert into public.route (id, chronicle_id, slug, from_place_id, to_place_id, hours, transport, danger, travel_story)
values ('01938000-0000-7000-8001-000000000401', '01938000-0000-7000-8001-000000000001', 'passet',
        '01938000-0000-7000-8001-000000000301', '01938000-0000-7000-8001-000000000303', 2, 'fot', 2,
        'vagen-till-borgen')
on conflict do nothing;

-- Akt II (G7): Lejonets värdshus, där konspiratörerna gömmer sig, och S:t Timoteus kloster, där Japheth och
-- Cappadocius väntar. Båda är dolda tills berättelsen för rollen dit.
insert into public.place (id, chronicle_id, slug, name, kind, visibility, mood, region_id) values
  ('01938000-0000-7000-8001-000000000304', '01938000-0000-7000-8001-000000000001', 'lejonet',
   'Lejonets värdshus', 'permanent', 'hidden', 'Små talgljus, nya halmstrån på golvet och en värd som inte ser upp.',
   '01938000-0000-7000-8001-000000000201'),
  ('01938000-0000-7000-8001-000000000305', '01938000-0000-7000-8001-000000000001', 'klostret',
   'S:t Timoteus kloster', 'permanent', 'hidden', 'Örter, silvervita blommor i månskenet och mässande röster.',
   '01938000-0000-7000-8001-000000000201')
on conflict do nothing;
