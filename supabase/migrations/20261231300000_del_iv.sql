-- Giovannikrönikan, del IV: epoken 1929, nittonhundratalet. Boston 1929, 1959, 1972 och 1999 spelas i samma
-- krönika; tidshoppen mellan akterna sker inne i berättelserna. Mallen boston-1929 läggs in av startdatan
-- (scripts/seed-som-en-sats.sh) som de andra mallarna.
insert into public.era (slug, name, year, default_modules) values
  ('1929', 'Nittonhundratalet', 1929,
   '{"phone": false, "news": "tidning", "currency": "dollar", "businesses": false, "court": false, "hunting": false, "calendar": "akter"}')
on conflict (slug) do nothing;

-- Del IV är krönikans sista del. En omgång är färdig först när del IV är spelad till slut; den som har spelat del
-- III till slut kan gå vidare och räknas som pågående.
create or replace function public.round_open(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.legacy_key lk
     where lk.character_id = p_character and lk.sealed_at is not null
       and lk.key = 'giovanni-4:del-iv-slut'
  );
$$;
revoke execute on function public.round_open(uuid) from public, anon, authenticated;
grant execute on function public.round_open(uuid) to service_role;
