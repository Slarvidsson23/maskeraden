-- Rörelserna upptäcks: en rollperson ser bara de verksamheter hon har varit nära, hört talas om eller äger. Den som
-- är i ett område (en scen på en plats där, eller en berättelse som utspelar sig där) ser verksamheterna i det.
-- Pratar folk redan om en ny ägare (synlighet 2 eller mer) anar hon också att någon står bakom.

create table public.business_seen (
  character_id uuid not null references public.character (id) on delete cascade,
  business_id uuid not null references public.business (id) on delete cascade,
  how text not null default '',
  seen_at timestamptz not null default now(),
  primary key (character_id, business_id)
);
alter table public.business_seen enable row level security;
revoke all on public.business_seen from anon, authenticated;

-- Allt i ett område blir sett. Returnerar hur många som var nya.
create or replace function public.discover_area(p_character uuid, p_area uuid, p_how text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
  b record;
begin
  if p_area is null or exists (select 1 from public.character where id = p_character and is_npc) then
    return 0;
  end if;
  with ins as (
    insert into public.business_seen (character_id, business_id, how)
    select p_character, bb.id, p_how from public.business bb
      join public.character c on c.id = p_character and c.chronicle_id = bb.chronicle_id
     where bb.area_id = p_area
    on conflict do nothing
    returning business_id
  )
  select count(*) into n from ins;
  for b in select bb.id, bb.owner_persona_id from public.business bb
            where bb.area_id = p_area and bb.owner_character_id is not null
              and bb.owner_character_id <> p_character and bb.visibility >= 2 loop
    perform public.business_learn(p_character, b.id, 1, null, 'Folk där pratar om en ny ägare');
  end loop;
  return n;
end;
$$;

create or replace function public.discover_area_slug(p_character uuid, p_area_slug text, p_how text)
returns integer
language sql
security definer
set search_path = ''
as $$
  select public.discover_area(p_character,
    (select a.id from public.area a join public.district d on d.id = a.district_id
       join public.character c on c.id = p_character and c.chronicle_id = d.chronicle_id
      where a.slug = p_area_slug), p_how);
$$;

-- En scen på en plats i ett område.
create or replace function public.business_on_scene_join()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_area uuid;
  v_place text;
begin
  select p.area_id, p.name into v_area, v_place
    from public.scene s join public.place p on p.id = s.place_id where s.id = new.scene_id;
  perform public.discover_area(new.character_id, v_area, 'Du har varit på ' || coalesce(v_place, 'platsen'));
  return new;
end;
$$;
create trigger scene_participant_discovers after insert on public.scene_participant
  for each row execute function public.business_on_scene_join();

-- De som redan har varit i ett område har sett det.
insert into public.business_seen (character_id, business_id, how)
select distinct sp.character_id, b.id, 'Du har varit där'
  from public.scene_participant sp
  join public.scene s on s.id = sp.scene_id
  join public.place p on p.id = s.place_id
  join public.business b on b.area_id = p.area_id
  join public.character c on c.id = sp.character_id and not c.is_npc and c.chronicle_id = b.chronicle_id
on conflict do nothing;
-- Och den som redan har hört om en, eller äger den, har sett den.
insert into public.business_seen (character_id, business_id, how)
select character_id, business_id, 'Du har hört talas om den' from public.business_knowledge
on conflict do nothing;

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

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.discover_area(uuid, uuid, text)',
    'public.discover_area_slug(uuid, text, text)',
    'public.business_on_scene_join()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
