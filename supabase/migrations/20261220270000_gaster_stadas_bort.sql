-- Gästkonton städas bort (det som var kvar inför riktiga spelare). Ett gästkonto lever i två dygn. Därefter avslutas
-- dess rollpersoner, och spelservern tar bort kontot i auth när nästa gäst kommer. Vanliga konton rörs aldrig.

create or replace function public.stale_guests(p_limit integer)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select a.id from public.account a
     where a.is_guest and a.created_at < now() - interval '2 days'
     order by a.created_at
     limit greatest(0, least(p_limit, 50))
  loop
    update public.character set status = 'retired', updated_at = now()
     where account_id = r.id and status <> 'retired';
    return next r.id;
  end loop;
end;
$$;
revoke execute on function public.stale_guests(integer) from public, anon, authenticated;
grant execute on function public.stale_guests(integer) to service_role;
