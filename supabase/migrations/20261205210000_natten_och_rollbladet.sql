-- Nattens grund: stadsdelar, områden, jakt, nattkostnad, nattens timmar, nattbyte och kapitelskifte.
-- Rollbladet: XP-liggare och köp av egenskaper.

-- ---------- Stadsdelar och områden ----------

create table public.district (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  name text not null,
  description text not null default '',
  unique (chronicle_id, slug)
);

create table public.area (
  id uuid primary key default public.uuid_v7(),
  district_id uuid not null references public.district (id),
  slug text not null,
  name text not null,
  description text not null default '',
  status text not null default 'vacant'
    check (status in ('prince', 'commons', 'domain', 'vacant', 'contested', 'elysium', 'forbidden')),
  hunt_difficulty smallint not null default 6 check (hunt_difficulty between 3 and 9),
  hunt_capacity smallint not null default 20 check (hunt_capacity >= 0),
  capacity_left smallint not null default 20 check (capacity_left >= 0),
  exposure smallint not null default 0 check (exposure between 0 and 10),
  last_exposure_at timestamptz,
  unique (district_id, slug)
);

alter table public.place add column area_id uuid references public.area (id);

alter table public.district enable row level security;
alter table public.area enable row level security;
create policy district_read on public.district for select to authenticated using (true);
-- Områdenas exakta värden (kapacitet, Exponering) är källdata. Spelare läser via hunting_grounds().
revoke insert, update, delete on public.district, public.area from anon, authenticated;
revoke select on public.area from anon, authenticated;

-- ---------- Nätter och rollpersonens natt ----------

alter table public.night add column closed_at timestamptz;

create table public.character_night (
  character_id uuid not null references public.character (id) on delete cascade,
  night_id uuid not null references public.night (id),
  hours_left smallint not null default 6 check (hours_left >= 0),
  blood_paid boolean not null default false,
  hunt_failures jsonb not null default '{}',
  first_active_at timestamptz not null default now(),
  primary key (character_id, night_id)
);
alter table public.character_night enable row level security;
create policy character_night_read_own on public.character_night for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.character_night from anon, authenticated;

-- ---------- XP ----------

