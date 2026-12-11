-- Fjärde omtestet: de som kände rollen innan spelet börjar minns det. Klanens försprång ger dem ett minne
-- (p_knows[].mark, "känner sedan förut"), som bifigurernas repliker och berättelserna läser. I övrigt samma som förut.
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
      perform public.remember(v_npc, p_character, coalesce((k ->> 'attitude')::int, 0), k ->> 'mark', k ->> 'note');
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
