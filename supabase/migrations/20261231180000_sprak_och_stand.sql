-- Språk, läskunnighet och stånd på rollformuläret (G2 i utvecklingsplanen för Giovannikrönikan).
--
-- languages: språken rollen talar, modersmålet först. literate: kan hon läsa och skriva. estate: hennes stånd i
-- äldre epoker (bonde, borgare, präst, adel); null i nutid. Reglerna för hur många språk Språk ger står i
-- regelmotorn (epok.ts) och prövas av spelservern när rollen skapas i en äldre epok.
--
-- Befintliga rollpersoner i Vinterhamn talar svenska, kan läsa och har inget stånd. Kolumnerna läses bara av
-- rollpersonens egen spelare (character_read_own) och av spelservern; ingen ny läsväg öppnas.

alter table public.character
  add column languages text[] not null default '{svenska}'
    check (cardinality(languages) between 1 and 12
           and array_to_string(languages, ',') ~ '^[a-z]{2,24}(,[a-z]{2,24})*$'),
  add column literate boolean not null default true,
  add column estate text check (estate in ('bonde', 'borgare', 'prast', 'adel'));