create table public.xp_ledger (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  chapter_id uuid references public.chapter (id),
  type text not null check (type in ('participation', 'learning', 'story_closure', 'spend', 'correction')),
  amount integer not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
-- Högst en tilldelning av varje slag per kapitel (spend och correction kan vara fler).
create unique index xp_award_once on public.xp_ledger (character_id, chapter_id, type)
  where type in ('participation', 'learning', 'story_closure');
alter table public.xp_ledger enable row level security;
create policy xp_ledger_read_own on public.xp_ledger for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.xp_ledger from anon, authenticated;

-- ---------- Tid ----------

-- Spelnatten byts kl. 06.00 svensk tid. Natten med datum D gäller från D 06.00 till D+1 06.00.
create or replace function public.game_date(p_at timestamptz default now())
returns date
language sql
stable
set search_path = ''
as $$
  select ((p_at at time zone 'Europe/Stockholm') - interval '6 hours')::date;
$$;

-- Kapitlet som gäller nu: det som täcker tidpunkten, annars det närmast kommande (en prolog före
-- första kapitlet), annars ett nytt efter det senaste.
create or replace function public.current_chapter(p_chronicle uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_last public.chapter;
begin
  select id into v_id from public.chapter
   where chronicle_id = p_chronicle and now() >= starts_at and now() < ends_at
   order by number desc limit 1;
  if v_id is not null then
    return v_id;
  end if;
  select id into v_id from public.chapter
   where chronicle_id = p_chronicle and starts_at > now()
   order by starts_at limit 1;
  if v_id is not null then
    return v_id;
  end if;
  select * into v_last from public.chapter where chronicle_id = p_chronicle order by number desc limit 1;
  if v_last.id is null then
    insert into public.chapter (chronicle_id, number, starts_at, ends_at)
    values (p_chronicle, 1, now(), now() + interval '7 days')
    returning id into v_id;
    return v_id;
  end if;
  insert into public.chapter (chronicle_id, number, starts_at, ends_at)
  values (p_chronicle, v_last.number + 1, v_last.ends_at, v_last.ends_at + interval '7 days')
  on conflict (chronicle_id, number) do nothing
  returning id into v_id;
  return coalesce(v_id, (select id from public.chapter where chronicle_id = p_chronicle and number = v_last.number + 1));
end;
$$;

create or replace function public.current_night(p_chronicle uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_date date := public.game_date();
  v_id uuid;
begin
  select id into v_id from public.night where chronicle_id = p_chronicle and date = v_date;
  if v_id is null then
    insert into public.night (chronicle_id, chapter_id, date, starts_at, ends_at)
    values (p_chronicle, public.current_chapter(p_chronicle), v_date,
            (v_date + time '06:00') at time zone 'Europe/Stockholm',
            ((v_date + 1) + time '06:00') at time zone 'Europe/Stockholm')
    on conflict (chronicle_id, date) do nothing
    returning id into v_id;
    if v_id is null then
      select id into v_id from public.night where chronicle_id = p_chronicle and date = v_date;
    end if;
  end if;
  return v_id;
end;
$$;

-- Första aktiviteten under en natt: nattkostnaden (1 blod) dras och timmarna börjar räknas.
-- Anropas av spelservern före varje handling. Säker att anropa många gånger.
create or replace function public.touch_night(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_night uuid;
  v_row public.character_night;
  v_blood smallint;
  v_event bigint;
  v_paused boolean;
begin
  select * into v_char from public.character where id = p_character;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_night := public.current_night(v_char.chronicle_id);
  insert into public.character_night (character_id, night_id) values (p_character, v_night)
  on conflict do nothing
  returning * into v_row;
  if v_row.character_id is null then
    select * into v_row from public.character_night where character_id = p_character and night_id = v_night;
    select blood_cur into v_blood from public.character_sheet where character_id = p_character;
    return jsonb_build_object('night_id', v_night, 'hours_left', v_row.hours_left, 'charged', false, 'blood', v_blood);
  end if;

  -- Ny natt för rollpersonen. Under ett pauskapitel dras ingen nattkostnad.
  select c.kind = 'pause' into v_paused from public.night n join public.chapter c on c.id = n.chapter_id
   where n.id = v_night;
  update public.character_sheet
     set blood_cur = greatest(0, blood_cur - case when coalesce(v_paused, false) then 0 else 1 end)
   where character_id = p_character
  returning blood_cur into v_blood;
  update public.character_night set blood_paid = not coalesce(v_paused, false)
   where character_id = p_character and night_id = v_night;

  v_event := public.new_event(v_char.chronicle_id, 'night.awake', 'character', p_character,
                              jsonb_build_object('night', v_night), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.awake',
                      jsonb_build_object('blood', v_blood, 'cost', case when coalesce(v_paused, false) then 0 else 1 end,
                                         'hours', 6),
                      '{}', 'feed');
  if v_blood <= 2 then
    perform public.emit(v_event, p_character, null, 'night.hungry', jsonb_build_object('blood', v_blood), '{}', 'notice');
  end if;
  return jsonb_build_object('night_id', v_night, 'hours_left', 6, 'charged', true, 'blood', v_blood);
end;
$$;

-- ---------- Jaktmarker (läsning för spelare) ----------

create or replace function public.hunting_grounds(p_character uuid)
returns table (
  area_id uuid,
  name text,
  district text,
  description text,
  rights text,
  plenty text,
  calm text,
  failures_tonight integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.name, d.name, a.description,
         case a.status when 'commons' then 'commons'
                       when 'elysium' then 'forbidden'
                       when 'forbidden' then 'forbidden'
                       else 'none' end,
         -- Ungefärligt läge, aldrig exakta tal.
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

-- ---------- Spara en jakt ----------
-- p jsonb: idempotency_key, character_id, persona_id, area_id, method, desired, willpower,
-- profile_version, engine_version, rng_ref, outcome (HuntOutcome), blood_max
create or replace function public.record_hunt(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.action;
  v_char uuid := (p ->> 'character_id')::uuid;
  v_area public.area;
  v_chronicle uuid;
  v_night uuid;
  v_out jsonb := p -> 'outcome';
  v_blood int := coalesce((v_out ->> 'blood')::int, 0);
  v_delta int := coalesce((v_out ->> 'exposureDelta')::int, 0);
  v_action uuid;
  v_event bigint;
  v_view jsonb;
  v_new_blood smallint;
  t jsonb;
begin
  select * into v_existing from public.action where idempotency_key = (p ->> 'idempotency_key')::uuid;
  if v_existing.id is not null then
    return jsonb_build_object('action_id', v_existing.id, 'result', v_existing.result_view, 'replayed', true);
  end if;

  select chronicle_id into v_chronicle from public.character where id = v_char;
  v_night := public.current_night(v_chronicle);

  -- Lås i bestämd ordning: rollpersonens natt, rollbladet, området.
  perform 1 from public.character_night where character_id = v_char and night_id = v_night for update;
  update public.character_night set hours_left = hours_left - 1
   where character_id = v_char and night_id = v_night and hours_left >= 1;
  if not found then
    raise exception 'NO_HOURS' using errcode = 'P0001';
  end if;
  perform 1 from public.character_sheet where character_id = v_char for update;
  select * into v_area from public.area where id = (p ->> 'area_id')::uuid for update;
  if v_area.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Kapaciteten kan ha tagit slut sedan regelmotorn räknade: ta bara det som finns.
  v_blood := least(v_blood, v_area.capacity_left);

  if coalesce((p ->> 'willpower')::boolean, false) then
    update public.character_sheet set willpower_cur = willpower_cur - 1
     where character_id = v_char and willpower_cur >= 1;
    if not found then
      raise exception 'INSUFFICIENT_WILLPOWER' using errcode = 'P0001';
    end if;
  end if;

  update public.character_sheet
     set blood_cur = least((p ->> 'blood_max')::int, blood_cur + v_blood)
   where character_id = v_char
  returning blood_cur into v_new_blood;

  update public.area
     set capacity_left = capacity_left - v_blood,
         exposure = least(10, exposure + v_delta),
         last_exposure_at = case when v_delta > 0 then now() else last_exposure_at end
   where id = v_area.id;

  if v_out -> 'roll' ->> 'result' = 'failure' then
    update public.character_night
       set hunt_failures = jsonb_set(hunt_failures, array[v_area.id::text],
                                     to_jsonb(coalesce((hunt_failures ->> v_area.id::text)::int, 0) + 1))
     where character_id = v_char and night_id = v_night;
  end if;

  v_view := jsonb_build_object(
    'area', v_area.name, 'method', p ->> 'method', 'result', v_out -> 'roll' ->> 'result',
    'dice', v_out -> 'roll' -> 'dice', 'difficulty', v_out ->> 'difficulty', 'blood', v_blood,
    'blood_now', v_new_blood, 'vessel', v_out ->> 'vessel', 'complication', v_out ->> 'complication',
    'hunger', v_out -> 'hunger' ->> 'required', 'lost_control', v_out -> 'hunger' ->> 'lostControl',
    'humanity_check', v_out ->> 'humanityCheck');

  insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, targets, choices, status,
                             result_view, profile_version, engine_version, resolved_at)
  values ((p ->> 'idempotency_key')::uuid, 'hunt.' || (p ->> 'method'), v_char, (p ->> 'persona_id')::uuid,
          jsonb_build_array(v_area.id), jsonb_build_object('desired', p -> 'desired', 'willpower', p -> 'willpower'),
          'resolved', v_view, p ->> 'profile_version', p ->> 'engine_version', now())
  returning id into v_action;

  insert into public.roll (action_id, roller_character_id, pool, difficulty, dice, willpower, result, rng_ref)
  values (v_action, v_char, (v_out -> 'roll' ->> 'pool')::smallint, (v_out ->> 'difficulty')::smallint,
          array(select jsonb_array_elements_text(v_out -> 'roll' -> 'dice')::smallint),
          coalesce((p ->> 'willpower')::boolean, false), v_out -> 'roll', p ->> 'rng_ref');
  insert into game_private.action_outcome (action_id, outcome) values (v_action, v_out);

  for t in select * from jsonb_array_elements(coalesce(v_out -> 'traces', '[]')) loop
    insert into game_private.trace (chronicle_id, kind, severity, payload, caused_by_action_id)
    values (v_chronicle, t ->> 'kind', (t ->> 'severity')::smallint,
            jsonb_build_object('area_id', v_area.id, 'method', p ->> 'method'), v_action);
  end loop;

  v_event := public.new_event(v_chronicle, 'hunt.resolved', 'area', v_area.id,
                              jsonb_build_object('blood', v_blood, 'exposure', v_delta),
                              jsonb_build_object('characterId', v_char), v_action);
  perform public.emit(v_event, v_char, null, 'hunt.result', v_view, '{}', 'feed');
  return jsonb_build_object('action_id', v_action, 'result', v_view, 'replayed', false);
end;
$$;

-- ---------- XP-köp ----------
-- Spelservern har redan prövat köpet i regelmotorn. Här kontrolleras att värdet inte ändrats sedan dess.
create or replace function public.buy_trait(
  p_character uuid, p_group text, p_key text, p_from int, p_to int, p_cost int
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sheet public.character_sheet;
  v_current int;
  v_chapter uuid;
  v_event bigint;
  v_chronicle uuid;
begin
  select * into v_sheet from public.character_sheet where character_id = p_character for update;
  if v_sheet.character_id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_current := case p_group
    when 'attributes' then (v_sheet.attributes ->> p_key)::int
    when 'abilities' then coalesce((v_sheet.abilities ->> p_key)::int, 0)
    when 'disciplines' then coalesce((v_sheet.disciplines ->> p_key)::int, 0)
    when 'virtues' then (v_sheet.virtues ->> p_key)::int
    when 'humanity' then v_sheet.humanity
    when 'willpower' then v_sheet.willpower_perm
  end;
  if v_current is distinct from p_from or p_to <> p_from + 1 then
    raise exception 'STALE' using errcode = 'P0001';
  end if;
  if v_sheet.xp_unspent < p_cost then
    raise exception 'INSUFFICIENT_XP' using errcode = 'P0001';
  end if;

  update public.character_sheet set
    attributes = case when p_group = 'attributes' then jsonb_set(attributes, array[p_key], to_jsonb(p_to)) else attributes end,
    abilities = case when p_group = 'abilities' then jsonb_set(abilities, array[p_key], to_jsonb(p_to)) else abilities end,
    disciplines = case when p_group = 'disciplines' then jsonb_set(disciplines, array[p_key], to_jsonb(p_to)) else disciplines end,
    virtues = case when p_group = 'virtues' then jsonb_set(virtues, array[p_key], to_jsonb(p_to)) else virtues end,
    humanity = case when p_group = 'humanity' then p_to else humanity end,
    willpower_perm = case when p_group = 'willpower' then p_to else willpower_perm end,
    willpower_cur = case when p_group = 'willpower' then willpower_cur + 1 else willpower_cur end,
    xp_unspent = xp_unspent - p_cost,
    version = version + 1
  where character_id = p_character;

  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_chapter := public.current_chapter(v_chronicle);
  insert into public.xp_ledger (character_id, chapter_id, type, amount, note)
  values (p_character, v_chapter, 'spend', -p_cost, p_group || '.' || p_key || ' ' || p_from || '→' || p_to);
  v_event := public.new_event(v_chronicle, 'xp.spent', 'character', p_character,
                              jsonb_build_object('trait', p_group || '.' || p_key, 'to', p_to, 'cost', p_cost),
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'xp.spent',
                      jsonb_build_object('group', p_group, 'key', p_key, 'to', p_to, 'cost', p_cost), '{}', 'feed');
  return jsonb_build_object('ok', true, 'to', p_to, 'cost', p_cost);
end;
$$;

-- ---------- Nattbyte och kapitelskifte ----------
-- Körs var femte minut. Idempotent: varje natt stängs en gång och varje kapitel avräknas en gång.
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
  for ch in select id from public.chronicle loop
    perform public.current_night(ch.id);

    -- Nattbyte: stäng nätter som är över.
    for n in select * from public.night
              where chronicle_id = ch.id and closed_at is null and ends_at <= now()
              order by date for update skip locked loop
      update public.area a set capacity_left = a.hunt_capacity
        from public.district d where d.id = a.district_id and d.chronicle_id = ch.id;
      -- +1 Vilja för den som var aktiv under natten, högst det permanenta värdet.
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
      for r in select c.id from public.character c where c.chronicle_id = ch.id and c.status = 'active' loop
        update public.character_sheet set willpower_cur = willpower_perm where character_id = r.id;
        -- Deltagande: minst tre egna inlägg om minst 100 tecken under kapitlet.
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
      -- Exponeringen klingar av med 1 där inget nytt har hänt under kapitlet.
      update public.area a set exposure = greatest(0, a.exposure - 1)
        from public.district d
       where d.id = a.district_id and d.chronicle_id = ch.id
         and (a.last_exposure_at is null or a.last_exposure_at < k.starts_at);
      update public.chapter set status = 'post' where id = k.id;
      perform public.current_chapter(ch.id);
      v_chapters := v_chapters + 1;
    end loop;
  end loop;
  return jsonb_build_object('nights', v_nights, 'chapters', v_chapters);
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('advance-time', '*/5 * * * *', 'select public.advance_time()');
  end if;
end;
$$;

-- ---------- Behörigheter ----------

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.current_chapter(uuid)',
    'public.current_night(uuid)',
    'public.touch_night(uuid)',
    'public.record_hunt(jsonb)',
    'public.buy_trait(uuid, text, text, integer, integer, integer)',
    'public.advance_time()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

revoke execute on function public.hunting_grounds(uuid) from public, anon;
grant execute on function public.hunting_grounds(uuid) to authenticated, service_role;

-- Svarsfönstrets väntande verkan ligger i game_private, som PostgREST inte exponerar.
-- Spelservern läser den genom den här funktionen.
create or replace function public.window_pending_effect(p_window uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pending_effect from game_private.response_window_effect where window_id = p_window;
$$;
revoke execute on function public.window_pending_effect(uuid) from public, anon, authenticated;
grant execute on function public.window_pending_effect(uuid) to service_role;
