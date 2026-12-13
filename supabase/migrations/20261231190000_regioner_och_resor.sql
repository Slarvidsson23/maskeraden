-- Regioner, rutter och resor (G3 i utvecklingsplanen för Giovannikrönikan).
--
-- Vinterhamn är en stad. Giovannikrönikan har platser som ligger dagsresor från varandra: ett värdshus, ett
-- herresäte, en borg och ett kloster i del I, tre städer i del II. Geografin får därför en nivå till, region, och
-- vägar mellan platser, route. En resa kostar timmar, eller spelas som en resescen (en berättelse). En resa som tar
-- mer än en natt har alltid en resescen, där dagvilan på vägen blir ett val med risker.
--
-- Rollen kan också flyttas av berättelsen: effekten move { place, reason } med skälen travel, kidnapped,
-- unconscious, dominated och summoned. Hon vaknar på den nya platsen med en rad i Sedan sist om hur hon kom dit.
--
-- Vinterhamn ändras inte: dess stadsdelar och platser har ingen region, och den har inga rutter.

create table public.region (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id) on delete cascade,
  slug text not null,
  name text not null,
  kind text not null check (kind in ('city', 'landscape')),
  description text not null default '',
  unique (chronicle_id, slug)
);
alter table public.region enable row level security;
revoke all on public.region from anon;
-- Regionernas namn är lika offentliga som stadsdelarnas, i de krönikor spelaren har en rollperson i.
create policy region_read on public.region for select to authenticated
  using (chronicle_id in (select public.my_chronicles()));

alter table public.district add column region_id uuid references public.region (id);
-- Platser i ett landskap (värdshuset, borgen) ligger inte i någon stadsdel, men i en region.
alter table public.place add column region_id uuid references public.region (id);

-- Vägar mellan platser. En väg utan kunskapsnyckel känner alla till; med nyckel bara den som vet om den.
create table public.route (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id) on delete cascade,
  slug text not null,
  from_place_id uuid not null references public.place (id) on delete cascade,
  to_place_id uuid not null references public.place (id) on delete cascade,
  hours smallint not null default 1 check (hours between 0 and 6),
  nights smallint not null default 0 check (nights between 0 and 60),
  transport text not null default 'fot' check (transport in ('fot', 'hast', 'vagn', 'skepp', 'tag', 'bil')),
  danger smallint not null default 0 check (danger between 0 and 5),
  travel_story text check (travel_story ~ '^[a-z0-9-]{2,80}$'),
  knowledge_key text,
  both_ways boolean not null default true,
  unique (chronicle_id, slug),
  check (from_place_id <> to_place_id),
  -- En resa över flera nätter kräver dagvila på vägen, och den spelas alltid som en resescen.
  check (nights = 0 or travel_story is not null)
);
alter table public.route enable row level security;
revoke all on public.route from anon, authenticated;

-- En pågående resa: varifrån och vart. Resescenens slut (effekten arrive) flyttar rollen dit, eller tillbaka.
create table public.travel_run (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  route_id uuid not null references public.route (id) on delete cascade,
  from_place_id uuid not null references public.place (id),
  to_place_id uuid not null references public.place (id),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  outcome text check (outcome in ('arrived', 'turned_back', 'moved'))
);
create unique index travel_run_one_active on public.travel_run (character_id) where ended_at is null;
alter table public.travel_run enable row level security;
revoke all on public.travel_run from anon, authenticated;

