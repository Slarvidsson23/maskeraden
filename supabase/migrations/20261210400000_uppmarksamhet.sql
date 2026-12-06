-- Uppmärksamhet: det som kräver svar av rollen, skilt från det som bara är oläst.
--
-- my_attention() listar rollens öppna skyldigheter: kallelser, föreslagna och åberopade tjänster, vittnesuppdrag,
-- svarsfönster i scener och obesvarade inbjudningar. Samma urval ger navigationens siffra och listan i I natt.
-- En läsmarkering ändrar aldrig en skyldighet. mark_read_ids() markerar bara de poster spelaren har sett.

create or replace function public.my_attention(p_character uuid)
returns table (key text, kind text, title text, detail text, due_at timestamptz, view text, tab text, ref text)
language sql
stable
security definer
set search_path = ''
as $$
  select * from (
    -- Kallelser till förhör som inte har besvarats.
    select 'summons:' || c.id as key, 'summons' as kind, 'Kallelse till förhör' as title,
           coalesce(c.claim ->> 'text', '') || case when c.opened_by_label is not null then ' Från ' || c.opened_by_label || '.' else '' end
             as detail,
           c.deadline as due_at, 'court' as view, 'court' as tab, c.id::text as ref
      from public.court_case c
     where c.subject_character_id = p_character and c.kind = 'summons' and c.status = 'open'
    union all
    -- Ett förslag om en tjänst som den andra parten har lagt fram.
    select 'boon-proposed:' || b.id, 'boon_proposed', 'Ett förslag om en tjänst', b.terms, null::timestamptz, 'court', 'boons', b.id::text
      from public.boon b
     where b.status = 'proposed'
       and ((b.proposed_by = 'creditor' and b.debtor_character_id = p_character)
         or (b.proposed_by = 'debtor' and b.creditor_character_id = p_character))
    union all
    -- En tjänst som har åberopats av den man står i skuld till.
    select 'boon-invoked:' || b.id, 'boon_invoked', 'En tjänst har åberopats', coalesce(b.request, b.terms), b.deadline,
           'court', 'boons', b.id::text
      from public.boon b
     where b.status = 'invoked' and b.debtor_character_id = p_character
    union all
    -- Ombedd att vittna om en tjänst.
    select 'boon-witness:' || b.id, 'boon_witness', 'Du har ombetts vittna om en tjänst', b.terms, null::timestamptz, 'court', 'boons',
           b.id::text
      from public.boon b
     where b.witness_character_id = p_character and b.witness_status = 'pending' and b.status in ('proposed', 'active')
    union all
    -- Ett svarsfönster i en scen.
    select 'window:' || w.id, 'window', 'Något i en scen väntar på ditt svar', '', w.deadline, 'scenes', null::text, w.id::text
      from public.response_window w
     where w.character_id = p_character and w.status = 'open' and w.deadline > now()
    union all
    -- En inbjudan som rollen inte har svarat på.
    select 'event:' || e.id, 'event', 'Inbjudan: ' || e.title, e.description, e.starts_at, 'inbox', 'calendar', e.id::text
      from public.event_invite i
      join public.event e on e.id = i.event_id
     where i.character_id = p_character and e.cancelled_at is null and e.starts_at > now()
       and not exists (select 1 from public.event_rsvp r where r.event_id = e.id and r.character_id = p_character)
  ) x
  where public.owns_character(p_character)
  order by x.due_at nulls last, x.key;
$$;

-- Markera just de poster spelaren har sett som lästa. Andra poster påverkas inte.
create or replace function public.mark_read_ids(p_character uuid, p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.owns_character(p_character) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.observation set read_at = now()
   where recipient_character_id = p_character and read_at is null and id = any (p_ids);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.my_attention(uuid) from public, anon;
grant execute on function public.my_attention(uuid) to authenticated, service_role;
revoke execute on function public.mark_read_ids(uuid, uuid[]) from public, anon;
grant execute on function public.mark_read_ids(uuid, uuid[]) to authenticated, service_role;
