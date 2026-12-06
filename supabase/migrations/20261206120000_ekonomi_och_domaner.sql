-- Ekonomi och domäner, grund (E1.10): tillgångar, kapital, inflytande, underrättelser, erkända domäner,
-- avkastning, furstens tionde och underhåll vid kapitelskiftet. Talen följer regelmotorns economy.ts.

-- =====================================================================
-- Tillgångar och domäner
-- =====================================================================

create table public.asset (
  id uuid primary key default public.uuid_v7(),
  area_id uuid not null references public.area (id) on delete cascade,
  kind text not null check (kind in ('residential', 'industry', 'science_park', 'mall', 'harbour', 'hospital',
                                     'blood_bank', 'media', 'police', 'city_hall', 'university', 'bank', 'nightlife',
                                     'crime')),
  level smallint not null check (level between 1 and 5),
  name text not null check (length(name) between 2 and 60)
);
alter table public.asset enable row level security;
-- Tillgångarna är allmänt kända i staden.
create policy asset_read on public.asset for select to authenticated using (true);
revoke insert, update, delete on public.asset from anon, authenticated;

alter table public.area add column holder_character_id uuid references public.character (id),
                        add column holder_persona_id uuid references public.persona (id),
                        add column recognized_at timestamptz,
                        add column control smallint not null default 3 check (control between 0 and 10),
                        add column upkeep_missed smallint not null default 0;

-- Avkastning per nivå och kapitel, i hundradelar (samma tabell som ASSETS i regelmotorn).
create or replace function public.asset_yield(p_kind text)
returns table (capital integer, influence integer, sphere text, intel integer)
language sql
immutable
set search_path = ''
as $$
  select t.c, t.i, t.s, t.u from (values
    ('residential', 0, 0, 'gatan', 50), ('industry', 200, 100, 'industri', 0), ('science_park', 100, 100, 'akademi', 100),
    ('mall', 200, 100, 'finans', 0), ('harbour', 200, 100, 'industri', 0), ('hospital', 100, 100, 'halsa', 0),
    ('blood_bank', 0, 0, null, 0), ('media', 100, 100, 'media', 100), ('police', 0, 100, 'rattsvasende', 0),
    ('city_hall', 0, 200, 'politik', 0), ('university', 0, 100, 'akademi', 100), ('bank', 300, 100, 'finans', 0),
    ('nightlife', 100, 50, 'gatan', 50), ('crime', 200, 100, 'gatan', 0)
  ) t(kind, c, i, s, u)
  where t.kind = p_kind;
$$;

-- =====================================================================
-- Plånboken
-- =====================================================================

create table public.purse (
  character_id uuid primary key references public.character (id) on delete cascade,
  -- Allt i hundradelar, så att bråkdelar sparas till nästa kapitel.
  capital integer not null default 0,
  influence jsonb not null default '{}',
  intel integer not null default 0,
  home_sphere text not null default 'politik'
    check (home_sphere in ('politik', 'rattsvasende', 'media', 'finans', 'industri', 'halsa', 'akademi', 'gatan')),
  upkeep_warned boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.purse enable row level security;
create policy purse_read_own on public.purse for select to authenticated using (public.owns_character(character_id));
revoke insert, update, delete on public.purse from anon, authenticated;

create table public.economy_ledger (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  chapter_id uuid references public.chapter (id),
  kind text not null check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift',
                                     'start')),
  capital integer not null default 0,
  influence integer not null default 0,
  sphere text,
  intel integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index economy_ledger_character on public.economy_ledger (character_id, created_at desc);
alter table public.economy_ledger enable row level security;
create policy economy_ledger_read_own on public.economy_ledger for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.economy_ledger from anon, authenticated;

create table public.economy_settlement (
  chapter_id uuid primary key references public.chapter (id),
  settled_at timestamptz not null default now()
);
alter table public.economy_settlement enable row level security;
revoke all on public.economy_settlement from anon, authenticated;

