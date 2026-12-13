-- Arvet per del (granskningen 13 december). En ny rollperson ärver de förseglade nycklarna från kontots senast
-- avslutade försök, men bara för delar före den hon själv spelar. Annars såg en Camarillaäldste i del III de
-- Sabbatnycklar som en annan rollperson på samma konto hade förseglat när hon spelade del III till slut, och
-- fick Agar Town och Sobeks Sabbathälsning. Rollens egna nycklar och föregångarnas läses som förut.
create or replace function public.legacy_for(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with recursive me as (
    select c.id, c.account_id, c.previous_character_id,
           case ch.era when '1444' then 1 when '1666' then 2 when '1848' then 3 when '1929' then 4 else 99 end
             as part
      from public.character c left join public.chronicle ch on ch.id = c.chronicle_id
     where c.id = p_character
  ),
  ancestors as (
    select c.id, c.previous_character_id, 1 as depth
      from public.character c join me on c.id = me.previous_character_id
    union all
    select c.id, c.previous_character_id, a.depth + 1
      from public.character c join ancestors a on c.id = a.previous_character_id
     where a.depth < 10
  ),
  own_parts as (
    select distinct on (substring(lk.key from '^giovanni-[1-4]')) substring(lk.key from '^giovanni-[1-4]') as part,
           lk.character_id
      from public.legacy_key lk join ancestors a on a.id = lk.character_id
     where lk.sealed_at is not null
     order by substring(lk.key from '^giovanni-[1-4]'), lk.sealed_at desc, lk.id desc
  ),
  latest as (
    select distinct on (substring(lk.key from '^giovanni-[1-4]')) substring(lk.key from '^giovanni-[1-4]') as part,
           lk.character_id
      from public.legacy_key lk, me
     where lk.account_id = me.account_id and lk.sealed_at is not null and lk.character_id <> me.id
       and substring(lk.key from '^giovanni-[1-4]') not in (select part from own_parts)
       and substring(lk.key from '^giovanni-([1-4])')::int < me.part
     order by substring(lk.key from '^giovanni-[1-4]'), lk.sealed_at desc, lk.id desc
  ),
  chosen as (select * from own_parts union all select * from latest)
  select coalesce(jsonb_agg(distinct k.key), '[]')
    from (select lk.key from public.legacy_key lk join chosen c on c.character_id = lk.character_id
           where lk.sealed_at is not null and substring(lk.key from '^giovanni-[1-4]') = c.part
          union all
          select lk.key from public.legacy_key lk, me where lk.character_id = me.id) k;
$$;
revoke execute on function public.legacy_for(uuid) from public, anon, authenticated;
grant execute on function public.legacy_for(uuid) to service_role;
