-- Personalen under föreståndaren (12 december): en anställd per verksamhet som ser ägaren genom föreståndaren. Den
-- anställda slutar när föreståndaren gör det, eller när uttaget är hårt och föreståndaren är bitter, på väg eller en
-- fara; då börjar någon ny som inte vet något. Bara ägaren ser vem som arbetar där.

alter table public.business
  add column staff_turnover smallint not null default 0 check (staff_turnover between 0 and 50),
  add column staff_reacted uuid;

-- Vad personalen gör vid kapitelskiftet, en gång per kapitel. Spelservern avgör ur folk-biblioteket om hen slutar.
create or replace function public.business_staff_react(p_character uuid, p_slug text, p_left boolean, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_chapter uuid;
  v_event bigint;
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character for update of bb;
  if b.id is null then
    return;
  end if;
  v_chapter := public.current_chapter(b.chronicle_id);
  if b.staff_reacted is not distinct from v_chapter then
    return;
  end if;
  update public.business
     set staff_reacted = v_chapter,
         staff_turnover = case when p_left then least(50, staff_turnover + 1) else staff_turnover end
   where id = b.id;
  if p_left and p_text is not null and p_text <> '' then
    v_event := public.new_event(b.chronicle_id, 'business.staff', 'character', p_character, '{}',
                                jsonb_build_object('system', 'business'));
    perform public.emit(v_event, p_character, null, 'business.staff', jsonb_build_object('text', p_text), '{}',
                        'notice');
  end if;
end;
$$;
revoke execute on function public.business_staff_react(uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.business_staff_react(uuid, text, boolean, text) to service_role;

-- Rörelselistan (från 20261230100000_rykte_och_folket): ägaren ser också hur många som har slutat.
create or replace function public.business_list(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(x order by x ->> 'area', x ->> 'name'), '[]'::jsonb) from (
    select case when b.owner_character_id = p_character then
             jsonb_build_object('slug', b.slug, 'name', b.name, 'area', a.slug, 'level', b.level, 'mine', true,
                                'extraction', b.extraction, 'visibility', b.visibility,
                                'loyalty', b.keeper_loyalty, 'extraction_chapters', b.extraction_chapters,
                                'keeper_trust', b.keeper_trust, 'keeper_threat', b.keeper_threat,
                                'keeper_knows', b.keeper_knows, 'staff_turnover', b.staff_turnover,
                                'keeper_talked_today', b.keeper_contact = public.character_date(p_character),
                                'keeper_raised', b.keeper_raised = public.current_chapter(b.chronicle_id),
                                'persona', public.persona_label(p_character, b.owner_persona_id),
                                'clan_fit', (select c.true_clan from public.character c where c.id = p_character)
                                            = any (b.clans))
           else
             jsonb_build_object('slug', b.slug, 'name', b.name, 'area', a.slug, 'level', b.level, 'mine', false,
                                'knowledge', k.level,
                                'suspect', case when k.level >= 2 and k.persona_id is not null
                                                then public.persona_label(p_character, k.persona_id) end,
                                'source', k.source,
                                'seen', (select s.how from public.business_seen s
                                          where s.character_id = p_character and s.business_id = b.id))
           end as x
      from public.business b
      join public.area a on a.id = b.area_id
      join public.character me on me.id = p_character and me.chronicle_id = b.chronicle_id
      left join public.business_knowledge k on k.business_id = b.id and k.character_id = p_character
     where public.owns_character(p_character)
       -- Bara det rollen har sett, hört om eller äger.
       and (b.owner_character_id = p_character or k.level is not null
            or exists (select 1 from public.business_seen s where s.character_id = p_character and s.business_id = b.id))
  ) q;
$$;
