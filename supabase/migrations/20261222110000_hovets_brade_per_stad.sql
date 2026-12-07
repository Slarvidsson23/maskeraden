-- Omtestet 7 december: hovets bräde visade varje ämbete fyra gånger. court_board() läste ämbetena i alla städer, och
-- sedan varje rollperson fick en egen stad finns det lika många furstar som städer. Brädet visar nu bara den egna
-- rollens stad, och bara för den som äger rollen.

drop function if exists public.court_board();

create function public.court_board(p_character uuid)
returns table (office_id uuid, kind text, name text, piece text, scope_clan text, holder_persona_id uuid,
               holder_name text, holder_epithet text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.kind, o.name, o.piece, o.scope_clan, p.id, p.display_name, p.epithet
  from public.office o
  join public.character c on c.id = p_character and c.chronicle_id = o.chronicle_id
  left join public.mandate m on m.office_id = o.id and m.revoked_at is null
  left join public.persona p on p.id = m.holder_persona_id
  where public.owns_character(p_character)
  order by o.sort, o.name;
$$;
revoke execute on function public.court_board(uuid) from public, anon;
grant execute on function public.court_board(uuid) to authenticated, service_role;
