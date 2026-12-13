-- Felet 405 vid laddning. PostgREST kör en funktion som är märkt stable i en transaktion som bara får läsa. Fem
-- läsvägar anropar current_night eller current_chapter, som skapar natten eller kapitlet om det inte finns än. Första
-- laddningen en ny natt försökte därför skriva i en läsande transaktion och fick 25006, som PostgREST svarar 405 på.
-- Funktionerna får skriva. De läser fortfarande bara det de läste förut.
alter function public.night_compass(uuid) volatile;
alter function public.business_list(uuid) volatile;
alter function public.my_empire(uuid) volatile;
alter function public.court_pending(uuid) volatile;
alter function public.seekable_clues(uuid, uuid) volatile;
