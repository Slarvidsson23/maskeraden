-- Verksamheterna (steg 3): namngivna rörelser som en rollperson äger i hemlighet. Katalogen med estetik, historia och
-- människor står i packages/content/src/verksamheter.ts; här finns bara det som behövs för att räkna.
--
-- Hemligheten är kärnan. Ägaren är källdata och läses aldrig direkt. Andra vet bara det deras rollperson har
-- observerat eller hört: att någon står bakom (anar), ett namn i ett rykte (misstänker) eller ett namn de själva
-- hört ur ägarens mun (vet). Allt läses genom business_list, som bara visar det rollen själv vet.

-- =====================================================================
-- Tabeller
-- =====================================================================

create table public.business (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  area_id uuid not null references public.area (id),
  kind text not null check (kind in ('residential', 'industry', 'science_park', 'mall', 'harbour', 'hospital',
                                     'blood_bank', 'media', 'police', 'city_hall', 'university', 'bank', 'nightlife',
                                     'crime')),
  level smallint not null check (level between 1 and 5),
  name text not null check (length(name) between 2 and 60),
  -- Klaner som får en nivå extra i avkastning.
  clans text[] not null default '{}',
  -- Blodpåsar till ägaren varje kapitel.
  blood smallint not null default 0 check (blood between 0 and 5),
  -- Källdata: vem som äger, och under vilken persona.
  owner_character_id uuid references public.character (id) on delete set null,
  owner_persona_id uuid references public.persona (id) on delete set null,
  acquired_at timestamptz,
  extraction text not null default 'normalt' check (extraction in ('varsamt', 'normalt', 'hart', 'utsugning')),
  -- Kapitel i rad med utsugning. Efter två går något sönder.
  extraction_chapters smallint not null default 0,
  -- Hur mycket staden pratar (0–5). Vid 3 och mer blir det rykten.
  visibility smallint not null default 0 check (visibility between 0 and 5),
  -- Hur lojal människan som driver verksamheten är (0–5).
  keeper_loyalty smallint not null default 3 check (keeper_loyalty between 0 and 5),
  -- Den högsta synlighet som redan blivit ett rykte, så att samma nivå inte ryktas varje natt.
  rumored_level smallint not null default 0,
  unique (chronicle_id, slug),
  check ((owner_character_id is null) = (owner_persona_id is null))
);
alter table public.business enable row level security;
-- Ingen läsning direkt. Ägaren är källdata.
revoke all on public.business from anon, authenticated;

-- Vad en rollperson vet om vem som äger en verksamhet. 1 anar, 2 misstänker, 3 vet.
create table public.business_knowledge (
  character_id uuid not null references public.character (id) on delete cascade,
  business_id uuid not null references public.business (id) on delete cascade,
  level smallint not null check (level between 1 and 3),
  -- Den persona hon tror står bakom. Kan vara ett alias, och kan vara inaktuell.
  persona_id uuid references public.persona (id) on delete set null,
  source text not null default '',
  learned_at timestamptz not null default now(),
  primary key (character_id, business_id)
);
alter table public.business_knowledge enable row level security;
revoke all on public.business_knowledge from anon, authenticated;

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase'));

-- =====================================================================
-- Kunskap
-- =====================================================================

