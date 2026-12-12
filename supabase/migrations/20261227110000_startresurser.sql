-- Startresurser för de färdiga rollpersonerna (genomspelningarna 12 december): var och en börjar med en människa som
-- redan arbetar för henne, någon hon kände innan förvandlingen. Det gör tjänarnas motor synlig från första natten.
-- Ingen lön dras och inga timmar går åt: det är en del av rollens start, som klanens försprång.
create or replace function public.retainer_start(p_character uuid, p_key text, p_name text, p_who text, p_skills jsonb)
returns uuid
language sql
security definer
set search_path = ''
as $$
  insert into public.retainer (character_id, key, name, who, kind, approved, skills)
  values (p_character, p_key, p_name, p_who, 'servant', false, p_skills)
  on conflict (character_id, key) do nothing
  returning id;
$$;
revoke execute on function public.retainer_start(uuid, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.retainer_start(uuid, text, text, text, jsonb) to service_role;
