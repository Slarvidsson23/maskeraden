-- Rörelserna, det som var kvar av steg 3 och 4.
--
-- Egen jakt: en rörelse med jakt låter ägaren jaga bland sina egna människor, utanför allmänningen. Det kostar en
-- timme, ger blod efter jaktens värde och syns: synligheten stiger, och en människa som redan pressas hårt
-- litar mindre på den som äger stället. En gång per natt och rörelse.
--
-- Att ta föreståndaren: en femte sorts utmaning. Angriparen köper föreståndaren. Lyckas det slutar föreståndaren
-- bry sig om ägaren (lojaliteten går till noll), och angriparen får veta vem ägaren är.

alter table public.business
  add column hunt smallint not null default 0 check (hunt between 0 and 5),
  add column hunted_night uuid references public.night (id) on delete set null;

update public.business set hunt = v.hunt
  from (values ('kafe-sundet', 2), ('sjomanskyrkan', 2), ('sista-skiftet', 3), ('roda-kvarn', 1), ('linje-9', 2),
               ('hotell-ankaret', 1), ('vantsalen', 1)) as v (slug, hunt)
 where business.slug = v.slug and business.hunt = 0;

-- Blodpoolens tak efter generation (V20). Avkastningen från rörelser och den egna jakten fyller aldrig över det.
create or replace function public.blood_pool_max(p_character uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when true_generation >= 13 then 10 when true_generation = 12 then 11 when true_generation = 11 then 12
              when true_generation = 10 then 13 when true_generation = 9 then 14 when true_generation = 8 then 15
              when true_generation = 7 then 20 when true_generation = 6 then 30 when true_generation = 5 then 40
              else 50 end
    from public.character where id = p_character;
$$;
revoke execute on function public.blood_pool_max(uuid) from public, anon, authenticated;
grant execute on function public.blood_pool_max(uuid) to service_role;

-- Rättelse: avkastningen i blod refererade en kolumn som inte finns. Samma funktion, med taket ovan.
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
           set blood_cur = least(public.blood_pool_max(b.owner_character_id), blood_cur + ceil(b.blood * least(v_factor, 1))::int)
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

create or replace function public.business_hunt(p_character uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.business;
  v_night uuid;
  v_gain integer;
begin
  select bb.* into b from public.business bb join public.character c on c.chronicle_id = bb.chronicle_id
   where c.id = p_character and bb.slug = p_slug and bb.owner_character_id = p_character for update of bb;
  if b.id is null or b.hunt = 0 then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  v_night := public.current_night(b.chronicle_id);
  if b.hunted_night = v_night then
    raise exception 'ALREADY_HUNTED' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, 1);
  v_gain := b.hunt + case b.extraction when 'hart' then 1 when 'utsugning' then 2 else 0 end;
  update public.character_sheet set blood_cur = least(public.blood_pool_max(p_character), blood_cur + v_gain)
   where character_id = p_character;
  update public.business
     set hunted_night = v_night, visibility = least(5, visibility + 1),
         keeper_loyalty = case when extraction in ('hart', 'utsugning') then greatest(0, keeper_loyalty - 1)
                               else keeper_loyalty end
   where id = b.id;
  return jsonb_build_object('blood', v_gain);
end;
$$;
revoke execute on function public.business_hunt(uuid, text) from public, anon, authenticated;
grant execute on function public.business_hunt(uuid, text) to service_role;

alter table public.business_challenge drop constraint if exists business_challenge_kind_check;
alter table public.business_challenge add constraint business_challenge_kind_check
  check (kind in ('uppkop', 'svaltning', 'smutskastning', 'overbelastning', 'forestandaren'));

-- Samma som förut, med föreståndaren som femte sort.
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
  if p_kind not in ('uppkop', 'svaltning', 'smutskastning', 'overbelastning', 'forestandaren') or p_points not between 1 and 5 then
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
  v_currency := case when p_kind in ('uppkop', 'svaltning', 'forestandaren') then 'capital' else 'intel' end;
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
  v_currency := case when c.kind in ('uppkop', 'svaltning', 'forestandaren') then 'capital' else 'intel' end;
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
        when 'forestandaren' then
          update public.business set keeper_loyalty = 0 where id = c.business_id;
          if c.attacker_character_id is not null then
            perform public.business_learn(c.attacker_character_id, c.business_id, 3, b.owner_persona_id,
                                          'Föreståndaren berättade vem hon arbetar för');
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
