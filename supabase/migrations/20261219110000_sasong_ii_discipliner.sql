-- Säsong II: Animalism, Dementation och Thaumaturgy (Path of Blood) i scenen. Blodet som förmågorna kostar, och det
-- som Blodets vrede tvingar målet att spendera, dras här. Utfallet har redan sparats av record_discipline_use.
create or replace function public.discipline_blood(p_actor uuid, p_cost integer, p_drain jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb;
begin
  if p_cost > 0 then
    update public.character_sheet set blood_cur = greatest(0, blood_cur - p_cost) where character_id = p_actor;
  end if;
  for d in select * from jsonb_array_elements(coalesce(p_drain, '[]'::jsonb)) loop
    update public.character_sheet
       set blood_cur = greatest(0, blood_cur - least(5, greatest(0, (d ->> 'amount')::int)))
     where character_id = (d ->> 'characterId')::uuid;
  end loop;
end;
$$;
revoke execute on function public.discipline_blood(uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.discipline_blood(uuid, integer, jsonb) to service_role;
