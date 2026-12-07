-- Bedrifter: det rollen har vunnit och åstadkommit, på ett ställe. Avslutade skattjakter flyttar hit från I natt.
-- Allt här är rollens eget: det hon vann, de salonger hon höll, de ämbeten hon har haft och de positiva
-- statusmarkeringar hon har fått. Inget om någon annan.

create or replace function public.my_feats(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then '[]'::jsonb else coalesce((
    select jsonb_agg(f order by f ->> 'at' desc) from (
      select jsonb_build_object('kind', 'hunt', 'title', h.title, 'text', 'Du vann skattjakten. Priset: ' || h.prize_text || '.',
                                'at', h.won_at) as f
        from public.hunt h where h.winner_character_id = p_character
      union all
      select jsonb_build_object('kind', 'salon', 'title', s.title,
                                'text', 'Du höll salong på ' || pl.name || '. Gästerna kom.', 'at', s.night_date)
        from public.salon s join public.place pl on pl.id = s.place_id
       where s.host_character_id = p_character and s.status = 'held'
      union all
      select jsonb_build_object('kind', 'office', 'title', o.name,
                                'text', case when m.revoked_at is null then 'Du håller ämbetet.' else 'Du höll ämbetet.' end,
                                'at', m.valid_from)
        from public.mandate m join public.office o on o.id = m.office_id
       where m.holder_character_id = p_character
      union all
      select jsonb_build_object('kind', 'status', 'title', sm.label, 'text', sm.event_text || ' (' || sm.issuer_label || ')',
                                'at', sm.created_at)
        from public.status_marker sm
       where sm.subject_character_id = p_character and sm.positive and sm.status in ('active', 'consumed')
    ) q
  ), '[]'::jsonb) end;
$$;
revoke execute on function public.my_feats(uuid) from public, anon;
grant execute on function public.my_feats(uuid) to authenticated, service_role;
