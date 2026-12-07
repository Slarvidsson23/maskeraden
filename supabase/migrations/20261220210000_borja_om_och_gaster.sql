-- Börja om, gästläget och de fyra färdiga rollpersonerna (Björn, 7 december).
--
-- Rollpersonen får ett kön (för texterna) och sitt försprång från klanen: vem som redan känner henne, vad hon vet och
-- vad hon redan vet om några i staden. Den som vill göra andra val kan avsluta rollpersonen och börja om i en ny
-- stad. Den som vill pröva utan att registrera sig får ett gästkonto med en färdig rollperson.

alter table public.character add column gender text check (gender in ('kvinna', 'man'));
alter table public.account add column is_guest boolean not null default false;

-- Klanens försprång. p_knows: [{npc, attitude, trust, belief?, note}], p_facts: [{key, title, text}],
-- p_dossier: [{npc, field, body}]. Texterna kommer från spelservern (packages/rules-engine/src/klanstart.ts och
-- packages/content/src/akter.ts).
create or replace function public.start_character(
  p_character uuid, p_gender text, p_knows jsonb, p_facts jsonb, p_dossier jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  k jsonb;
  v_npc uuid;
begin
  update public.character set gender = p_gender where id = p_character;
  for k in select * from jsonb_array_elements(coalesce(p_knows, '[]')) loop
    select id into v_npc from public.npc where chronicle_id = v_chronicle and slug = k ->> 'npc';
    if v_npc is not null then
      perform public.remember(v_npc, p_character, coalesce((k ->> 'attitude')::int, 0), null, k ->> 'note');
      perform public.relate(p_character, k ->> 'npc', coalesce((k ->> 'trust')::int, 0), k ->> 'belief', null);
    end if;
  end loop;
  insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
  select p_character, f ->> 'key', f ->> 'title', f ->> 'text', 'säker', 'Det du visste innan'
    from jsonb_array_elements(coalesce(p_facts, '[]')) f
  on conflict (character_id, key) do nothing;
  insert into public.npc_dossier_fact (character_id, npc_id, field, body)
  select p_character, n.id, d ->> 'field', d ->> 'body'
    from jsonb_array_elements(coalesce(p_dossier, '[]')) d
    join public.npc n on n.chronicle_id = v_chronicle and n.slug = d ->> 'npc'
   where d ->> 'body' is not null and d ->> 'body' <> ''
  on conflict do nothing;
end;
$$;
revoke execute on function public.start_character(uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.start_character(uuid, text, jsonb, jsonb, jsonb) to service_role;

-- Börja om: rollpersonen avslutas. Bara i en egen stad, där ingen annan spelare påverkas. Staden blir kvar som den
-- var, och en ny rollperson får en ny stad.
create or replace function public.retire_character(p_character uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.character c join public.chronicle ch on ch.id = c.chronicle_id
                  where c.id = p_character and c.status = 'active' and ch.mode = 'solo') then
    raise exception 'SOLO' using errcode = 'P0001';
  end if;
  update public.character set status = 'retired', updated_at = now() where id = p_character;
  update public.scene_participant set left_at = now() where character_id = p_character and left_at is null;
end;
$$;
revoke execute on function public.retire_character(uuid) from public, anon, authenticated;
grant execute on function public.retire_character(uuid) to service_role;

-- Gästkonton: hur många som har skapats den senaste timmen, så att spelservern kan sätta ett tak.
create or replace function public.guests_last_hour()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.account where is_guest and created_at > now() - interval '1 hour';
$$;
revoke execute on function public.guests_last_hour() from public, anon, authenticated;
grant execute on function public.guests_last_hour() to service_role;

create or replace function public.mark_guest(p_account uuid, p_signum text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.complete_onboarding(p_account, p_signum);
  update public.account set is_guest = true where id = p_account;
end;
$$;
revoke execute on function public.mark_guest(uuid, text) from public, anon, authenticated;
grant execute on function public.mark_guest(uuid, text) to service_role;