-- Startkapital efter Resources när rollbladet skapas.
create or replace function public.purse_on_sheet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start integer := (array[0, 2, 4, 7, 11, 16])[least(5, greatest(0, coalesce((new.backgrounds ->> 'resources')::int, 0))) + 1] * 100;
begin
  insert into public.purse (character_id, capital) values (new.character_id, v_start) on conflict do nothing;
  if v_start > 0 then
    insert into public.economy_ledger (character_id, kind, capital, note)
    values (new.character_id, 'start', v_start, 'Startkapital');
  end if;
  return new;
end;
$$;
create trigger character_sheet_purse after insert on public.character_sheet
  for each row execute function public.purse_on_sheet();
insert into public.purse (character_id) select character_id from public.character_sheet on conflict do nothing;

-- =====================================================================
-- Kapitelavräkning
-- =====================================================================

create or replace function public.purse_add(
  p_character uuid, p_chapter uuid, p_kind text, p_capital integer, p_influence integer, p_sphere text, p_intel integer,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.purse (character_id) values (p_character) on conflict do nothing;
  update public.purse
     set capital = capital + p_capital,
         influence = case when p_sphere is null or p_influence = 0 then influence
                          else jsonb_set(influence, array[p_sphere],
                                         to_jsonb(coalesce((influence ->> p_sphere)::int, 0) + p_influence)) end,
         intel = intel + p_intel,
         updated_at = now()
   where character_id = p_character;
  if p_capital <> 0 or p_influence <> 0 or p_intel <> 0 then
    insert into public.economy_ledger (character_id, chapter_id, kind, capital, influence, sphere, intel, note)
    values (p_character, p_chapter, p_kind, p_capital, p_influence, p_sphere, p_intel, p_note);
  end if;
end;
$$;

-- Steg 2 i kapitelskiftet för ekonomin: avkastning, tionde, personlig inkomst, underhåll och färskvara.
-- Körs bara en gång per kapitel (T39).
create or replace function public.settle_economy(p_chronicle uuid, p_chapter uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prince uuid;
  a record;
  y record;
  c record;
  v_cap integer;
  v_tithe integer;
  v_resources integer;
  v_areas integer;
  v_upkeep integer;
  v_haven integer;
  v_purse public.purse;
  v_n integer := 0;
  v_sph text;
  v_event bigint;
  v_before integer;
begin
  insert into public.economy_settlement (chapter_id) values (p_chapter) on conflict do nothing;
  if not found then
    return 0;
  end if;
  select m.holder_character_id into v_prince from public.mandate m join public.office o on o.id = m.office_id
   where o.chronicle_id = p_chronicle and o.kind = 'prince' and m.revoked_at is null;

  -- Avkastning från tillgångarna till den som har domänen. Halv avkastning vid Exponering 7 eller mer.
  for a in select ar.*, s.level, s.kind as asset_kind, s.name as asset_name
             from public.area ar join public.district d on d.id = ar.district_id and d.chronicle_id = p_chronicle
             join public.asset s on s.area_id = ar.id
            where ar.status = 'domain' and ar.holder_character_id is not null loop
    select * into y from public.asset_yield(a.asset_kind);
    v_cap := (y.capital * a.level) / (case when a.exposure >= 7 then 2 else 1 end);
    -- Furstens tionde, 10 % av kapitalet från första ledets domäner (T38).
    v_tithe := round(v_cap * 0.1);
    perform public.purse_add(a.holder_character_id, p_chapter, 'yield', v_cap - v_tithe,
                             (y.influence * a.level) / (case when a.exposure >= 7 then 2 else 1 end), y.sphere,
                             (y.intel * a.level) / (case when a.exposure >= 7 then 2 else 1 end),
                             a.asset_name || ', ' || a.name);
    if v_prince is not null and v_tithe > 0 and v_prince <> a.holder_character_id then
      perform public.purse_add(v_prince, p_chapter, 'tithe_received', v_tithe, 0, null, 0, 'Tionde från ' || a.name);
      insert into public.economy_ledger (character_id, chapter_id, kind, capital, note)
      values (a.holder_character_id, p_chapter, 'tithe_paid', -v_tithe, 'Furstens tionde, ' || a.name);
    end if;
  end loop;

  for c in select ch.id, s.backgrounds, s.character_id from public.character ch
             join public.character_sheet s on s.character_id = ch.id
            where ch.chronicle_id = p_chronicle and ch.status = 'active' loop
    insert into public.purse (character_id) values (c.id) on conflict do nothing;
    v_resources := least(5, greatest(0, coalesce((c.backgrounds ->> 'resources')::int, 0)));
    select * into v_purse from public.purse where character_id = c.id;
    -- Personlig inkomst. Nyinkomst stannar vid taket (Resources + 1) × 20 K.
    v_before := v_purse.capital;
    perform public.purse_add(c.id, p_chapter, 'income',
      greatest(0, least((array[0, 2, 4, 7, 11, 16])[v_resources + 1] * 100, (v_resources + 1) * 2000 - v_before)),
      least(5, coalesce((c.backgrounds ->> 'influence')::int, 0)) * 100, v_purse.home_sphere,
      least(5, coalesce((c.backgrounds ->> 'contacts')::int, 0)) * 100, 'Backgrounds');

    -- Underhåll: tillhåll först, sedan områden (2 K för det första, sedan 3, 4, 5 …).
    select count(*) into v_areas from public.area where holder_character_id = c.id and status = 'domain';
    select coalesce(sum(security), 0) * 100 into v_haven from public.haven where character_id = c.id;
    v_upkeep := v_haven + (v_areas * 2 + (v_areas * (v_areas - 1)) / 2) * 100;
    select * into v_purse from public.purse where character_id = c.id;
    if v_upkeep > 0 then
      if v_purse.capital >= v_upkeep then
        perform public.purse_add(c.id, p_chapter, 'upkeep', -v_upkeep, 0, null, 0, 'Underhåll');
        update public.purse set upkeep_warned = false where character_id = c.id;
        update public.area set upkeep_missed = 0 where holder_character_id = c.id;
      elsif not v_purse.upkeep_warned then
        -- Första gången: en förvarning. Ingenting tas bort direkt.
        update public.purse set upkeep_warned = true where character_id = c.id;
        v_event := public.new_event(p_chronicle, 'economy.warning', 'character', c.id, '{}',
                                    jsonb_build_object('system', 'economy'));
        perform public.emit(v_event, c.id, null, 'economy.upkeep_warning',
                            jsonb_build_object('needed', v_upkeep, 'have', v_purse.capital), '{}', 'notice');
      else
        -- Andra gången i rad: förvaltningen förfaller, −1 kontroll. Vid 0 blir området ledigt.
        update public.area set control = greatest(0, control - 1), upkeep_missed = upkeep_missed + 1
         where holder_character_id = c.id and status = 'domain';
        update public.area set status = 'vacant', holder_character_id = null, holder_persona_id = null,
                               recognized_at = null, control = 3, upkeep_missed = 0
         where holder_character_id = c.id and status = 'domain' and control = 0;
        v_event := public.new_event(p_chronicle, 'economy.lapse', 'character', c.id, '{}',
                                    jsonb_build_object('system', 'economy'));
        perform public.emit(v_event, c.id, null, 'economy.upkeep_lapse', '{}', '{}', 'notice');
      end if;
    end if;

    -- Färskvara: inflytande och underrättelser över 3 försvinner.
    select * into v_purse from public.purse where character_id = c.id;
    for v_sph in select key from jsonb_each(v_purse.influence) where value::int > 300 loop
      insert into public.economy_ledger (character_id, chapter_id, kind, influence, sphere, note)
      values (c.id, p_chapter, 'spoiled', 300 - (v_purse.influence ->> v_sph)::int, v_sph, 'Oanvänt inflytande');
      update public.purse set influence = jsonb_set(influence, array[v_sph], '300') where character_id = c.id;
    end loop;
    if v_purse.intel > 300 then
      insert into public.economy_ledger (character_id, chapter_id, kind, intel, note)
      values (c.id, p_chapter, 'spoiled', 300 - v_purse.intel, 'Oanvända underrättelser');
      update public.purse set intel = 300 where character_id = c.id;
    end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

-- =====================================================================
-- Domäner vid hovet
-- =====================================================================

alter table public.court_case drop constraint if exists court_case_kind_check;
alter table public.court_case add constraint court_case_kind_check check (kind in ('presentation', 'domain'));

-- Söka erkännande för ett ledigt område. Högst 1 + Status + Domain områden, upp till 5.
create or replace function public.request_domain(p_character uuid, p_area uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_area public.area;
  v_persona uuid;
  v_bg jsonb;
  v_id uuid;
begin
  select * into v_char from public.character where id = p_character;
  select a.* into v_area from public.area a join public.district d on d.id = a.district_id
   where a.id = p_area and d.chronicle_id = v_char.chronicle_id for update of a;
  if v_area.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_char.court_standing <> 'recognized' then
    raise exception 'NOT_RECOGNIZED' using errcode = 'P0001';
  end if;
  if v_area.status <> 'vacant' then
    raise exception 'NOT_VACANT' using errcode = 'P0001';
  end if;
  select backgrounds into v_bg from public.character_sheet where character_id = p_character;
  if (select count(*) from public.area where holder_character_id = p_character)
     >= least(5, 1 + coalesce((v_bg ->> 'status')::int, 0) + coalesce((v_bg ->> 'domain')::int, 0)) then
    raise exception 'DOMAIN_LIMIT' using errcode = 'P0001';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim)
  values (v_char.chronicle_id, 'domain', p_character, v_persona,
          jsonb_build_object('area_id', p_area, 'area', v_area.name, 'text', p_text))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.decide_domain(p_case uuid, p_decision text, p_note text, p_by_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_case public.court_case;
  v_event bigint;
begin
  select * into v_case from public.court_case where id = p_case and kind = 'domain' for update;
  if v_case.id is null or v_case.status <> 'open' or p_decision not in ('recognized', 'conditions', 'denied') then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_decision <> 'denied' then
    update public.area set status = 'domain', holder_character_id = v_case.subject_character_id,
                           holder_persona_id = v_case.subject_persona_id, recognized_at = now(), control = 3,
                           upkeep_missed = 0
     where id = (v_case.claim ->> 'area_id')::uuid and status = 'vacant';
    if not found then
      raise exception 'NOT_VACANT' using errcode = 'P0001';
    end if;
  end if;
  update public.court_case set status = p_decision, decision = p_note, decided_by_label = p_by_label, decided_at = now()
   where id = p_case;
  v_event := public.new_event(v_case.chronicle_id, 'court.domain_decided', 'court_case', p_case,
                              jsonb_build_object('decision', p_decision), jsonb_build_object('label', p_by_label));
  perform public.emit(v_event, v_case.subject_character_id, null, 'court.domain_decided',
                      jsonb_build_object('decision', p_decision, 'note', p_note, 'by', p_by_label,
                                         'area', v_case.claim ->> 'area'), '{}', 'notice');
end;
$$;

-- Ett beslut i ett ärende, oavsett slag.
create or replace function public.decide_case(p_case uuid, p_decision text, p_note text, p_by_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  case (select kind from public.court_case where id = p_case)
    when 'presentation' then perform public.decide_presentation(p_case, p_decision, p_note, p_by_label);
    when 'domain' then perform public.decide_domain(p_case, p_decision, p_note, p_by_label);
    else raise exception 'NOT_FOUND' using errcode = 'P0002';
  end case;
end;
$$;

drop function public.court_inbox(uuid);
create function public.court_inbox(p_character uuid)
returns table (case_id uuid, kind text, persona_id uuid, name text, short_desc text, claim jsonb, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select cc.id, cc.kind, p.id, p.display_name, p.short_desc, cc.claim, cc.created_at
  from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
  where cc.status = 'open'
    and public.owns_character(p_character)
    and public.holds_office(p_character, array['prince', 'seneschal'])
  order by cc.created_at;
$$;

-- Ge kapital till en persona man vet vem det är. Handel sker alltid mellan personas och kan bli känd.
create or replace function public.give_capital(p_character uuid, p_to_persona uuid, p_amount integer, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_from_persona uuid;
  v_event bigint;
  v_chronicle uuid;
begin
  if p_amount < 1 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_to_persona and name_known) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_to from public.persona where id = p_to_persona;
  if v_to is null or v_to = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform 1 from public.purse where character_id = p_character and capital >= p_amount * 100 for update;
  if not found then
    raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
  end if;
  select id into v_from_persona from public.persona where character_id = p_character and is_primary;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  perform public.purse_add(p_character, null, 'gift', -p_amount * 100, 0, null, 0, coalesce(p_note, ''));
  perform public.purse_add(v_to, null, 'gift', p_amount * 100, 0, null, 0, coalesce(p_note, ''));
  v_event := public.new_event(v_chronicle, 'economy.gift', 'character', v_to, jsonb_build_object('amount', p_amount),
                              jsonb_build_object('personaId', v_from_persona));
  perform public.emit(v_event, v_to, null, 'economy.gift',
                      jsonb_build_object('from', v_from_persona, 'amount', p_amount, 'note', coalesce(p_note, '')),
                      array[v_from_persona], 'inbox');
end;
$$;

create or replace function public.set_home_sphere(p_character uuid, p_sphere text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.purse (character_id, home_sphere) values (p_character, p_sphere)
  on conflict (character_id) do update set home_sphere = excluded.home_sphere, updated_at = now();
$$;

-- Hovets domänregister: områdenas status, tillgångar och erkända innehavare, med det namn läsaren känner.
create or replace function public.domain_register(p_character uuid)
returns table (area_id uuid, area text, district text, status text, holder text, mine boolean, assets jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.name, d.name, a.status,
         case when a.holder_persona_id is null then null else public.persona_label(p_character, a.holder_persona_id) end,
         a.holder_character_id = p_character,
         coalesce((select jsonb_agg(jsonb_build_object('kind', s.kind, 'level', s.level, 'name', s.name) order by s.name)
                     from public.asset s where s.area_id = a.id), '[]')
    from public.area a
    join public.district d on d.id = a.district_id
    join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id
   where public.owns_character(p_character)
   order by d.name, a.name;
$$;

-- Jakträtt: den som har en erkänd domän jagar där. Andras domäner är inte öppna.
create or replace function public.hunting_grounds(p_character uuid)
returns table (area_id uuid, name text, district text, description text, rights text, plenty text, calm text,
               failures_tonight integer)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.name, d.name, a.description,
         case when a.status = 'domain' and a.holder_character_id = p_character then 'domain'
              when a.status = 'commons' then 'commons'
              when a.status in ('elysium', 'forbidden') then 'forbidden'
              else 'none' end,
         case when a.capacity_left <= 0 then 'uttömt'
              when a.capacity_left * 3 < a.hunt_capacity then 'knappt'
              else 'gott' end,
         case when a.exposure >= 7 then 'kris'
              when a.exposure >= 5 then 'utredning'
              when a.exposure >= 3 then 'frågor'
              else 'lugnt' end,
         coalesce((cn.hunt_failures ->> a.id::text)::int, 0)
  from public.area a
  join public.district d on d.id = a.district_id
  join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id
  left join public.character_night cn on cn.character_id = c.id
        and cn.night_id = (select n.id from public.night n where n.chronicle_id = c.chronicle_id
                            and n.date = public.game_date())
  where public.owns_character(p_character) or auth.uid() is null
  order by d.name, a.name;
$$;

-- =====================================================================
-- Tiden: nattbyte och kapitelskifte med allt som hör till
-- =====================================================================

create or replace function public.advance_time()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  ch record;
  n record;
  k record;
  r record;
  v_nights int := 0;
  v_chapters int := 0;
  v_xp int;
  v_event bigint;
begin
  perform public.run_scenario_agendas();
  perform public.expire_boon_invocations();
  for ch in select id from public.chronicle loop
    perform public.current_night(ch.id);

    -- Nattbyte: stäng nätter som är över.
    for n in select * from public.night
              where chronicle_id = ch.id and closed_at is null and ends_at <= now()
              order by date for update skip locked loop
      update public.area a set capacity_left = a.hunt_capacity
        from public.district d where d.id = a.district_id and d.chronicle_id = ch.id;
      update public.character_sheet s set willpower_cur = least(s.willpower_perm, s.willpower_cur + 1)
        from public.character_night cn
       where cn.night_id = n.id and cn.character_id = s.character_id;
      delete from public.status_effect where duration = 'night' and starts_at < n.ends_at;
      update public.night set closed_at = now() where id = n.id;
      v_nights := v_nights + 1;
    end loop;

    -- Kapitelskifte.
    for k in select * from public.chapter
              where chronicle_id = ch.id and status = 'open' and ends_at <= now()
              order by number for update skip locked loop
      update public.chapter set status = 'settling' where id = k.id;
      -- Ekonomin före allt annat, så att underhåll och avkastning gäller kapitlet som slutar.
      perform public.settle_economy(ch.id, k.id);
      for r in select c.id from public.character c where c.chronicle_id = ch.id and c.status = 'active' loop
        update public.character_sheet set willpower_cur = willpower_perm where character_id = r.id;
        v_xp := 0;
        if (select count(*) from public.post p
             where p.author_character_id = r.id and p.mode in ('say', 'emote', 'whisper')
               and length(p.body) >= 100 and p.created_at >= k.starts_at and p.created_at < k.ends_at) >= 3 then
          insert into public.xp_ledger (character_id, chapter_id, type, amount, note)
          values (r.id, k.id, 'participation', 1, 'Deltagande')
          on conflict do nothing;
          if found then
            update public.character_sheet set xp_unspent = xp_unspent + 1 where character_id = r.id;
            v_xp := 1;
          end if;
        end if;
        v_event := public.new_event(ch.id, 'chapter.settled', 'chapter', k.id,
                                    jsonb_build_object('number', k.number), jsonb_build_object('system', 'chapter'));
        perform public.emit(v_event, r.id, null, 'chapter.settled',
                            jsonb_build_object('number', k.number, 'title', k.title, 'xp', v_xp), '{}', 'feed');
      end loop;
      update public.area a set exposure = greatest(0, a.exposure - 1)
        from public.district d
       where d.id = a.district_id and d.chronicle_id = ch.id
         and (a.last_exposure_at is null or a.last_exposure_at < k.starts_at);
      -- Statusmarkörer som gått ut.
      update public.status_marker set status = 'consumed'
       where chronicle_id = ch.id and status = 'active' and expires_at <= now();
      perform public.scenario_chapter_tick(ch.id);
      update public.chapter set status = 'post' where id = k.id;
      perform public.current_chapter(ch.id);
      v_chapters := v_chapters + 1;
    end loop;
  end loop;
  return jsonb_build_object('nights', v_nights, 'chapters', v_chapters);
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.purse_add(uuid, uuid, text, integer, integer, text, integer, text)',
    'public.settle_economy(uuid, uuid)',
    'public.request_domain(uuid, uuid, text)',
    'public.decide_domain(uuid, text, text, text)',
    'public.decide_case(uuid, text, text, text)',
    'public.give_capital(uuid, uuid, integer, text)',
    'public.set_home_sphere(uuid, text)',
    'public.advance_time()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.domain_register(uuid)', 'public.court_inbox(uuid)', 'public.hunting_grounds(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
revoke execute on function public.purse_on_sheet() from public, anon, authenticated;
