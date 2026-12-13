-- Felet 405. PostgREST kör en stable-funktion i en transaktion som bara får läsa. Ingen sådan funktion får därför anropa
-- en funktion som skriver (insert, update eller delete), som current_night gör när natten inte finns än.
begin;
select plan(2);

create temp table skrivande on commit drop as
select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.provolatile = 'v' and p.prosrc ~* '\m(insert\s+into|update\s+public\.|delete\s+from)\M';

select is(
  (select string_agg(distinct s.proname || ' → ' || w.proname, ', ' order by s.proname || ' → ' || w.proname)
     from pg_proc s join pg_namespace n on n.oid = s.pronamespace
     join skrivande w on s.prosrc ~* ('\m' || w.proname || '\s*\(') and s.proname <> w.proname
    where n.nspname = 'public' and s.provolatile in ('s', 'i')),
  null,
  'ingen läsande funktion anropar en som skriver');

select is((select provolatile::text from pg_proc where proname = 'night_compass'), 'v', 'nattens kompass får skapa natten');

select * from finish();
rollback;
