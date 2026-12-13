-- Giovannikrönikan, del III (G10): epoken 1848, viktoriansk tid. London 1848 och Egypten 1882 spelas i samma
-- krönika; tidshoppet mellan dem sker inne i berättelsen. Mallen viktoriansk-1848 läggs in av startdatan
-- (scripts/seed-som-en-sats.sh) som de andra mallarna.
insert into public.era (slug, name, year, default_modules) values
  ('1848', 'Viktoriansk tid', 1848,
   '{"phone": false, "news": "pamfletter", "currency": "pund", "businesses": false, "court": false, "hunting": false, "calendar": "akter"}')
on conflict (slug) do nothing;