-- Lägg till kunskap. Den högsta nivån står kvar; ett nytt namn ersätter det gamla bara på samma eller högre nivå.
create or replace function public.business_learn(p_character uuid, p_business uuid, p_level integer, p_persona uuid,
                                                 p_source text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.business_knowledge (character_id, business_id, level, persona_id, source)
  values (p_character, p_business, p_level, case when p_level >= 2 then p_persona end, p_source)
  on conflict (character_id, business_id) do update
    set level = greatest(public.business_knowledge.level, excluded.level),
        persona_id = case when excluded.level >= public.business_knowledge.level and excluded.persona_id is not null
                          then excluded.persona_id else public.business_knowledge.persona_id end,
        source = case when excluded.level >= public.business_knowledge.level then excluded.source
                      else public.business_knowledge.source end,
        learned_at = case when excluded.level >= public.business_knowledge.level then now()
                          else public.business_knowledge.learned_at end;
end;
$$;

-- =====================================================================
-- Läsning
-- =====================================================================

-- Katalogen sedd med en rollpersons ögon. Ägaren syns bara för ägaren själv; andra ser det de vet.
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
                                'persona', public.persona_label(p_character, b.owner_persona_id),
                                'clan_fit', (select c.true_clan from public.character c where c.id = p_character)
                                            = any (b.clans))
           else
             jsonb_build_object('slug', b.slug, 'name', b.name, 'area', a.slug, 'level', b.level, 'mine', false,
                                'knowledge', k.level,
                                'suspect', case when k.level >= 2 and k.persona_id is not null
                                                then public.persona_label(p_character, k.persona_id) end,
                                'source', k.source)
           end as x
      from public.business b
      join public.area a on a.id = b.area_id
      join public.character me on me.id = p_character and me.chronicle_id = b.chronicle_id
      left join public.business_knowledge k on k.business_id = b.id and k.character_id = p_character
     where public.owns_character(p_character)
  ) q;
$$;

-- =====================================================================
-- Ägarskap, uttag och skryt
-- =====================================================================

