-- Rörelserna som strategispel (steg 4). Ju mer en rollperson håller och ju hårdare hon tar, desto mer
-- uppmärksamhet drar hon. Uppmärksamheten utlöser trösklar: prat, rivaler, hovets tionde och till sist Maskeraden.
-- Verksamheter som hör ihop bildar kedjor. Skötsel kostar. Utmaningar, från rivaler och från andra spelare,
-- avgörs vid kapitelskiftet utan tärning. Talen finns också i packages/rules-engine/src/verksamhet.ts.
--
-- Synlighet: uppmärksamheten och utmaningarna är källdata. Ägaren ser sin egen uppmärksamhet och att någon rör
-- sig mot hennes verksamheter, men aldrig vem. Angriparen ser sina egna angrepp och deras utfall. Allt läses
-- genom my_empire.

-- =====================================================================
-- Tabeller
-- =====================================================================

create table public.character_empire (
  character_id uuid primary key references public.character (id) on delete cascade,
  heat smallint not null default 0 check (heat between 0 and 10),
  -- Trycket vid senaste kapitelskiftet, uppdelat, så att spelaren ser varför.
  last_pressure jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.character_empire enable row level security;
revoke all on public.character_empire from anon, authenticated;

alter table public.business
  -- Kapitlet då verksamheten senast sköttes (vårdades eller byggdes ut). En gång per kapitel.
  add column tended_chapter uuid references public.chapter (id) on delete set null,
  -- Kapitlet då en svältning lyckades: ingen avkastning och inget blod.
  add column starved_chapter uuid references public.chapter (id) on delete set null;

create table public.business_challenge (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  business_id uuid not null references public.business (id) on delete cascade,
  -- Ägaren när utmaningen öppnades. Byter verksamheten ägare gäller utmaningen inte längre.
  owner_character_id uuid not null references public.character (id) on delete cascade,
  kind text not null check (kind in ('uppkop', 'svaltning', 'smutskastning', 'overbelastning')),
  -- Null: en rival ur staden.
  attacker_character_id uuid references public.character (id) on delete set null,
  attack smallint not null check (attack between 1 and 9),
  defense smallint not null default 0 check (defense between 0 and 5),
  opened_chapter uuid not null references public.chapter (id),
  opened_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'held', 'lost', 'void')),
  resolved_at timestamptz
);
alter table public.business_challenge enable row level security;
revoke all on public.business_challenge from anon, authenticated;
-- Flera kan röra sig mot samma verksamhet utan att veta om varandra. En och samma angripare bara en gång åt gången.
create unique index business_challenge_one_per_attacker on public.business_challenge (business_id, attacker_character_id)
  where status = 'open';
create index business_challenge_open on public.business_challenge (chronicle_id) where status = 'open';

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase', 'tend', 'expand', 'challenge'));

-- =====================================================================
-- Kedjor och tryck
-- =====================================================================

create or replace function public.business_chains()
returns table (key text, label text, a text, b text)
language sql
immutable
set search_path = ''
as $$
  values ('smuggelvagen', 'Smuggelvägen', 'harbour', 'crime'),
         ('lasten', 'Lasten', 'industry', 'harbour'),
         ('kreditlinjen', 'Kreditlinjen', 'bank', 'city_hall'),
         ('ogat', 'Ögat som blundar', 'police', 'crime'),
         ('ordningen', 'Ordningen', 'police', 'city_hall'),
         ('rampljuset', 'Rampljuset', 'media', 'nightlife'),
         ('kvarteret', 'Kvarteret', 'residential', 'mall'),
         ('remissen', 'Remissen', 'hospital', 'university');
$$;

