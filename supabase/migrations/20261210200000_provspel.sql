-- Provspel för spelledningen: spola fram till nästa natt för de egna rollpersonerna.
-- Fyller på nattens timmar och låter de egna fördröjda följderna inträffa direkt. Påverkar aldrig någon
-- annans rollperson, och varje användning loggas av spelservern i audit_log.

create or replace function public.staff_test_next_night(p_account uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hours integer := 0;
  v_delayed integer := 0;
  c record;
begin
  for c in select id, chronicle_id from public.character
            where account_id = p_account and status = 'active' and not is_npc loop
    update public.character_night set hours_left = 6
     where character_id = c.id and night_id = public.current_night(c.chronicle_id) and hours_left < 6;
    v_hours := v_hours + (case when found then 1 else 0 end);
    update public.delayed_consequence set run_at = now()
     where character_id = c.id and done_at is null and run_at > now();
  end loop;
  -- Bara de egna följderna är förfallna nu, utöver dem som ändå var det.
  v_delayed := public.run_delayed_consequences();
  return jsonb_build_object('characters', v_hours, 'consequences', v_delayed);
end;
$$;

revoke execute on function public.staff_test_next_night(uuid) from public, anon, authenticated;
grant execute on function public.staff_test_next_night(uuid) to service_role;
