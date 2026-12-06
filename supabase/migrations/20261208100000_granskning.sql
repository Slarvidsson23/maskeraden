-- Åtgärder efter granskningen inför Pilot A:
--  1. Jakträtt: en enda beräkning för kartan, jaktmarkerna, direktjakten och rutinerna.
--  2. Rutiner och spårupptäckt körs vid nattbytet, av en arbetare som kan återupptas utan dubbel verkan.
--  3. Deltagar-XP räknas på registrerade bidrag, inte på inläggens längd.

-- =====================================================================
-- 1. Jakträtt
-- =====================================================================

-- Den som innehar ett område jagar där som i sin domän, och det gäller även furstens eget område. Elysium och
-- förbjudna områden är stängda för alla. Allmänningar är öppna. Allt annat är tjuvjakt.
create or replace function public.hunt_rights(p_character uuid, p_area uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when a.status in ('elysium', 'forbidden') then 'forbidden'
           when a.holder_character_id = p_character then 'domain'
           when a.status = 'prince' and exists (
             select 1 from public.mandate m join public.office o on o.id = m.office_id
              where o.chronicle_id = d.chronicle_id and o.kind = 'prince' and m.revoked_at is null
                and m.holder_character_id = p_character) then 'domain'
           when a.status = 'commons' then 'commons'
           else 'none'
         end
    from public.area a join public.district d on d.id = a.district_id
   where a.id = p_area;
$$;
revoke execute on function public.hunt_rights(uuid, uuid) from public, anon, authenticated;
grant execute on function public.hunt_rights(uuid, uuid) to service_role;

create or replace function public.hunting_grounds(p_character uuid)
returns table (area_id uuid, name text, district text, description text, rights text, plenty text, calm text,
               failures_tonight integer)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.name, d.name, a.description,
         public.hunt_rights(p_character, a.id),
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

create or replace function public.city_map(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else jsonb_build_object(
    'districts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'description', d.description)
                                            order by d.name)
                             from public.district d join public.character c on c.id = p_character
                                                    and c.chronicle_id = d.chronicle_id), '[]'),
    'areas', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'district_id', a.district_id, 'name', a.name, 'description', a.description, 'status', a.status,
        'x', a.map_x, 'y', a.map_y,
        'holder', case when a.holder_persona_id is null then null else public.persona_label(p_character, a.holder_persona_id) end,
        'mine', a.holder_character_id = p_character,
        'rights', public.hunt_rights(p_character, a.id)))
      from public.area a join public.district d on d.id = a.district_id
      join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id), '[]'))
  end;
$$;