-- Kedjorna en rollperson håller.
create or replace function public.empire_chains(p_character uuid)
returns table (key text, label text, a text, b text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.key, c.label, c.a, c.b from public.business_chains() c
   where exists (select 1 from public.business x where x.owner_character_id = p_character and x.kind = c.a)
     and exists (select 1 from public.business x where x.owner_character_id = p_character and x.kind = c.b);
$$;

create or replace function public.empire_pressure(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with h as (
    select greatest(0, case when level >= 5 then 3 when level >= 3 then 2 else 1 end
                       + case extraction when 'varsamt' then -1 when 'hart' then 1 when 'utsugning' then 2 else 0 end)
             as w, area_id
      from public.business where owner_character_id = p_character
  ), p as (
    select coalesce((select sum(w) from h), 0)::int as holdings,
           coalesce((select sum(n - 1) from (select count(*) as n from h group by area_id) a), 0)::int as concentration,
           (select count(*) from public.empire_chains(p_character))::int as chains
  )
  select jsonb_build_object('holdings', holdings, 'concentration', concentration, 'chains', chains,
                            'total', holdings + concentration + chains)
    from p;
$$;

-- Uppmärksamhet direkt: skryt, köp, utbyggnad och angrepp.
create or replace function public.empire_bump(p_character uuid, p_n integer)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.character_empire (character_id, heat) values (p_character, least(10, greatest(0, p_n)))
  on conflict (character_id) do update
    set heat = least(10, greatest(0, public.character_empire.heat + p_n)), updated_at = now();
$$;

create or replace function public.empire_on_acquire()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.owner_character_id is not null and new.owner_character_id is distinct from old.owner_character_id then
    perform public.empire_bump(new.owner_character_id, 1);
  end if;
  return new;
end;
$$;
create trigger business_acquired_heat after update of owner_character_id on public.business
  for each row execute function public.empire_on_acquire();

-- Skryt ger +1 direkt; det sköter spelservern efter business_boast.

-- =====================================================================
-- Skötsel
-- =====================================================================

create or replace function public.business_tend(p_character uuid, p_slug text, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_chapter uuid;
  v_cost integer;
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character for update of bb;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  v_chapter := public.current_chapter(b.chronicle_id);

  if p_action = 'release' then
    update public.business
       set owner_character_id = null, owner_persona_id = null, acquired_at = null, extraction = 'normalt',
           extraction_chapters = 0, tended_chapter = null
     where id = b.id;
    update public.business_challenge set status = 'void', resolved_at = now()
     where business_id = b.id and status = 'open';
    return jsonb_build_object('result', 'released');
  end if;

  if b.tended_chapter = v_chapter then
    raise exception 'ALREADY_TENDED' using errcode = 'P0001';
  end if;
  if p_action = 'tend' then
    v_cost := b.level * 100;
  elsif p_action = 'expand' then
    if b.level >= 5 then
      raise exception 'MAX_LEVEL' using errcode = 'P0001';
    end if;
    if b.keeper_loyalty < 3 then
      raise exception 'LOYALTY_TOO_LOW' using errcode = 'P0001';
    end if;
    v_cost := (b.level + 1) * 800;
  else
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if coalesce((select capital from public.purse where character_id = p_character), 0) < v_cost then
    raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
  end if;
  perform public.purse_add(p_character, v_chapter, p_action, -v_cost, 0, null, 0, b.name);
  if p_action = 'tend' then
    update public.business
       set keeper_loyalty = least(5, keeper_loyalty + 1), visibility = greatest(0, visibility - 1),
           tended_chapter = v_chapter
     where id = b.id;
  else
    update public.business
       set level = level + 1, visibility = least(5, visibility + 1), tended_chapter = v_chapter
     where id = b.id;
    perform public.empire_bump(p_character, 1);
  end if;
  return jsonb_build_object('result', p_action, 'cost', v_cost);
end;
$$;

-- =====================================================================
-- Utmaningar
-- =====================================================================

-- Angrip en verksamhet där rollen misstänker eller vet vem som står bakom.
create or replace function public.business_attack(p_character uuid, p_slug text, p_kind text, p_points integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_ch public.character;
  v_cost integer;
  v_currency text;
  v_event bigint;
  v_id uuid;
begin
  select * into v_ch from public.character where id = p_character;
  select * into b from public.business where chronicle_id = v_ch.chronicle_id and slug = p_slug for update;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_kind not in ('uppkop', 'svaltning', 'smutskastning', 'overbelastning') or p_points not between 1 and 5 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  -- Man angriper bara det man har skäl att tro att någon står bakom. Svaret avslöjar inte mer än rollen vet.
  if not exists (select 1 from public.business_knowledge k
                  where k.business_id = b.id and k.character_id = p_character and k.level >= 2) then
    raise exception 'OWNER_UNKNOWN' using errcode = 'P0001';
  end if;
  if b.owner_character_id = p_character then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.business_challenge
              where business_id = b.id and attacker_character_id = p_character and status = 'open') then
    raise exception 'ALREADY_CHALLENGED' using errcode = 'P0001';
  end if;
  v_cost := p_points * 300;
  v_currency := case when p_kind in ('uppkop', 'svaltning') then 'capital' else 'intel' end;
  if v_currency = 'capital' and coalesce((select capital from public.purse where character_id = p_character), 0) < v_cost
     or v_currency = 'intel' and coalesce((select intel from public.purse where character_id = p_character), 0) < v_cost then
    raise exception 'INSUFFICIENT_FUNDS' using errcode = 'P0001';
  end if;
  perform public.purse_add(p_character, public.current_chapter(b.chronicle_id), 'challenge',
                           case when v_currency = 'capital' then -v_cost else 0 end, 0, null,
                           case when v_currency = 'intel' then -v_cost else 0 end, b.name);
  perform public.empire_bump(p_character, 1);
  if b.owner_character_id is null then
    -- Ingen står bakom längre. Pengarna är borta, och det är allt man får veta.
    return jsonb_build_object('result', 'nobody');
  end if;
  insert into public.business_challenge (chronicle_id, business_id, owner_character_id, kind, attacker_character_id,
                                         attack, opened_chapter)
  values (b.chronicle_id, b.id, b.owner_character_id, p_kind, p_character, p_points,
          public.current_chapter(b.chronicle_id))
  returning id into v_id;
  v_event := public.new_event(b.chronicle_id, 'business.challenged', 'business', b.id, '{}',
                              jsonb_build_object('system', 'business'));
  perform public.emit(v_event, b.owner_character_id, null, 'business.challenged',
                      jsonb_build_object('name', b.name, 'kind', p_kind), '{}', 'notice');
  return jsonb_build_object('result', 'opened', 'id', v_id);
end;
$$;

-- Försvara: samma valuta som angreppet.
create or replace function public.business_defend(p_character uuid, p_challenge uuid, p_points integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.business_challenge;
  v_cost integer;
  v_currency text;
  v_name text;
begin
  select * into c from public.business_challenge where id = p_challenge and status = 'open' for update;
  if c.id is null or c.owner_character_id <> p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_points < 1 or c.defense + p_points > 5 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  v_cost := p_points * 300;
  v_currency := case when c.kind in ('uppkop', 'svaltning') then 'capital' else 'intel' end;
  if v_currency = 'capital' and coalesce((select capital from public.purse where character_id = p_character), 0) < v_cost
     or v_currency = 'intel' and coalesce((select intel from public.purse where character_id = p_character), 0) < v_cost then
    raise exception 'INSUFFICIENT_FUNDS' using errcode = 'P0001';
  end if;
  select name into v_name from public.business where id = c.business_id;
  perform public.purse_add(p_character, public.current_chapter(c.chronicle_id), 'challenge',
                           case when v_currency = 'capital' then -v_cost else 0 end, 0, null,
                           case when v_currency = 'intel' then -v_cost else 0 end, v_name);
  update public.business_challenge set defense = defense + p_points where id = c.id;
  return jsonb_build_object('result', 'defended', 'defense', c.defense + p_points);
end;
$$;

-- Avgör de utmaningar som hunnit ligga: öppnade i ett tidigare kapitel eller minst två dygn sedan.
create or replace function public.resolve_business_challenges(p_chapter uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  b public.business;
  v_chronicle uuid;
  v_free integer;
  v_holds boolean;
  v_event bigint;
  v_n integer := 0;
begin
  select chronicle_id into v_chronicle from public.chapter where id = p_chapter;
  for c in select ch.* from public.business_challenge ch
            where ch.chronicle_id = v_chronicle and ch.status = 'open'
              and (ch.opened_chapter <> p_chapter or ch.opened_at < now() - interval '2 days')
            order by ch.opened_at loop
    -- Läs verksamheten på nytt: en tidigare utmaning kan ha ändrat den.
    select * into b from public.business where id = c.business_id for update;
    if b.owner_character_id is distinct from c.owner_character_id then
      update public.business_challenge set status = 'void', resolved_at = now() where id = c.id;
      continue;
    end if;
    v_free := (case when b.keeper_loyalty >= 4 then 1 else 0 end) + (case when b.level >= 4 then 1 else 0 end)
              + (case when b.extraction = 'varsamt' and c.kind in ('svaltning', 'overbelastning') then 1 else 0 end);
    v_holds := c.defense + v_free >= c.attack;
    update public.business_challenge set status = case when v_holds then 'held' else 'lost' end, resolved_at = now()
     where id = c.id;
    if not v_holds then
      case c.kind
        when 'uppkop' then
          update public.business
             set owner_character_id = null, owner_persona_id = null, acquired_at = null, extraction = 'normalt',
                 extraction_chapters = 0
           where id = c.business_id;
        when 'svaltning' then
          update public.business set starved_chapter = p_chapter where id = c.business_id;
        when 'smutskastning' then
          update public.business set visibility = least(5, visibility + 2) where id = c.business_id;
          if c.attacker_character_id is not null then
            perform public.business_learn(c.attacker_character_id, c.business_id, 3, b.owner_persona_id,
                                          'Smutskastningen grävde fram namnet');
          end if;
        when 'overbelastning' then
          update public.business set level = greatest(1, level - 1), keeper_loyalty = greatest(0, keeper_loyalty - 2)
           where id = c.business_id;
      end case;
    end if;
    v_event := public.new_event(v_chronicle, 'business.challenge', 'chapter', p_chapter, '{}',
                                jsonb_build_object('system', 'business'));
    perform public.emit(v_event, c.owner_character_id, null,
                        case when v_holds then 'business.challenge_held' else 'business.challenge_lost' end,
                        jsonb_build_object('name', b.name, 'kind', c.kind), '{}', 'notice');
    if c.attacker_character_id is not null then
      perform public.emit(v_event, c.attacker_character_id, null,
                          case when v_holds then 'business.attack_failed' else 'business.attack_won' end,
                          jsonb_build_object('name', b.name, 'kind', c.kind), '{}', 'notice');
    end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

-- =====================================================================
-- Avkastning med kedjor och svältning
-- =====================================================================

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
    v_factor := case b.extraction when 'varsamt' then 0.5 when 'hart' then 1.5 when 'utsugning' then 2 else 1 end;
    -- En människa som har slutat bry sig ger hälften.
    if b.keeper_loyalty = 0 then
      v_factor := v_factor / 2;
    end if;
    -- En lyckad svältning: ingenting det här kapitlet.
    if b.starved_chapter is distinct from p_chapter then
      select * into y from public.asset_yield(b.kind);
      v_lvl := b.level + case when b.true_clan = any (b.clans) then 1 else 0 end
               + case when exists (select 1 from public.empire_chains(b.owner_character_id) ec
                                    where b.kind in (ec.a, ec.b)) then 1 else 0 end;
      perform public.purse_add(b.owner_character_id, p_chapter, 'business',
                               round(y.capital * v_lvl * v_factor)::int,
                               round(y.influence * v_lvl * v_factor)::int, y.sphere,
                               round(y.intel * v_lvl * v_factor)::int, b.name);
      if b.blood > 0 then
        update public.character_sheet
           set blood_cur = least(blood_max, blood_cur + ceil(b.blood * least(v_factor, 1))::int)
         where character_id = b.owner_character_id;
      end if;
    end if;
    v_loyal := case b.extraction when 'varsamt' then 1 when 'hart' then -1 when 'utsugning' then -2 else 0 end;
    v_vis := case b.extraction when 'varsamt' then -1 when 'hart' then 1 when 'utsugning' then 2 else 0 end;
    update public.business
       set keeper_loyalty = greatest(0, least(5, keeper_loyalty + v_loyal)),
           visibility = greatest(0, least(5, visibility + v_vis)),
           extraction_chapters = case when extraction = 'utsugning' then extraction_chapters + 1 else 0 end
     where id = b.id;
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

-- =====================================================================
-- Uppmärksamheten vid kapitelskiftet
-- =====================================================================

create or replace function public.settle_empire(p_chapter uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
  v_chronicle uuid;
  v_pressure jsonb;
  v_heat integer;
  v_target public.business;
  v_kind text;
  v_capital integer;
  v_event bigint;
  v_n integer := 0;
begin
  select chronicle_id into v_chronicle from public.chapter where id = p_chapter;
  -- Alla som håller något, och alla som har uppmärksamhet kvar att svalna.
  for o in select c.id from public.character c
            where c.chronicle_id = v_chronicle and c.status = 'active'
              and (exists (select 1 from public.business b where b.owner_character_id = c.id)
                   or exists (select 1 from public.character_empire e where e.character_id = c.id and e.heat > 0)) loop
    v_pressure := public.empire_pressure(o.id);
    insert into public.character_empire (character_id) values (o.id) on conflict do nothing;
    update public.character_empire
       set heat = least(10, greatest(0, heat + (v_pressure ->> 'total')::int - 3)), last_pressure = v_pressure,
           updated_at = now()
     where character_id = o.id
     returning heat into v_heat;
    v_n := v_n + 1;
    if v_heat < 3 then
      continue;
    end if;
    v_event := public.new_event(v_chronicle, 'empire.heat', 'chapter', p_chapter, '{}',
                                jsonb_build_object('system', 'business'));
    perform public.emit(v_event, o.id, null, 'empire.heat', jsonb_build_object('heat', v_heat), '{}', 'notice');

    -- 3: det pratas.
    select * into v_target from public.business where owner_character_id = o.id
     order by visibility desc, level desc, slug limit 1;
    if v_target.id is not null then
      update public.business set visibility = least(5, visibility + 1) where id = v_target.id;
    end if;

    -- 5: en rival rör sig, om ingen redan gör det.
    if v_heat >= 5 and v_target.id is not null
       and not exists (select 1 from public.business_challenge ch
                        where ch.owner_character_id = o.id and ch.status = 'open') then
      v_kind := (array['uppkop', 'svaltning', 'smutskastning', 'overbelastning'])
                [1 + abs(hashtext(v_target.id::text || p_chapter::text)) % 4];
      insert into public.business_challenge (chronicle_id, business_id, owner_character_id, kind, attack,
                                             opened_chapter)
      values (v_chronicle, v_target.id, o.id, v_kind, 1 + v_heat / 3, p_chapter);
      perform public.emit(v_event, o.id, null, 'business.challenged',
                          jsonb_build_object('name', v_target.name, 'kind', v_kind, 'rival', true), '{}', 'notice');
    end if;

    -- 7: hovet tar en fjärdedel av kapitalet från Rörelserna.
    if v_heat >= 7 then
      select coalesce(sum(capital), 0) into v_capital from public.economy_ledger
       where character_id = o.id and chapter_id = p_chapter and kind = 'business' and capital > 0;
      if v_capital >= 4 then
        perform public.purse_add(o.id, p_chapter, 'tithe_paid', -(v_capital / 4), 0, null, 0,
                                 'Hovet har fått nys om Rörelserna');
        perform public.emit(v_event, o.id, null, 'empire.tithe', jsonb_build_object('amount', v_capital / 4), '{}',
                            'notice');
      end if;
    end if;

    -- 9: den hårdast pressade verksamheten går sönder.
    if v_heat >= 9 then
      select * into v_target from public.business where owner_character_id = o.id
       order by case extraction when 'utsugning' then 3 when 'hart' then 2 when 'normalt' then 1 else 0 end desc,
                visibility desc, level desc, slug
       limit 1;
      update public.business set level = greatest(1, level - 1), keeper_loyalty = greatest(0, keeper_loyalty - 1)
       where id = v_target.id;
      perform public.emit(v_event, o.id, null, 'business.broke', jsonb_build_object('name', v_target.name), '{}',
                          'notice');
    end if;
  end loop;
  return v_n;
end;
$$;

-- Ordningen vid kapitelskiftet: utmaningarna först, sedan avkastningen, sedan uppmärksamheten.
create or replace function public.business_on_settlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.resolve_business_challenges(new.chapter_id);
  perform public.settle_businesses(new.chapter_id);
  perform public.settle_empire(new.chapter_id);
  return new;
end;
$$;

-- =====================================================================
-- Läsning: bara det egna
-- =====================================================================

create or replace function public.my_empire(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'heat', coalesce((select heat from public.character_empire where character_id = p_character), 0),
    'last_pressure', (select last_pressure from public.character_empire where character_id = p_character),
    'pressure', public.empire_pressure(p_character),
    'chains', coalesce((select jsonb_agg(jsonb_build_object('key', key, 'label', label, 'kinds', jsonb_build_array(a, b)))
                          from public.empire_chains(p_character)), '[]'::jsonb),
    'tended', coalesce((select jsonb_agg(b.slug) from public.business b join public.character c on c.id = p_character
                         where b.owner_character_id = p_character
                           and b.tended_chapter = public.current_chapter(c.chronicle_id)), '[]'::jsonb),
    -- Utmaningar mot det egna: aldrig vem.
    'defending', coalesce((select jsonb_agg(jsonb_build_object(
                             'id', ch.id, 'slug', b.slug, 'name', b.name, 'kind', ch.kind, 'status', ch.status,
                             'defense', ch.defense, 'rival', ch.attacker_character_id is null,
                             'resolved_at', ch.resolved_at) order by ch.opened_at desc)
                             from public.business_challenge ch join public.business b on b.id = ch.business_id
                            where ch.owner_character_id = p_character
                              and (ch.status = 'open' or ch.resolved_at > now() - interval '14 days')), '[]'::jsonb),
    -- Egna angrepp: aldrig försvaret eller ägaren.
    'attacking', coalesce((select jsonb_agg(jsonb_build_object(
                             'id', ch.id, 'slug', b.slug, 'name', b.name, 'kind', ch.kind, 'attack', ch.attack,
                             'status', case when ch.status = 'void' then 'open' else ch.status end,
                             'resolved_at', ch.resolved_at) order by ch.opened_at desc)
                             from public.business_challenge ch join public.business b on b.id = ch.business_id
                            where ch.attacker_character_id = p_character
                              and (ch.status = 'open' or ch.resolved_at > now() - interval '14 days')), '[]'::jsonb))
   where public.owns_character(p_character);
$$;

-- =====================================================================
-- Rättigheter
-- =====================================================================

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.empire_chains(uuid)',
    'public.empire_pressure(uuid)',
    'public.empire_bump(uuid, integer)',
    'public.empire_on_acquire()',
        'public.business_tend(uuid, text, text)',
    'public.business_attack(uuid, text, text, integer)',
    'public.business_defend(uuid, uuid, integer)',
    'public.resolve_business_challenges(uuid)',
    'public.settle_businesses(uuid)',
    'public.settle_empire(uuid)',
    'public.business_on_settlement()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.my_empire(uuid) from public, anon;
grant execute on function public.my_empire(uuid) to authenticated, service_role;