-- Platsen rollen står på just nu, eller null.
create or replace function public.place_of(p_character uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.place_id from public.scene_participant sp join public.scene s on s.id = sp.scene_id
   where sp.character_id = p_character and sp.left_at is null
   order by sp.joined_at desc limit 1;
$$;
revoke execute on function public.place_of(uuid) from public, anon, authenticated;
grant execute on function public.place_of(uuid) to service_role;

-- Flytta rollen till en plats, av ett skäl. Hon lämnar den scen hon är i och vaknar i platsens scen. Inga krav på
-- att hon får gå dit: berättelsen flyttar henne, också till en plats hon inte kände till. Sedan sist får en rad.
create or replace function public.move_character(p_character uuid, p_place uuid, p_reason text, p_note text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_place public.place;
  v_scene uuid;
  v_persona uuid;
  v_event bigint;
  r record;
begin
  if p_reason not in ('travel', 'kidnapped', 'unconscious', 'dominated', 'summoned', 'moved') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into v_char from public.character where id = p_character and status = 'active' for update;
  select * into v_place from public.place where id = p_place and chronicle_id = v_char.chronicle_id;
  if v_char.id is null or v_place.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_persona := public.active_persona(p_character);
  for r in select sp.scene_id from public.scene_participant sp
            where sp.character_id = p_character and sp.left_at is null loop
    perform public.leave_scene(p_character, r.scene_id);
  end loop;
  select id into v_scene from public.scene
   where place_id = p_place and status = 'open' and room_id is null
   order by created_at desc limit 1
   for update;
  if v_scene is null then
    insert into public.scene (chronicle_id, place_id, pace, host_persona_id)
    values (v_char.chronicle_id, p_place, 'live', v_persona)
    returning id into v_scene;
  end if;
  insert into public.scene_participant (scene_id, character_id, persona_id)
  values (v_scene, p_character, v_persona);
  v_event := public.new_event(v_char.chronicle_id, 'character.moved', 'scene', v_scene,
                              jsonb_build_object('reason', p_reason), jsonb_build_object('personaId', v_persona));
  perform public.emit(v_event, p_character, v_scene, 'travel.moved',
                      jsonb_build_object('place', v_place.name, 'reason', p_reason, 'note', coalesce(p_note, '')),
                      '{}', 'notice');
  return v_scene;
end;
$$;
revoke execute on function public.move_character(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.move_character(uuid, uuid, text, text) to service_role;

-- Läsväg: vägarna från platsen rollen står på, som hon känner till. Inga rollperson-id lämnar funktionen.
create or replace function public.my_routes(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with here as (select public.place_of(p_character) as place_id)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'to', p.name, 'hours', r.hours, 'nights', r.nights, 'transport', r.transport,
           'danger', r.danger, 'scene', r.travel_story is not null) order by p.name), '[]')
    from public.character c
    cross join here h
    join public.route r on r.chronicle_id = c.chronicle_id
                       and (r.from_place_id = h.place_id or (r.both_ways and r.to_place_id = h.place_id))
    join public.place p on p.id = case when r.from_place_id = h.place_id then r.to_place_id else r.from_place_id end
   where c.id = p_character and public.owns_character(p_character)
     and (r.knowledge_key is null
          or exists (select 1 from public.knowledge_item k where k.character_id = c.id and k.key = r.knowledge_key));
$$;
revoke execute on function public.my_routes(uuid) from public, anon;
grant execute on function public.my_routes(uuid) to authenticated, service_role;

-- Res längs en väg. Utan resescen: timmarna dras och rollen är framme. Med resescen: resan börjar, berättelsen
-- startas i samma transaktion (start_story drar dess timmar), och dess slut avgör var hon hamnar. En väg går att
-- resa hur många gånger som helst, så resescenen har ingen väntetid ('always').
create or replace function public.travel(
  p_character uuid, p_route uuid,
  p_story_version integer default null, p_entry text default null, p_story_hours integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_route public.route;
  v_here uuid := public.place_of(p_character);
  v_to uuid;
  v_run uuid;
begin
  select * into v_char from public.character where id = p_character and status = 'active' for update;
  select * into v_route from public.route where id = p_route and chronicle_id = v_char.chronicle_id;
  if v_char.id is null or v_route.id is null or v_here is null
     or not (v_route.from_place_id = v_here or (v_route.both_ways and v_route.to_place_id = v_here))
     or (v_route.knowledge_key is not null
         and not exists (select 1 from public.knowledge_item k
                          where k.character_id = p_character and k.key = v_route.knowledge_key)) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.story_run where character_id = p_character and status = 'active') then
    raise exception 'STORY_ACTIVE' using errcode = 'P0001';
  end if;
  v_to := case when v_route.from_place_id = v_here then v_route.to_place_id else v_route.from_place_id end;
  if v_route.travel_story is null then
    perform public.spend_hours(p_character, v_route.hours);
    perform public.move_character(p_character, v_to, 'travel');
    return jsonb_build_object('story', null);
  end if;
  if p_story_version is null or p_entry is null then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  update public.travel_run set ended_at = now(), outcome = 'moved'
   where character_id = p_character and ended_at is null;
  insert into public.travel_run (character_id, route_id, from_place_id, to_place_id)
  values (p_character, v_route.id, v_here, v_to)
  returning id into v_run;
  return jsonb_build_object('story', v_route.travel_story,
                            'run', public.start_story(p_character, v_route.travel_story, p_story_version, p_entry,
                                                      coalesce(p_story_hours, v_route.hours), 'always'));
end;
$$;
revoke execute on function public.travel(uuid, uuid, integer, text, integer) from public, anon, authenticated;
grant execute on function public.travel(uuid, uuid, integer, text, integer) to service_role;

-- Berättelsens flyttar: move och arrive. Effekterna läggs först i kedjan; resten går vidare som förut.
alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_fore_resor;
revoke execute on function public.apply_story_effects_fore_resor(uuid, jsonb, text, integer, text, text)
  from public, anon, authenticated;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  v_rest jsonb := '[]';
  v_applied jsonb := '[]';
  v_place uuid;
  v_run public.travel_run;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'move' then
        -- Berättelsen flyttar rollen. En plats som inte finns i krönikan ändrar ingenting.
        select id into v_place from public.place where chronicle_id = v_chronicle and slug = e ->> 'place';
        if v_place is null then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          update public.travel_run set ended_at = now(), outcome = 'moved'
           where character_id = p_character and ended_at is null;
          perform public.move_character(p_character, v_place, coalesce(e ->> 'reason', 'moved'),
                                        coalesce(e ->> 'note', ''));
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'done'));
        end if;
      when 'arrive' then
        -- Resescenens slut: framme, eller tillbaka dit resan började.
        select * into v_run from public.travel_run where character_id = p_character and ended_at is null for update;
        if v_run.id is null then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          update public.travel_run
             set ended_at = now(),
                 outcome = case when coalesce((e ->> 'back')::boolean, false) then 'turned_back' else 'arrived' end
           where id = v_run.id;
          perform public.move_character(p_character,
                                        case when coalesce((e ->> 'back')::boolean, false) then v_run.from_place_id
                                             else v_run.to_place_id end,
                                        'travel', coalesce(e ->> 'note', ''));
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'done'));
        end if;
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_fore_resor(p_character, v_rest, p_area_slug, p_blood_max, p_title,
                                                            p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