-- Köp in dig i en verksamhet: 5 K per nivå. Står någon redan bakom den får du bara veta just det.
create or replace function public.business_acquire(p_character uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_ch public.character;
  v_price integer;
  v_owned integer;
  v_limit integer;
  v_persona uuid;
begin
  select * into v_ch from public.character where id = p_character;
  select * into b from public.business where chronicle_id = v_ch.chronicle_id and slug = p_slug for update;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if b.owner_character_id = p_character then
    return jsonb_build_object('result', 'mine');
  end if;
  if b.owner_character_id is not null then
    -- Någon har redan handen över den. Mer än så går inte att se härifrån.
    perform public.business_learn(p_character, b.id, 1, null, 'Du försökte köpa in dig');
    return jsonb_build_object('result', 'taken');
  end if;
  select count(*) into v_owned from public.business where owner_character_id = p_character;
  select 1 + least(5, coalesce((backgrounds ->> 'resources')::int, 0)) into v_limit
    from public.character_sheet where character_id = p_character;
  if v_owned >= coalesce(v_limit, 1) then
    raise exception 'BUSINESS_LIMIT' using errcode = 'P0001';
  end if;
  v_price := b.level * 500;
  if (select capital from public.purse where character_id = p_character) < v_price then
    raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  perform public.purse_add(p_character, null, 'purchase', -v_price, 0, null, 0, b.name);
  update public.business
     set owner_character_id = p_character, owner_persona_id = v_persona, acquired_at = now(), extraction = 'normalt',
         extraction_chapters = 0, visibility = 0, keeper_loyalty = 3, rumored_level = 0
   where id = b.id;
  -- Vad andra trodde sig veta gällde någon annan.
  delete from public.business_knowledge where business_id = b.id;
  return jsonb_build_object('result', 'acquired', 'price', v_price);
end;
$$;

create or replace function public.business_set_extraction(p_character uuid, p_slug text, p_level text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if p_level not in ('varsamt', 'normalt', 'hart', 'utsugning') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select b.extraction into v_old from public.business b join public.character c on c.chronicle_id = b.chronicle_id
   where c.id = p_character and b.slug = p_slug and b.owner_character_id = p_character
     for update of b;
  if v_old is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  update public.business
     set extraction = p_level,
         extraction_chapters = case when p_level = 'utsugning' then extraction_chapters else 0 end
   where slug = p_slug and owner_character_id = p_character;
  return v_old;
end;
$$;

-- Skryt i scenen: repliken sägs som vanligt, och de som ser dig vet sedan att du står bakom verksamheten.
-- Den som inte ser dig hör orden men inte vem; hon anar bara. Synligheten ökar med 1.
create or replace function public.business_boast(p_character uuid, p_slug text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_sp public.scene_participant;
  r record;
  v_knew integer := 0;
  v_heard integer := 0;
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into v_sp from public.scene_participant
   where character_id = p_character and left_at is null order by joined_at desc limit 1;
  if v_sp.scene_id is null then
    raise exception 'NOT_PRESENT' using errcode = 'P0001';
  end if;
  perform public.post_in_scene(p_character, v_sp.scene_id, 'say', p_body);
  for r in select distinct sp.character_id from public.scene_participant sp
             join public.character c on c.id = sp.character_id and not c.is_npc
            where sp.scene_id = v_sp.scene_id and sp.left_at is null and sp.character_id <> p_character loop
    if public.perceives(r.character_id, v_sp.scene_id, p_character) then
      perform public.business_learn(r.character_id, b.id, 3, v_sp.persona_id, 'Du hörde det själv');
      v_knew := v_knew + 1;
    else
      perform public.business_learn(r.character_id, b.id, 1, null, 'En röst i mörkret');
      v_heard := v_heard + 1;
    end if;
  end loop;
  update public.business set visibility = least(5, visibility + 1) where id = b.id;
  return jsonb_build_object('knew', v_knew, 'heard', v_heard);
end;
$$;

-- =====================================================================
-- Rykten vid nattbytet
-- =====================================================================

-- Synlighet 3 och 4: staden anar att någon står bakom. Synlighet 5: ett namn går runt.
create or replace function public.business_rumors(p_chronicle uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_claim text;
  v_rumor uuid;
  v_version uuid;
  v_event bigint;
  v_level integer;
  r record;
  n integer := 0;
begin
  -- Den som har tystnat får tala igen nästa gång synligheten stiger.
  update public.business set rumored_level = visibility
   where chronicle_id = p_chronicle and rumored_level > visibility;
  for b in select bb.*, p.display_name from public.business bb
             left join public.persona p on p.id = bb.owner_persona_id
            where bb.chronicle_id = p_chronicle and bb.owner_character_id is not null
              and bb.visibility >= 3 and bb.visibility > bb.rumored_level loop
    v_level := case when b.visibility >= 5 then 2 else 1 end;
    v_claim := case when v_level = 2 then b.display_name || ' sägs ligga bakom ' || b.name || '.'
                    else 'Någon i skuggorna har handen över ' || b.name || '. Folket där har börjat prata.' end;
    insert into public.rumor (chronicle_id) values (p_chronicle) returning id into v_rumor;
    insert into public.rumor_version (rumor_id, teller_label, claim, source_claim)
    values (v_rumor, 'folk som jobbar där', v_claim, '') returning id into v_version;
    v_event := public.new_event(p_chronicle, 'rumor.heard', 'rumor', v_rumor, '{}',
                                jsonb_build_object('system', 'business'));
    for r in select c.id from public.character c
              where c.chronicle_id = p_chronicle and c.status = 'active' and not c.is_npc
                and c.id <> b.owner_character_id
              order by random() limit 3 + b.visibility loop
      insert into public.rumor_hearing (version_id, character_id) values (v_version, r.id) on conflict do nothing;
      perform public.business_learn(r.id, b.id, v_level, b.owner_persona_id, 'Ett rykte');
      perform public.emit(v_event, r.id, null, 'rumor.heard',
                          jsonb_build_object('teller_label', 'folk som jobbar där', 'claim', v_claim, 'source', '',
                                             'version_id', v_version), '{}', 'inbox');
    end loop;
    -- Ägaren får veta att det pratas, men inte vem som hörde.
    perform public.emit(v_event, b.owner_character_id, null, 'business.rumor',
                        jsonb_build_object('name', b.name, 'named', v_level = 2), '{}', 'notice');
    update public.business set rumored_level = b.visibility where id = b.id;
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.business_on_night_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.business_rumors(new.chronicle_id);
  return new;
end;
$$;
create trigger night_business_rumors after update of closed_at on public.night
  for each row when (old.closed_at is null and new.closed_at is not null)
  execute function public.business_on_night_closed();

-- =====================================================================
-- Avkastning vid kapitelskiftet
-- =====================================================================

-- Körs när ekonomin avräknas för ett kapitel (en gång per kapitel). Ingen tionde: fursten vet inte om dem.
create or replace function public.settle_businesses(p_chapter uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  y record;
  v_lvl integer;
  v_factor numeric;
  v_loyal integer;
  v_vis integer;
  v_n integer := 0;
  v_event bigint;
  v_chronicle uuid;
begin
  select chronicle_id into v_chronicle from public.chapter where id = p_chapter;
  for b in select bb.*, c.true_clan, c.status as owner_status from public.business bb
             join public.character c on c.id = bb.owner_character_id
            where bb.chronicle_id = v_chronicle for update of bb loop
    if b.owner_status <> 'active' then
      continue;
    end if;
    select * into y from public.asset_yield(b.kind);
    v_lvl := b.level + case when b.true_clan = any (b.clans) then 1 else 0 end;
    v_factor := case b.extraction when 'varsamt' then 0.5 when 'hart' then 1.5 when 'utsugning' then 2 else 1 end;
    -- En människa som har slutat bry sig ger hälften.
    if b.keeper_loyalty = 0 then
      v_factor := v_factor / 2;
    end if;
    perform public.purse_add(b.owner_character_id, p_chapter, 'business', round(y.capital * v_lvl * v_factor)::int,
                             round(y.influence * v_lvl * v_factor)::int, y.sphere,
                             round(y.intel * v_lvl * v_factor)::int, b.name);
    if b.blood > 0 then
      update public.character_sheet
         set blood_cur = least(blood_max, blood_cur + ceil(b.blood * least(v_factor, 1))::int)
       where character_id = b.owner_character_id;
    end if;
    v_loyal := case b.extraction when 'varsamt' then 1 when 'hart' then -1 when 'utsugning' then -2 else 0 end;
    v_vis := case b.extraction when 'varsamt' then -1 when 'hart' then 1 when 'utsugning' then 2 else 0 end;
    update public.business
       set keeper_loyalty = greatest(0, least(5, keeper_loyalty + v_loyal)),
           visibility = greatest(0, least(5, visibility + v_vis)),
           extraction_chapters = case when extraction = 'utsugning' then extraction_chapters + 1 else 0 end
     where id = b.id;
    -- Två kapitel av utsugning: något går sönder och verksamheten krymper en nivå.
    if b.extraction = 'utsugning' and b.extraction_chapters + 1 >= 2 then
      update public.business set level = greatest(1, level - 1), extraction_chapters = 0 where id = b.id;
      v_event := public.new_event(v_chronicle, 'business.broke', 'chapter', p_chapter, '{}',
                                  jsonb_build_object('system', 'business'));
      perform public.emit(v_event, b.owner_character_id, null, 'business.broke',
                          jsonb_build_object('name', b.name), '{}', 'notice');
    end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

create or replace function public.business_on_settlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.settle_businesses(new.chapter_id);
  return new;
end;
$$;
create trigger economy_settlement_businesses after insert on public.economy_settlement
  for each row execute function public.business_on_settlement();

-- =====================================================================
-- Rättigheter
-- =====================================================================

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.business_learn(uuid, uuid, integer, uuid, text)',
    'public.business_acquire(uuid, text)',
    'public.business_set_extraction(uuid, text, text)',
    'public.business_boast(uuid, text, text)',
    'public.business_rumors(uuid)',
    'public.settle_businesses(uuid)',
    'public.business_on_night_closed()',
    'public.business_on_settlement()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.business_list(uuid) from public, anon;
grant execute on function public.business_list(uuid) to authenticated, service_role;
