-- Rykte, epitet, statusar och människorna i tillgångarna (12 december). Allt räknas i rykte-biblioteket
-- (packages/rules-engine/src/rykte.ts och folk.ts) ur en logg av handlingar. Databasen håller loggen, epitetens
-- läge och föreståndarnas mått. Bara rollens egen spelare läser sina rader.

create table public.deed_log (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.character (id) on delete cascade,
  deed text not null check (deed ~ '^[a-z-]{2,40}$'),
  circles text[] not null default '{}',
  night date not null,
  source text,
  created_at timestamptz not null default now()
);
create index deed_log_character on public.deed_log (character_id, night);
alter table public.deed_log enable row level security;
create policy deed_log_read_own on public.deed_log for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.deed_log from anon, authenticated;

create table public.epithet_record (
  character_id uuid not null references public.character (id) on delete cascade,
  epithet text not null check (epithet ~ '^[a-z-]{2,40}$'),
  state text not null check (state in ('viskat', 'fast', 'buret', 'blekt', 'forlorat')),
  since date not null,
  reinforced date not null,
  primary key (character_id, epithet)
);
alter table public.epithet_record enable row level security;
create policy epithet_record_read_own on public.epithet_record for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.epithet_record from anon, authenticated;

-- Föreståndaren: tillit, extra rädsla av hot, vad hen vet om ägaren, senaste besöket och vilket kapitel hen fick
-- lönehöjning och reagerade. Lojaliteten finns redan (keeper_loyalty).
alter table public.business
  add column keeper_trust smallint not null default 1 check (keeper_trust between 0 and 5),
  add column keeper_threat smallint not null default 0 check (keeper_threat between 0 and 5),
  add column keeper_knows text not null default 'vet-inte' check (keeper_knows in ('vet-inte', 'anar', 'vet')),
  add column keeper_contact date,
  add column keeper_raised uuid,
  add column keeper_reacted uuid;

