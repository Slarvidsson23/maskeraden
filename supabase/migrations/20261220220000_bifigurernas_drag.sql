-- Bifigurernas egna drag medan rollen sover. Spelservern väljer dragen ur innehållet (packages/content/src/drag.ts);
-- här bokförs att draget har hänt, dess följder, ett meddelande i telefonen om bifiguren skriver, och en rad i Sedan
-- sist. Varje drag händer en gång per rollperson (samma lista som platsernas händelser).

create or replace function public.npc_move(
  p_character uuid, p_key text, p_npc text, p_text text, p_sms text, p_effects jsonb, p_blood_max integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_npc public.npc;
  v_event bigint;
begin
  select * into v_npc from public.npc where chronicle_id = v_chronicle and slug = p_npc;
  if v_npc.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.place_event_seen (character_id, event_key) values (p_character, p_key);
  if p_effects is not null and jsonb_array_length(p_effects) > 0 then
    perform public.apply_story_effects(p_character, p_effects, null, p_blood_max, v_npc.name, 'npc');
  end if;
  if p_sms is not null and p_sms <> '' then
    insert into public.phone_message (character_id, npc_id, from_me, body, via)
    values (p_character, v_npc.id, false, p_sms, 'sms');
  end if;
  v_event := public.new_event(v_chronicle, 'npc.moved', 'character', p_character, '{}',
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'npc.moved',
                      jsonb_build_object('npc', v_npc.name, 'text', p_text, 'sms', p_sms is not null and p_sms <> ''),
                      '{}', 'feed');
exception when unique_violation then
  raise exception 'ALREADY_SEEN' using errcode = 'P0001';
end;
$$;
revoke execute on function public.npc_move(uuid, text, text, text, text, jsonb, integer) from public, anon, authenticated;
grant execute on function public.npc_move(uuid, text, text, text, text, jsonb, integer) to service_role;
