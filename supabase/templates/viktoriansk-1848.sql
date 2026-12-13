-- mall: viktoriansk-1848
-- epok: 1848
-- prefix: 01938000-0000-7000-8003-
--
-- Giovannikrönikan, del III: London 1848 och Egypten 1882. Krönikan och de tre landskapen: Paris, där
-- Camarillans väg börjar hos Justitiarien; London, där Sabbat förbereder ett anfall och Giovanni letar i en grav;
-- och Egypten, dit graven pekar. Allt utom Justitiariens Elysium är dolt tills berättelsen för rollen dit.
--
-- Mallen körs bara av build_world('viktoriansk-1848'), aldrig som startdata. Varje id börjar med prefixet ovan och
-- krönikans id slutar på 000000000001; build_world byter prefixet och slugget 'viktoriansk-1848' mot nya.
-- Allt ska gå att köra igen: on conflict do nothing.

insert into public.chronicle (id, slug, name, era)
values ('01938000-0000-7000-8003-000000000001', 'viktoriansk-1848', 'London 1848', '1848')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8003-000000000101',
  '01938000-0000-7000-8003-000000000001',
  1, 'Spökhistorien',
  now(), 'infinity'
)
on conflict do nothing;

insert into public.region (id, chronicle_id, slug, name, kind, description) values
  ('01938000-0000-7000-8003-000000000201', '01938000-0000-7000-8003-000000000001', 'paris', 'Paris', 'city',
   'Paris i november 1848: barrikaderna är rivna, men stenarna ligger kvar i högar längs Seine.'),
  ('01938000-0000-7000-8003-000000000202', '01938000-0000-7000-8003-000000000001', 'london', 'London', 'city',
   'Världens största stad: gasljus, kolrök, dimma som går att smaka och fattigkvarter där ingen polis går in.'),
  ('01938000-0000-7000-8003-000000000203', '01938000-0000-7000-8003-000000000001', 'egypten', 'Egypten', 'landscape',
   'Kairo, Alexandria och Nilen upp till Luxor 1882. Öknen är större än alla äldste.')
on conflict do nothing;

insert into public.place (id, chronicle_id, slug, name, kind, visibility, mood, region_id) values
  ('01938000-0000-7000-8003-000000000301', '01938000-0000-7000-8003-000000000001', 'elysiet-vid-seine',
   'Justitiariens Elysium', 'permanent', 'public',
   'Ett hus vid Seine med nya tavlor som skrämmer de gamla: ljus utan konturer, som om målaren hade glömt sina glasögon.',
   '01938000-0000-7000-8003-000000000201'),
  ('01938000-0000-7000-8003-000000000311', '01938000-0000-7000-8003-000000000001', 'st-katharine',
   'Lady Astors hus', 'permanent', 'hidden',
   'Ett stadshus vid S:t Katharine''s Dock, nära Towern. Snidade svarta reliefer som viskar när man går förbi.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000312', '01938000-0000-7000-8003-000000000001', 'woolwich',
   'Valerius herresäte i Woolwich', 'permanent', 'hidden',
   'Rött tegel bakom höga murar med spjut på krönet. Stora hundar längs muren, och en kammarherre som jagar själv.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000313', '01938000-0000-7000-8003-000000000001', 'rattslottet',
   'Råttslottet', 'permanent', 'hidden',
   'En före detta teater i S:t Giles slum. En röd dörr i en gränd, fyra knackningar, och en pjäs som publiken skrattar för högt åt.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000314', '01938000-0000-7000-8003-000000000001', 'sacred-heart',
   'Vår fru av det heliga hjärtat', 'permanent', 'hidden',
   'En kyrka med kupol i Wandsworth, en gammal kyrkogård och en tro som ännu sitter kvar i stenarna.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000315', '01938000-0000-7000-8003-000000000001', 'southwark',
   'Dunsirns bryggeri', 'permanent', 'hidden',
   'Ångvärk, karbad och arbetare som tappar öl hela natten. Kontoren är tysta, och det är något som vaktar dem.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000316', '01938000-0000-7000-8003-000000000001', 'valerius-herrgard',
   'Valerius herrgård vid Themsen', 'permanent', 'hidden',
   'Ett grått stenhus från femtonhundratalet, med en jaktsal på bottenvåningen och en krypta som ingen får gå ner i.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000317', '01938000-0000-7000-8003-000000000001', 'isle-of-dogs',
   'Huset på Isle of Dogs', 'permanent', 'hidden',
   'En förfallen herrgård från sextonhundratalet mitt bland sågverk och tegelbruk, med en kyrkogård där de döda trängs.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000318', '01938000-0000-7000-8003-000000000001', 'agar-town',
   'Blodhuset i Agar Town', 'permanent', 'hidden',
   'Ett lagerhus i stadens värsta slum, utan avlopp och utan polis. Ljudet hörs flera kvarter bort.',
   '01938000-0000-7000-8003-000000000202'),
  ('01938000-0000-7000-8003-000000000321', '01938000-0000-7000-8003-000000000001', 'kairo',
   'Kairo', 'permanent', 'hidden',
   'Moskéer, basarer och en prins utan klan som välkomnar alla som håller hans lagar.',
   '01938000-0000-7000-8003-000000000203'),
  ('01938000-0000-7000-8003-000000000322', '01938000-0000-7000-8003-000000000001', 'alexandria',
   'Alexandria', 'permanent', 'hidden',
   'En hamnstad av grekisk sten och engelska kanoner. Under en rasad moské finns ett hov som drömmer.',
   '01938000-0000-7000-8003-000000000203'),
  ('01938000-0000-7000-8003-000000000323', '01938000-0000-7000-8003-000000000001', 'luxor',
   'Luxor', 'permanent', 'hidden',
   'Templen i Karnak, kungagravarna på andra stranden, och öknen som börjar där odlingarna slutar.',
   '01938000-0000-7000-8003-000000000203'),
  ('01938000-0000-7000-8003-000000000324', '01938000-0000-7000-8003-000000000001', 'eldhovet',
   'Eldhovet', 'permanent', 'hidden',
   'En grotta under öknen, huggen i sandsten, med en järndörr som slår igen bakom gästerna.',
   '01938000-0000-7000-8003-000000000203'),
  ('01938000-0000-7000-8003-000000000325', '01938000-0000-7000-8003-000000000001', 'lasarus-kyrka',
   'Den koptiska kyrkan', 'permanent', 'hidden',
   'En ruin på en korsformad kulle, mitt på en slätt där inga andar finns.',
   '01938000-0000-7000-8003-000000000203')
on conflict do nothing;
