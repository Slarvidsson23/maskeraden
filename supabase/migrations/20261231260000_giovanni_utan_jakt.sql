-- Provspelet 13 december: Giovannikrönikans mallar har inga jaktmarker och inget hov i Vinterhamns mening, men
-- epokerna hade jakt och (1666) hov påslaget. Jakten pekade på ingenting och hovets sida var tom. Blodet kommer nu
-- ur berättelserna, och modulerna stängs av i epokerna.
update public.era
   set default_modules = default_modules || '{"hunting": false, "court": false}'::jsonb
 where slug in ('1444', '1666');
