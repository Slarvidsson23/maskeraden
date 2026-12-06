-- Människorna på platserna: bifigurer som finns på en plats under vissa timmar och som svarar när en
-- rollperson talar till dem. Bifigurens profil (röst, drag, svar) finns i packages/content/src/manniskor.ts.
-- Här finns bara när och var hon är, och kopplingen till den rollperson (is_npc) som står i scenen, så att
-- förmågor går att använda på henne.

create table public.npc_presence (
  npc_id uuid not null references public.npc (id) on delete cascade,
  place_id uuid not null references public.place (id) on delete cascade,
  -- Timme i Vinterhamns tid, 0–23. from 22 och to 3 betyder 22.00–03.59.
  from_hour smallint not null check (from_hour between 0 and 23),
  to_hour smallint not null check (to_hour between 0 and 23),
  primary key (npc_id, place_id, from_hour)
);
-- Källdata. Spelare ser bifiguren i scenen när hon är där, aldrig schemat.
alter table public.npc_presence enable row level security;
revoke all on public.npc_presence from anon, authenticated;

/** Vinterhamns timme just nu. */
create or replace function public.city_hour(p_at timestamptz default now())
returns smallint
language sql
stable
set search_path = ''
as $$
  select extract(hour from (p_at at time zone 'Europe/Stockholm'))::smallint;
$$;

create or replace function public.npc_here(p_from smallint, p_to smallint, p_hour smallint)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case when p_from <= p_to then p_hour between p_from and p_to else p_hour >= p_from or p_hour <= p_to end;
$$;

-- Ställer platsens bifigurer i ordning innan en rollperson går in: de som ska vara där kommer in, de vars
-- timmar är slut går. Körs av spelservern. Returnerar hur många som kom.
create or replace function public.populate_place(p_place uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hour smallint := public.city_hour();
  r record;
  n integer := 0;
begin
  for r in
    select distinct on (c.id) c.id as character_id, sp.scene_id,
           bool_or(public.npc_here(pr.from_hour, pr.to_hour, v_hour)) over (partition by c.id) as due
      from public.npc_presence pr
      join public.npc on npc.id = pr.npc_id
      join public.persona pe on pe.id = npc.persona_id
      join public.character c on c.id = pe.character_id and c.is_npc and c.status = 'active'
      left join public.scene_participant sp on sp.character_id = c.id and sp.left_at is null
     where pr.place_id = p_place
  loop
    if r.due and r.scene_id is null then
      perform public.join_scene(r.character_id, p_place, false);
      n := n + 1;
    elsif not r.due and r.scene_id is not null
          and exists (select 1 from public.scene s where s.id = r.scene_id and s.place_id = p_place) then
      perform public.leave_scene(r.character_id, r.scene_id);
    end if;
  end loop;
  return n;
end;
$$;

-- När den sista spelaren har gått går bifigurerna också, så att scenen stängs.
create or replace function public.settle_npcs(p_scene uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  if exists (select 1 from public.active_participants(p_scene) ap
               join public.character c on c.id = ap.character_id
              where not c.is_npc) then
    return;
  end if;
  for r in select ap.character_id from public.active_participants(p_scene) ap
             join public.character c on c.id = ap.character_id
            where c.is_npc and exists (select 1 from public.npc join public.persona pe on pe.id = npc.persona_id
                                        where pe.character_id = c.id
                                          and exists (select 1 from public.npc_presence pr where pr.npc_id = npc.id))
  loop
    perform public.leave_scene(r.character_id, p_scene);
  end loop;
end;
$$;

revoke execute on function public.populate_place(uuid) from public, anon, authenticated;
revoke execute on function public.settle_npcs(uuid) from public, anon, authenticated;
grant execute on function public.populate_place(uuid) to service_role;
grant execute on function public.settle_npcs(uuid) to service_role;
