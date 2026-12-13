-- mall: boston-1929
-- epok: 1929
-- prefix: 01938000-0000-7000-8004-
--
-- Giovannikrönikan, del IV: Boston 1929–1999. Krönikan, staden och landet runt den. Familjen Giovanni har köpt sig
-- en kyrka i North End och ett kontor på State Street, och prinsen sitter på Beacon Hill. Allt utom sjukhuset är
-- dolt tills berättelsen för rollen dit.
--
-- Mallen körs bara av build_world('boston-1929'), aldrig som startdata. Varje id börjar med prefixet ovan och
-- krönikans id slutar på 000000000001; build_world byter prefixet och slugget 'boston-1929' mot nya.
-- Allt ska gå att köra igen: on conflict do nothing.

insert into public.chronicle (id, slug, name, era)
values ('01938000-0000-7000-8004-000000000001', 'boston-1929', 'Boston 1929', '1929')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8004-000000000101',
  '01938000-0000-7000-8004-000000000001',
  1, 'Den nya sjukan',
  now(), 'infinity'
)
on conflict do nothing;

insert into public.region (id, chronicle_id, slug, name, kind, description) values
  ('01938000-0000-7000-8004-000000000201', '01938000-0000-7000-8004-000000000001', 'boston', 'Boston', 'city',
   'En hamnstad med irländska poliser, italienska bagerier och Yankeefamiljer som äger allt annat. Spriten är förbjuden och finns överallt.'),
  ('01938000-0000-7000-8004-000000000202', '01938000-0000-7000-8004-000000000001', 'landet', 'Landet', 'landscape',
   'Massachusetts utanför staden: gårdar, skog, en ensam väg och en lada där inga andar vill komma nära.')
on conflict do nothing;

insert into public.place (id, chronicle_id, slug, name, kind, visibility, mood, region_id) values
  ('01938000-0000-7000-8004-000000000301', '01938000-0000-7000-8004-000000000001', 'sjukhuset',
   'Massachusetts General', 'permanent', 'public',
   'Ett sjukhus av granit vid Charles River, med elektriska lampor i korridorerna och nattsköterskor som inte frågar.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000311', '01938000-0000-7000-8004-000000000001', 'st-leonard',
   'S:t Leonards kyrka', 'permanent', 'hidden',
   'Den första italienska kyrkan i New England. Om dagen murgröna och färgat glas. Om natten tillhör den någon annan.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000312', '01938000-0000-7000-8004-000000000001', 'roda-mattan',
   'Röda mattan', 'permanent', 'hidden',
   'En social klubb med gulddekor på tändsticksasken. Bakom den andra dörren: sprit, jazz och en ring i källaren.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000313', '01938000-0000-7000-8004-000000000001', 'columbia-trust',
   'Columbia Trust', 'permanent', 'hidden',
   'En bank i marmor och mässing. Konferensrummet på andra våningen har en bakdörr som vakterna inte tänker på.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000314', '01938000-0000-7000-8004-000000000001', 'north-end',
   'North End', 'permanent', 'hidden',
   'Smala gator, tvätt mellan husen och familjen Giovannis namn på hälften av butikerna, fast ingen säger det högt.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000315', '01938000-0000-7000-8004-000000000001', 'hamnen',
   'Hamnen i East Boston', 'permanent', 'hidden',
   'Kajer, kranar och lagerhus. Allt som kommer till staden kommer förbi här, och någon tar alltid sin del.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000316', '01938000-0000-7000-8004-000000000001', 'beacon-hill',
   'Prinsens hus på Beacon Hill', 'permanent', 'hidden',
   'Tegel, gaslyktor och svarta fönsterluckor. En prins som tror att han är kung Artur, och riddare som tror honom.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000317', '01938000-0000-7000-8004-000000000001', 'chinatown',
   'Chinatown', 'permanent', 'hidden',
   'Ett tehus ovanför en apotekshandel. Kvinnan som äger det säger att hon är galen, och det är en lögn.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000318', '01938000-0000-7000-8004-000000000001', 'domstolen',
   'Den federala domstolen', 'permanent', 'hidden',
   'Pelare och trappor, en jury av tolv och en åklagare som inte går att köpa.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000319', '01938000-0000-7000-8004-000000000001', 'tunnelbanan',
   'Park Street', 'permanent', 'hidden',
   'Den äldsta tunnelbanan i Amerika. På natten går tågen tomma, och i de gamla tunnlarna har någon börjat predika.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000320', '01938000-0000-7000-8004-000000000001', 'lagerhuset',
   'Lagerhuset vid Fort Point', 'permanent', 'hidden',
   'Ett tomt lagerhus vid kanalen. Det är dit de gamla går när de vill tala med någon utan att familjen hör.',
   '01938000-0000-7000-8004-000000000201'),
  ('01938000-0000-7000-8004-000000000321', '01938000-0000-7000-8004-000000000001', 'ladan',
   'Ladan', 'permanent', 'hidden',
   'En övergiven lada två timmar från staden. Under den finns ett hål i de dödas värld som drar till sig varje ande.',
   '01938000-0000-7000-8004-000000000202')
on conflict do nothing;
