-- Speltestet: en rik rollperson hade inte råd med något. Startkapitalet följer Resources tydligare (V20:
-- Resources 3 är välbärgad), och en rörelse kostar 3 K per nivå i stället för 5 K. Den som redan finns får
-- mellanskillnaden i startkapital, en gång.

create or replace function public.start_capital(p_resources integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (array[0, 3, 6, 10, 15, 22])[least(5, greatest(0, p_resources)) + 1] * 100;
$$;
revoke execute on function public.start_capital(integer) from public, anon, authenticated;

create or replace function public.purse_on_sheet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start integer := public.start_capital(coalesce((new.backgrounds ->> 'resources')::int, 0));
begin
  insert into public.purse (character_id, capital) values (new.character_id, v_start) on conflict do nothing;
  if v_start > 0 then
    insert into public.economy_ledger (character_id, kind, capital, note)
    values (new.character_id, 'start', v_start, 'Startkapital');
  end if;
  return new;
end;
$$;



-- Mellanskillnaden för dem som redan finns. Bokförs som start, så att den bara ges en gång.
with diff as (
  select s.character_id,
         public.start_capital(coalesce((s.backgrounds ->> 'resources')::int, 0))
           - (array[0, 2, 4, 7, 11, 16])[least(5, greatest(0, coalesce((s.backgrounds ->> 'resources')::int, 0))) + 1] * 100
           as amount
    from public.character_sheet s
    join public.purse p on p.character_id = s.character_id
   where not exists (select 1 from public.economy_ledger l
                      where l.character_id = s.character_id and l.note = 'Justerat startkapital')
), paid as (
  update public.purse p set capital = p.capital + d.amount
    from diff d where d.character_id = p.character_id and d.amount > 0
  returning p.character_id, d.amount
)
insert into public.economy_ledger (character_id, kind, capital, note)
select character_id, 'start', amount, 'Justerat startkapital' from paid;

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
  -- Man köper bara in sig i det man har sett eller hört talas om.
  if b.id is null or not exists (select 1 from public.business_seen s where s.character_id = p_character
                                                                        and s.business_id = b.id)
                  and not exists (select 1 from public.business_knowledge k where k.character_id = p_character
                                                                              and k.business_id = b.id) then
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
  v_price := b.level * 300;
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

-- En salong kostar 1 K. Speltestet: 3 K var nästan hälften av en välbärgad rollpersons inkomst för ett kapitel,
-- och salongen ska vara något man har råd att pröva.
create or replace function public.salon_host(p_character uuid, p_place text, p_date date, p_kind text, p_title text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ch public.character;
  v_place uuid;
  v_id uuid;
begin
  select * into v_ch from public.character where id = p_character;
  if v_ch.court_standing <> 'recognized' then
    raise exception 'NOT_RECOGNIZED' using errcode = 'P0001';
  end if;
  select id into v_place from public.place
   where chronicle_id = v_ch.chronicle_id and slug = p_place and kind in ('elysium', 'club', 'permanent');
  if v_place is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_date <= (now() at time zone 'Europe/Stockholm')::date or p_date > (now() at time zone 'Europe/Stockholm')::date + 14
     or p_kind not in ('kultur', 'divertissemang', 'schack') or length(trim(p_title)) not between 3 and 80 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.salon where host_character_id = p_character and status = 'planned') then
    raise exception 'ALREADY_HOSTING' using errcode = 'P0001';
  end if;
  -- Två salonger samma natt på samma plats går inte.
  if exists (select 1 from public.salon where place_id = v_place and night_date = p_date and status = 'planned') then
    raise exception 'TAKEN' using errcode = 'P0001';
  end if;
  if coalesce((select capital from public.purse where character_id = p_character), 0) < 100 then
    raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
  end if;
  perform public.purse_add(p_character, public.current_chapter(v_ch.chronicle_id), 'salon', -100, 0, null, 0,
                           trim(p_title));
  insert into public.salon (chronicle_id, host_character_id, host_persona_id, place_id, kind, title, night_date)
  values (v_ch.chronicle_id, p_character, public.active_persona(p_character), v_place, p_kind, trim(p_title), p_date)
  returning id into v_id;
  perform public.empire_bump(p_character, 1);
  return v_id;
end;
$$;
