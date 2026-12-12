-- Harpyorna i städerna som fanns före 12 december. En ny stad får dem ur startdatan; en äldre stad får samma fyra
-- kopierade ur startstaden, med egna id:n: rollperson, rollblad, persona, bifigur, var de brukar finnas, ämbete och
-- mandat. Kör bara där de saknas, så att migrationen går att köra igen.
create or replace function public.backfill_harpies()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer := 0;
  t constant uuid := '01938000-0000-7000-8000-000000000001';
  c record;
  h record;
  v_char uuid;
  v_persona uuid;
  v_office uuid;
begin
  if not exists (select 1 from public.npc where chronicle_id = t and slug = 'henrietta-lowe') then
    return 0; -- startdatan har inte körts än; den ger harpyorna själv
  end if;
  for c in select ch.id from public.chronicle ch
            where ch.id <> t
              and not exists (select 1 from public.npc n where n.chronicle_id = ch.id and n.slug = 'henrietta-lowe')
  loop
    for h in select n.slug, n.name, n.short_desc, n.kind, n.persona_id, pe.character_id, o.sort
               from public.npc n
               join public.persona pe on pe.id = n.persona_id
               join public.mandate m on m.holder_persona_id = pe.id and m.revoked_at is null
               join public.office o on o.id = m.office_id and o.kind = 'harpy'
              where n.chronicle_id = t
                and n.slug in ('henrietta-lowe', 'felix-ahlgren', 'oscar-rehn', 'margit-sjoo')
    loop
      v_char := public.uuid_v7();
      v_persona := public.uuid_v7();
      insert into public.character
      select * from jsonb_populate_record(null::public.character,
        (select to_jsonb(x) from public.character x where x.id = h.character_id)
          || jsonb_build_object('id', v_char, 'chronicle_id', c.id));
      insert into public.character_sheet
      select * from jsonb_populate_record(null::public.character_sheet,
        (select to_jsonb(x) from public.character_sheet x where x.character_id = h.character_id)
          || jsonb_build_object('character_id', v_char));
      insert into public.persona
      select * from jsonb_populate_record(null::public.persona,
        (select to_jsonb(x) from public.persona x where x.id = h.persona_id)
          || jsonb_build_object('id', v_persona, 'character_id', v_char));
      insert into public.npc (chronicle_id, slug, name, short_desc, kind, persona_id)
      values (c.id, h.slug, h.name, h.short_desc, h.kind, v_persona)
      on conflict (chronicle_id, slug) do nothing;
      insert into public.npc_presence (npc_id, place_id, from_hour, to_hour)
      select n2.id, p2.id, pr.from_hour, pr.to_hour
        from public.npc_presence pr
        join public.npc n1 on n1.id = pr.npc_id and n1.chronicle_id = t and n1.slug = h.slug
        join public.place p1 on p1.id = pr.place_id
        join public.place p2 on p2.chronicle_id = c.id and p2.slug = p1.slug
        join public.npc n2 on n2.chronicle_id = c.id and n2.slug = h.slug
      on conflict do nothing;
      select id into v_office from public.office where chronicle_id = c.id and kind = 'harpy' and sort = h.sort;
      if v_office is null then
        insert into public.office (chronicle_id, kind, name, piece, scope_clan, sort)
        values (c.id, 'harpy', 'Harpya', '♗', null, h.sort)
        returning id into v_office;
      end if;
      if not exists (select 1 from public.mandate where office_id = v_office and revoked_at is null) then
        insert into public.mandate (office_id, holder_character_id, holder_persona_id) values (v_office, v_char, v_persona);
      end if;
      n := n + 1;
    end loop;
  end loop;
  return n;
end;
$$;
revoke execute on function public.backfill_harpies() from public, anon, authenticated;

select public.backfill_harpies();