-- En jakt som redan är sparad under nyckeln. Spelservern frågar först, så att ett omsänt anrop efter ett
-- tappat svar ger samma utfall och inte slår nya tärningar.
create or replace function public.hunt_replay(p_character uuid, p_key uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('action_id', a.id, 'result', a.result_view, 'replayed', true)
    from public.action a
   where a.idempotency_key = p_key and a.actor_character_id = p_character and a.card_id like 'hunt.%';
$$;
revoke execute on function public.hunt_replay(uuid, uuid) from public, anon, authenticated;
grant execute on function public.hunt_replay(uuid, uuid) to service_role;

-- =====================================================================
-- 2. Nattens arbete: rutiner och spårupptäckt vid nattbytet
-- =====================================================================

create table game_private.setting (
  key text primary key,
  value text not null
);
alter table game_private.setting enable row level security;
-- Bara nattbyten efter den här migrationen köas, så att inga rutiner körs två gånger vid övergången.
insert into game_private.setting (key, value) values ('night_work_since', now()::text);

-- En rad per rollperson och avslutad natt. Raden är klar när rapporten är skickad.
create table game_private.night_work (
  character_id uuid not null references public.character (id) on delete cascade,
  night_id uuid not null references public.night (id) on delete cascade,
  hours smallint not null check (hours between 0 and 6),
  claimed_at timestamptz,
  attempts smallint not null default 0,
  done_at timestamptz,
  primary key (character_id, night_id)
);
alter table game_private.night_work enable row level security;

-- Varje rutinsteg verkställs högst en gång per natt. Raden skrivs i samma transaktion som verkan.
create table game_private.routine_step (
  character_id uuid not null references public.character (id) on delete cascade,
  night_id uuid not null references public.night (id) on delete cascade,
  routine_id uuid not null references public.routine (id) on delete cascade,
  line jsonb not null,
  pause text,
  created_at timestamptz not null default now(),
  primary key (character_id, night_id, routine_id)
);
alter table game_private.routine_step enable row level security;

-- Köa nattens arbete för nätter som är över: den som har rutiner, en domän eller hundar. Den som inte var
-- inloggad har alla sex timmarna kvar till sina rutiner.
create or replace function public.enqueue_night_work()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := (select value::timestamptz from game_private.setting where key = 'night_work_since');
  v_count integer;
begin
  insert into game_private.night_work (character_id, night_id, hours)
  select c.id, n.id, greatest(0, least(6, coalesce(cn.hours_left, 6)))
    from public.night n
    join public.character c on c.chronicle_id = n.chronicle_id and c.status = 'active'
    left join public.character_night cn on cn.character_id = c.id and cn.night_id = n.id
   where n.closed_at is not null and n.closed_at >= coalesce(v_since, '-infinity')
     and n.closed_at > now() - interval '2 days'
     and (exists (select 1 from public.routine r where r.character_id = c.id and r.active)
          or exists (select 1 from public.area a where a.holder_character_id = c.id)
          or exists (select 1 from public.hound h where h.sheriff_character_id = c.id))
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Arbetaren tar några rader åt gången. En rad som tagits men inte blivit klar på fem minuter tas igen.
create or replace function public.claim_night_work(p_character uuid default null, p_limit integer default 20)
returns table (character_id uuid, night_id uuid, hours smallint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  update game_private.night_work w
     set claimed_at = now(), attempts = w.attempts + 1
   where (w.character_id, w.night_id) in (
           select x.character_id, x.night_id from game_private.night_work x
             join public.night n on n.id = x.night_id
            where x.done_at is null and x.attempts < 5
              and (x.claimed_at is null or x.claimed_at < now() - interval '5 minutes')
              and (p_character is null or x.character_id = p_character)
            order by n.date
            limit greatest(1, p_limit)
            for update of x skip locked)
  returning w.character_id, w.night_id, w.hours;
end;
$$;

-- Ett rutinsteg som redan är gjort den här natten: raden och ev. paus, annars null.
create or replace function public.routine_step_get(p_character uuid, p_night uuid, p_routine uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('line', s.line, 'pause', s.pause)
    from game_private.routine_step s
   where s.character_id = p_character and s.night_id = p_night and s.routine_id = p_routine;
$$;

-- Markera ett steg som gjort. Används efter en jakt, som själv är idempotent genom sin nyckel.
create or replace function public.routine_step_done(p_character uuid, p_night uuid, p_routine uuid, p_line jsonb,
                                                    p_pause text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into game_private.routine_step (character_id, night_id, routine_id, line, pause)
  values (p_character, p_night, p_routine, p_line, p_pause)
  on conflict do nothing;
  return found;
end;
$$;

-- Affärer: steget och pengarna i samma transaktion.
create or replace function public.routine_business(p_character uuid, p_night uuid, p_routine uuid, p_capital integer,
                                                   p_line jsonb, p_pause text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.routine_step_done(p_character, p_night, p_routine, p_line, p_pause) then
    return false;
  end if;
  if p_capital > 0 then
    perform public.purse_add(p_character, null, 'income', p_capital, 0, null, 0, 'Affärer');
  end if;
  return true;
end;
$$;

-- Träning: steget och framsteget i samma transaktion.
create or replace function public.routine_training(p_character uuid, p_night uuid, p_routine uuid, p_ability text,
                                                   p_target smallint, p_threshold smallint, p_gained integer,
                                                   p_roll jsonb, p_line jsonb, p_pause text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.routine_step_done(p_character, p_night, p_routine, p_line, p_pause) then
    return false;
  end if;
  perform public.record_training(p_character, p_ability, p_target, p_threshold, p_gained, 0, true, p_roll);
  return true;
end;
$$;

-- Avsluta nattens arbete: rapporten i Sedan sist och pauserna, en gång.
create or replace function public.finish_night_work(p_character uuid, p_night uuid, p_lines jsonb, p_pause jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update game_private.night_work set done_at = now()
   where character_id = p_character and night_id = p_night and done_at is null;
  if not found then
    return false;
  end if;
  perform public.finish_routines(p_character, p_night, p_lines, p_pause);
  return true;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.enqueue_night_work()', 'public.claim_night_work(uuid, integer)',
    'public.routine_step_get(uuid, uuid, uuid)', 'public.routine_step_done(uuid, uuid, uuid, jsonb, text)',
    'public.routine_business(uuid, uuid, uuid, integer, jsonb, text)',
    'public.routine_training(uuid, uuid, uuid, text, smallint, smallint, integer, jsonb, jsonb, text)',
    'public.finish_night_work(uuid, uuid, jsonb, jsonb)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

-- Väck arbetaren när det finns något att göra. Adressen sätts av driftsättningen med configure_night_worker.
create or replace function public.kick_night_worker()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text := (select value from game_private.setting where key = 'night_worker_url');
begin
  if v_url is null or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return false;
  end if;
  if not exists (select 1 from game_private.night_work
                  where done_at is null and attempts < 5
                    and (claimed_at is null or claimed_at < now() - interval '5 minutes')) then
    return false;
  end if;
  execute 'select net.http_post(url := $1, body := ''{}''::jsonb, headers := ''{"Content-Type": "application/json"}''::jsonb)'
    using v_url;
  return true;
end;
$$;
revoke execute on function public.kick_night_worker() from public, anon, authenticated;

create or replace function public.configure_night_worker(p_url text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_url !~ '^https://[a-z0-9-]+\.supabase\.co/functions/v1/night$' then
    raise exception 'BAD_URL' using errcode = 'P0001';
  end if;
  insert into game_private.setting (key, value) values ('night_worker_url', p_url)
  on conflict (key) do update set value = excluded.value;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('night-work', '* * * * *', 'select public.kick_night_worker()');
    return 'schemalagd';
  end if;
  return 'sparad';
end;
$$;
revoke execute on function public.configure_night_worker(text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end;
$$;

create or replace function public.advance_time_all()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  v := public.advance_time();
  update public.character set consequence_level = consequence_pending, consequence_pending = null, consequence_from = null
   where consequence_pending is not null and consequence_from <= now();
  return v || jsonb_build_object(
    'meetings', public.close_meetings(),
    'summons', public.expire_summons(),
    'delayed', public.run_delayed_consequences(),
    'news', public.generate_news(),
    'night_work', public.enqueue_night_work());
end;
$$;

-- =====================================================================
-- 3. Deltagar-XP på registrerade bidrag
-- =====================================================================

-- Bidrag under en period: en scen med fler än en rollperson som hon spelat i och som är avslutad eller som hon
-- lämnat, en ledtråd eller ett scenariobidrag, ett brev som nått en annan rollperson, ett svar på en kallelse, ett
-- tips till sheriffen och en avslutad story. Inläggens antal och längd spelar ingen roll.
create or replace function public.chapter_contributions(p_character uuid, p_from timestamptz, p_to timestamptz)
returns table (kind text, ref uuid, at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select 'scene', s.id, max(p.created_at)
    from public.scene s
    join public.post p on p.scene_id = s.id and p.author_character_id = p_character
                      and p.mode in ('say', 'emote', 'whisper') and p.created_at >= p_from and p.created_at < p_to
   where exists (select 1 from public.post o
                  where o.scene_id = s.id and o.author_character_id <> p_character
                    and o.mode in ('say', 'emote', 'whisper') and o.created_at >= p_from and o.created_at < p_to)
     and (s.status = 'closed'
          or exists (select 1 from public.scene_participant sp
                      where sp.scene_id = s.id and sp.character_id = p_character
                        and sp.left_at is not null and sp.left_at < p_to))
   group by s.id
  union all
  select 'clue', f.clue_id, f.found_at from public.scenario_clue_found f
   where f.character_id = p_character and f.found_at >= p_from and f.found_at < p_to
  union all
  select 'scenario', sc.scenario_id, sc.created_at from public.scenario_contribution sc
   where sc.character_id = p_character and sc.created_at >= p_from and sc.created_at < p_to
  union all
  select 'letter', l.id, l.delivered_at from public.letter l
   where l.from_character_id = p_character and l.to_character_id <> p_character
     and l.delivered_at >= p_from and l.delivered_at < p_to
  union all
  select 'answer', c.id, c.decided_at from public.court_case c
   where c.kind = 'summons' and c.subject_character_id = p_character and c.decided_by_label = 'Svar'
     and c.decided_at >= p_from and c.decided_at < p_to
  union all
  select 'tip', t.id, t.created_at from public.tip t
   where t.from_character_id = p_character and t.created_at >= p_from and t.created_at < p_to
  union all
  select 'story', r.id, r.ended_at from public.story_run r
   where r.character_id = p_character and r.status = 'done' and r.ended_at >= p_from and r.ended_at < p_to;
$$;
revoke execute on function public.chapter_contributions(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.chapter_contributions(uuid, timestamptz, timestamptz) to service_role;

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
        -- Deltagande räknas på registrerade bidrag, aldrig på inläggens antal eller längd.
        if exists (select 1 from public.chapter_contributions(r.id, k.starts_at, k.ends_at)) then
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