-- Det rollen gör med sitt folk. Spelservern räknar de nya måtten i folk-biblioteket; här prövas att rörelsen är
-- rollens, att lönen bara höjs en gång per kapitel och att ett besök bara räknas en gång per natt.
create or replace function public.business_keeper_act(
  p_character uuid, p_slug text, p_act text, p_loyalty integer, p_trust integer, p_threat integer, p_knows text,
  p_deed text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_chapter uuid;
  v_today date := public.character_date(p_character);
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character for update of bb;
  if b.id is null then
    raise exception 'NOT_OWNER' using errcode = 'P0001';
  end if;
  v_chapter := public.current_chapter(b.chronicle_id);
  if p_act = 'tala' then
    if b.keeper_contact = v_today then
      raise exception 'ALREADY_TODAY' using errcode = 'P0001';
    end if;
    perform public.spend_hours(p_character, 1);
  elsif p_act = 'hoj-lonen' then
    if b.keeper_raised = v_chapter then
      raise exception 'ALREADY_CHAPTER' using errcode = 'P0001';
    end if;
    if coalesce((select capital from public.purse where character_id = p_character), 0) < 100 then
      raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
    end if;
    perform public.purse_add(p_character, v_chapter, 'business', -100, 0, null, 0, b.name || ': högre lön');
  end if;
  update public.business
     set keeper_loyalty = greatest(0, least(5, p_loyalty)),
         keeper_trust = greatest(0, least(5, p_trust)),
         keeper_threat = greatest(0, least(5, p_threat)),
         keeper_knows = p_knows,
         keeper_contact = case when p_act = 'tala' then v_today else keeper_contact end,
         keeper_raised = case when p_act = 'hoj-lonen' then v_chapter else keeper_raised end
   where id = b.id;
  if p_deed is not null then
    insert into public.deed_log (character_id, deed, circles, night, source)
    values (p_character, p_deed, '{}', v_today, 'business:' || p_slug);
  end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.business_keeper_act(uuid, text, text, integer, integer, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.business_keeper_act(uuid, text, text, integer, integer, integer, text, text)
  to service_role;

-- Vad föreståndaren gör vid kapitelskiftet, en gång per kapitel: berättar mer, döljer, pratar, slutar eller anmäler.
create or replace function public.business_keeper_react(
  p_character uuid, p_slug text, p_kind text, p_text text, p_deed text
)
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
  if b.keeper_reacted = v_chapter then
    return;
  end if;
  update public.business
     set keeper_reacted = v_chapter,
         keeper_threat = greatest(0, keeper_threat - 1),
         visibility = case when p_kind = 'pratar' then least(5, visibility + 1) else visibility end,
         keeper_loyalty = case when p_kind = 'slutar' then 2 else keeper_loyalty end,
         keeper_trust = case when p_kind = 'slutar' then 0 else keeper_trust end,
         keeper_knows = case when p_kind = 'slutar' then 'vet-inte' else keeper_knows end,
         level = case when p_kind = 'slutar' then greatest(1, level - 1) else level end
   where id = b.id;
  if p_kind = 'mer' then
    perform public.purse_add(p_character, v_chapter, 'business', 100, 0, null, 0, b.name || ': något extra');
  end if;
  if p_deed is not null then
    insert into public.deed_log (character_id, deed, circles, night, source)
    values (p_character, p_deed, '{}', public.character_date(p_character), 'business:' || p_slug);
  end if;
  if p_text is not null and p_text <> '' then
    v_event := public.new_event(b.chronicle_id, 'business.keeper', 'character', p_character, '{}',
                                jsonb_build_object('system', 'business'));
    perform public.emit(v_event, p_character, null, 'business.keeper',
                        jsonb_build_object('text', p_text, 'kind', p_kind), '{}', 'notice');
  end if;
end;
$$;
revoke execute on function public.business_keeper_react(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.business_keeper_react(uuid, text, text, text, text) to service_role;

-- Epitetens nya läge, och notiserna om det som hände. Ett hovepitet som har fäst blir personans epitet; ett som
-- bleknar eller förloras tas bort därifrån om det står där.
create or replace function public.epithet_save(
  p_character uuid, p_records jsonb, p_events jsonb, p_persona_epithet text, p_clear_epithet text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb;
  v_event bigint;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  delete from public.epithet_record where character_id = p_character
     and epithet not in (select x ->> 'id' from jsonb_array_elements(coalesce(p_records, '[]')) x);
  for r in select * from jsonb_array_elements(coalesce(p_records, '[]')) loop
    insert into public.epithet_record (character_id, epithet, state, since, reinforced)
    values (p_character, r ->> 'id', r ->> 'state', (r ->> 'since')::date, (r ->> 'reinforced')::date)
    on conflict (character_id, epithet) do update
      set state = excluded.state, since = excluded.since, reinforced = excluded.reinforced;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_events, '[]')) loop
    v_event := public.new_event(v_chronicle, 'social.epithet', 'character', p_character, '{}',
                                jsonb_build_object('system', 'social'));
    perform public.emit(v_event, p_character, null, 'social.epithet', r, '{}', 'notice');
  end loop;
  if p_persona_epithet is not null then
    update public.persona set epithet = p_persona_epithet where character_id = p_character and is_primary;
  end if;
  if p_clear_epithet is not null then
    update public.persona set epithet = null
     where character_id = p_character and is_primary and epithet = p_clear_epithet;
  end if;
end;
$$;
revoke execute on function public.epithet_save(uuid, jsonb, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.epithet_save(uuid, jsonb, jsonb, text, text) to service_role;

create or replace function public.run_delayed_consequences()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  n integer := 0;
  v_event bigint;
  v_chronicle uuid;
  v_kept boolean;
  v_promise boolean;
begin
  for d in select * from public.delayed_consequence where done_at is null and run_at <= now()
            for update skip locked loop
    v_promise := d.effects -> 0 ->> 'type' = 'unless';
    v_kept := v_promise and coalesce((select value from public.character_flag
                                       where character_id = d.character_id and key = d.effects -> 0 ->> 'flag'), false);
    if not v_kept then
      -- Ett brutet löfte är en handling som staden minns (rykte-biblioteket).
      if v_promise then
        insert into public.deed_log (character_id, deed, circles, night, source)
        values (d.character_id, 'brot-lofte', '{}', public.character_date(d.character_id), d.source);
      end if;
      perform public.apply_story_effects(d.character_id, case when v_promise then d.effects - 0 else d.effects end,
                                         d.area_slug, d.blood_max, d.title, d.source);
      -- Följder för rörelser verkställs här, eftersom apply_story_effects inte känner dem.
      perform public.business_story_effect(d.character_id, x ->> 'slug', coalesce((x ->> 'loyalty')::int, 0),
                                           coalesce((x ->> 'visibility')::int, 0), coalesce((x ->> 'level')::int, 0),
                                           coalesce((x ->> 'capital')::int, 0), coalesce(x ->> 'note', ''))
         from jsonb_array_elements(d.effects) x
        where x ->> 'type' = 'business';
    end if;
    update public.delayed_consequence set done_at = now() where id = d.id;
    select chronicle_id into v_chronicle from public.character where id = d.character_id;
    if v_kept then
      v_event := public.new_event(v_chronicle, 'story.promise_kept', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.promise_kept',
                          jsonb_build_object('title', d.title, 'text', d.effects -> 0 ->> 'promise'), '{}', 'notice');
    elsif d.note <> '' then
      v_event := public.new_event(v_chronicle, 'story.later', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.later', jsonb_build_object('title', d.title, 'text', d.note),
                          '{}', 'notice');
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  v_rest jsonb := '[]';
  v_applied jsonb := '[]';
  v_ok boolean;
  v_cost integer;
  v_harms integer;
  v_harpy uuid;
  v_harpy_label text;
  v_have integer;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'relation' then
        perform public.relate(p_character, e ->> 'npc', coalesce((e ->> 'trust')::int, 0),
                              coalesce(e ->> 'belief', ''), coalesce(e ->> 'note', ''),
                              coalesce((e ->> 'respect')::int, 0), coalesce((e ->> 'loyalty')::int, 0));
        v_applied := v_applied || jsonb_build_array(e);
      when 'business' then
        v_ok := public.business_story_effect(p_character, e ->> 'slug', coalesce((e ->> 'loyalty')::int, 0),
                                             coalesce((e ->> 'visibility')::int, 0), coalesce((e ->> 'level')::int, 0),
                                             coalesce((e ->> 'capital')::int, 0), coalesce(e ->> 'note', ''));
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', case when v_ok then 'done' else 'unchanged' end));
      when 'capital' then
        -- Något i berättelsen kostar pengar. Har rollen mindre dras det hon har; kvittot säger hur mycket.
        v_cost := least(0, coalesce((e ->> 'amount')::int, 0));
        v_have := coalesce((select capital from public.purse where character_id = p_character), 0);
        v_cost := greatest(v_cost, -greatest(v_have, 0));
        if v_cost < 0 then
          perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'purchase', v_cost, 0, null, 0,
                                   coalesce(e ->> 'note', ''));
        end if;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('paid', -v_cost));
      when 'later' then
        -- Ett löfte får högst ett utfall: ett val som sparas två gånger, eller en scen som körs igen efter en
        -- omladdning, lägger inte till ett andra löfte med samma flagga medan det första står öppet.
        if e -> 'effects' -> 0 ->> 'type' = 'unless'
           and exists (select 1 from public.delayed_consequence d
                        where d.character_id = p_character and d.done_at is null
                          and d.effects -> 0 ->> 'type' = 'unless'
                          and d.effects -> 0 ->> 'flag' = e -> 'effects' -> 0 ->> 'flag') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          v_rest := v_rest || jsonb_build_array(e);
        end if;
      when 'standing' then
        -- Hovets samtal: en statusmarkör för något rollen gjorde inför hovet. Utgivaren är ingen person.
        -- En av stadens harpyor för det vidare; vem beror på händelsen, så att samma sak alltid har samma röst.
        -- Saknas harpyor (en äldre stad) är det samtalen i Elysium.
        select h.character_id, h.label into v_harpy, v_harpy_label
          from (select m.holder_character_id as character_id, pe.display_name || ', Harpya' as label, o.sort
                  from public.office o
                  join public.mandate m on m.office_id = o.id and m.revoked_at is null
                  join public.persona pe on pe.id = m.holder_persona_id
                 where o.chronicle_id = v_chronicle and o.kind = 'harpy') h
         order by md5(coalesce(p_source, '') || (e ->> 'label') || h.sort::text)
         limit 1;
        insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_character_id,
                                          issuer_label, positive, label, event_text, event_key, circle)
        select v_chronicle, p_character, pe.id, v_harpy, coalesce(v_harpy_label, 'Samtalen i Elysium'),
               coalesce((e ->> 'positive')::boolean, true),
               e ->> 'label', e ->> 'event', left(coalesce(p_source, '') || ':' || (e ->> 'label'), 80), 'camarilla'
          from public.persona pe
         where pe.character_id = p_character and pe.is_primary
        on conflict do nothing;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', case when found then 'new' else 'known' end));
      when 'deed' then
        -- En handling i rykte-biblioteket: spelservern räknar rykte, epitet och statusar ur loggen.
        insert into public.deed_log (character_id, deed, circles, night, source)
        values (p_character, e ->> 'deed',
                coalesce((select array_agg(x) from jsonb_array_elements_text(e -> 'circles') x), '{}'),
                public.character_date(p_character), p_source);
        v_applied := v_applied || jsonb_build_array(e);
      when 'affected' then
        -- Någon bär en följd av valet, också under syndens tröskel. Flaggan låter nästa möte känna av det.
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', true)
        on conflict (character_id, key) do update set value = true, set_at = now();
        insert into public.person_trace (character_id, person, key, kind, place, note, source)
        values (p_character, e ->> 'person', e ->> 'key', e ->> 'kind', e ->> 'place', e ->> 'note', p_source);
        -- Långt förfall (P2): upprepade skador ändrar rollens språk och möjligheter före nästa siffra.
        if e ->> 'kind' = 'skada' then
          select count(*)::int into v_harms from public.person_trace
           where character_id = p_character and kind = 'skada';
          if v_harms >= 3 then
            insert into public.character_flag (character_id, key, value) values (p_character, 'forfall.glider', true)
            on conflict (character_id, key) do update set value = true, set_at = now();
          end if;
          if v_harms >= 6 then
            insert into public.character_flag (character_id, key, value) values (p_character, 'forfall.kall', true)
            on conflict (character_id, key) do update set value = true, set_at = now();
          end if;
        end if;
        v_applied := v_applied || jsonb_build_array(e);
      when 'tie_threat' then
        update public.character set tie_threat = coalesce((e ->> 'active')::boolean, false)
         where id = p_character and tie_name is not null and tie_state is distinct from 'forlorat';
        v_applied := v_applied || jsonb_build_array(e);
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_base(p_character, v_rest, p_area_slug, p_blood_max, p_title,
                                                      p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;

-- Rörelsernas lista visar föreståndarens mått för de egna.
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
                                'keeper_knows', b.keeper_knows,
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
