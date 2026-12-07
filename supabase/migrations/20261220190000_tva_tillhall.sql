-- Två tillhåll (steg 9). Det officiella är det rollen har uppgett för hovet: det står i protokollet, och det är där
-- den som vill henne illa letar. Det verkliga är där hon sover. Så länge de skiljer sig letar den som hämnas på fel
-- ställe. Men den som har en lögn i protokollet kan bli påkommen.

alter table public.haven
  add column official_area_id uuid references public.area (id),
  add column official_name text check (official_name is null or length(official_name) between 2 and 60),
  add column lie_found_at timestamptz;

-- Uppge ett officiellt tillhåll för hovet. Utan område: det officiella är det verkliga igen.
create or replace function public.haven_official(p_character uuid, p_area uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.haven where character_id = p_character) then
    raise exception 'NO_HAVEN' using errcode = 'P0001';
  end if;
  if p_area is not null and not exists (
       select 1 from public.area a join public.district d on d.id = a.district_id
         join public.character c on c.chronicle_id = d.chronicle_id
        where a.id = p_area and c.id = p_character and a.status not in ('elysium', 'forbidden')) then
    raise exception 'SCENE_RULE' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, 1);
  update public.haven
     set official_area_id = p_area, official_name = case when p_area is null then null else p_name end,
         lie_found_at = case when p_area is null then lie_found_at else null end
   where character_id = p_character;
end;
$$;
revoke execute on function public.haven_official(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.haven_official(uuid, uuid, text) to service_role;

-- Någon har sett var rollen verkligen sover. Sheriffen får veta, och det officiella tillhållet stryks ur protokollet.
create or replace function public.haven_lie_found(p_character uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_event bigint;
begin
  update public.haven set official_area_id = null, official_name = null, lie_found_at = now()
   where character_id = p_character and official_area_id is not null;
  if not found then
    return;
  end if;
  perform public.relate(p_character, 'ruth', -1, 'ljuger om sitt tillhåll',
                        'Fick veta att tillhållet i protokollet inte är där du sover.');
  v_event := public.new_event(v_chronicle, 'haven.lie_found', 'character', p_character, '{}',
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'haven.lie_found', '{}', '{}', 'feed');
end;
$$;
revoke execute on function public.haven_lie_found(uuid) from public, anon, authenticated;
grant execute on function public.haven_lie_found(uuid) to service_role;

-- Den som hämnas letar där protokollet säger att rollen sover. Ett vakt eller ett falskt tillhåll håller hen borta.
create or replace function public.npc_strike_back(p_character uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_guard text := (select name from public.retainer
                    where character_id = p_character and status = 'active' and task = 'vakta' limit 1);
  v_decoy text := (select official_name from public.haven
                    where character_id = p_character and official_area_id is not null
                      and official_area_id is distinct from area_id);
  v_cost integer;
  v_event bigint;
  v_count integer := 0;
begin
  for r in select m.npc_id, n.name from public.npc_memory m join public.npc n on n.id = m.npc_id
            where m.character_id = p_character and 'hämnas' = any (m.marks) loop
    v_cost := case when v_guard is not null or v_decoy is not null then 0
                   else least(200, greatest(0, coalesce((select capital from public.purse
                                                          where character_id = p_character), 0))) end;
    if v_cost > 0 then
      perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'secret', -v_cost, 0, null, 0,
                               r.name || ' slog tillbaka');
    end if;
    update public.npc_memory set marks = array_replace(marks, 'hämnas', 'har hämnats'), updated_at = now()
     where npc_id = r.npc_id and character_id = p_character;
    v_event := public.new_event(v_chronicle, 'npc.struck_back', 'character', p_character, '{}',
                                jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'npc.struck_back',
                        jsonb_build_object('npc', r.name, 'cost', v_cost / 100, 'guard', v_guard,
                                           'decoy', case when v_guard is null then v_decoy end), '{}', 'feed');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
