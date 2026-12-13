-- mall: europa-1666
-- epok: 1666
-- prefix: 01938000-0000-7000-8002-
--
-- Giovannikrönikan, del II: Europa 1666. Krönikan, dess första akt och de tre landskapen: Rom, där Grundarna kallar
-- rollen till sig; Jurabergen vid Basel, där Svarta klostret ligger; och London, där elden väntar. Platserna som
-- berättelsen för rollen till är dolda tills dess.
--
-- Mallen körs bara av build_world('europa-1666'), aldrig som startdata. Varje id börjar med prefixet ovan och
-- krönikans id slutar på 000000000001; build_world byter prefixet och slugget 'europa-1666' mot nya.
-- Allt ska gå att köra igen: on conflict do nothing.

insert into public.chronicle (id, slug, name, era)
values ('01938000-0000-7000-8002-000000000001', 'europa-1666', 'Europa 1666', '1666')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8002-000000000101',
  '01938000-0000-7000-8002-000000000001',
  1, 'Kallelsen',
  now(), 'infinity'
)
on conflict do nothing;

insert into public.region (id, chronicle_id, slug, name, kind, description) values
  ('01938000-0000-7000-8002-000000000201', '01938000-0000-7000-8002-000000000001', 'rom', 'Rom', 'city',
   'Den eviga staden 1666: palats och slum, Tibern som sopränna och Peterskyrkans skugga över floden.'),
  ('01938000-0000-7000-8002-000000000202', '01938000-0000-7000-8002-000000000001', 'jura', 'Jurabergen', 'landscape',
   'Basel vid Rhen, granskog och en klippa där ett gammalt kloster står med portarna öppna.'),
  ('01938000-0000-7000-8002-000000000203', '01938000-0000-7000-8002-000000000001', 'london', 'London', 'city',
   'Trähus med halmtak, trånga gränder innanför muren och salonger på Strand. Pesten har just släppt taget.')
on conflict do nothing;

insert into public.place (id, chronicle_id, slug, name, kind, visibility, mood, region_id) values
  ('01938000-0000-7000-8002-000000000301', '01938000-0000-7000-8002-000000000001', 'casa-hardestadt',
   'Casa Hardestadt', 'permanent', 'public',
   'Rosa stuckmurar, järngrindar med ett motto i smidet och ett hus där ingen tänder ljus på övervåningen.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000302', '01938000-0000-7000-8002-000000000001', 'via-frattina',
   'Bokhandeln på Via Frattina', 'permanent', 'public',
   'Gula fönsterluckor, lukten av trycksvärta och en disk med pistoler i lådan.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000303', '01938000-0000-7000-8002-000000000001', 'tre-lejonen',
   'Värdshuset De tre lejonen', 'permanent', 'public',
   'Legoknektar, krossade krus och en värd som tar en femtedel av varje anställning.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000304', '01938000-0000-7000-8002-000000000001', 'judiska-kvarteret',
   'Adonijahs hus', 'permanent', 'public',
   'Krokiga gränder väster om Kapitolium, papper överallt och lera vid tröskeln.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000305', '01938000-0000-7000-8002-000000000001', 'casa-giovanni',
   'Huset Giovanni', 'permanent', 'public',
   'Högre upp på kullen än Grundarna, utan grind. Någon ser dig hela vägen fram till dörren.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000306', '01938000-0000-7000-8002-000000000001', 'lagret',
   'Giovannis lager vid Tibern', 'permanent', 'public',
   'Det enda lagret i Rom där männen arbetar hela natten.',
   '01938000-0000-7000-8002-000000000201'),
  ('01938000-0000-7000-8002-000000000311', '01938000-0000-7000-8002-000000000001', 'basel',
   'Basel', 'permanent', 'hidden',
   'Kullersten, korsvirke och lyktbärare. Häxbålen svalnade för fyra år sedan.',
   '01938000-0000-7000-8002-000000000202'),
  ('01938000-0000-7000-8002-000000000312', '01938000-0000-7000-8002-000000000001', 'svarta-klostret',
   'Svarta klostret', 'permanent', 'hidden',
   'Ett före detta augustinerkloster på en klippa. Portarna står öppna trots vargarna.',
   '01938000-0000-7000-8002-000000000202'),
  ('01938000-0000-7000-8002-000000000321', '01938000-0000-7000-8002-000000000001', 'rosewood',
   'Värdshuset Rosewood', 'permanent', 'hidden',
   'Rent, osmyckat och fullt av köpmän. Krogen hör till någon som inte syns om dagen.',
   '01938000-0000-7000-8002-000000000203'),
  ('01938000-0000-7000-8002-000000000322', '01938000-0000-7000-8002-000000000001', 'strand',
   'Strand', 'permanent', 'hidden',
   'Herresäten ned mot Themsen, kaffehus och salonger.',
   '01938000-0000-7000-8002-000000000203'),
  ('01938000-0000-7000-8002-000000000323', '01938000-0000-7000-8002-000000000001', 'lombard-street',
   'Lombard Street', 'permanent', 'hidden',
   'Venetianska bankhus, ett lager vid floden och en krog där björnar hetsas.',
   '01938000-0000-7000-8002-000000000203')
on conflict do nothing;
