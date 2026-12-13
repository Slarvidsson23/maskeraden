-- Datamodellen för arvet (G6 i utvecklingsplanen för Giovannikrönikan).
--
-- Giovannikrönikan följer samma spelare genom fyra delar och 555 år. Det spelaren gjorde i del I måste kunna läsas
-- i del II, också när hon börjar med en ny rollperson. Därför byggs datan nu, före del I:s innehåll:
--
-- legacy_key: arvsnycklar per konto, med delens prefix (giovanni-1: till giovanni-4:). Berättelsen skriver dem med
--   effekten legacy; de förseglas när delen är slut (effekten legacy_seal). Nästa del läser de förseglade nycklarna
--   från det senast avslutade försöket i varje del.
-- item: föremål med tillstånd (vilande, aktivt, slitet, förstört) och slitage. Svepningen och skorna är inga bevis:
--   de vilar i århundraden, slits och vaknar. Villkoret holds läser både bevis och föremål.
-- progeny: rollens avkomma, med öde.
-- character.previous_character_id: rollen som en ny rad fortsätter (mellanspelen i G8).
--
-- Allt läses bara av den egna spelaren, via funktioner som inte lämnar ut rollperson-id.

alter table public.character add column previous_character_id uuid references public.character (id);

create table public.legacy_key (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.account (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  key text not null check (key ~ '^giovanni-[1-4]:[a-z0-9][a-z0-9.:-]{0,79}$'),
  recorded_at timestamptz not null default now(),
  sealed_at timestamptz,
  unique (character_id, key)
);
create index legacy_key_account on public.legacy_key (account_id, sealed_at);
alter table public.legacy_key enable row level security;
revoke all on public.legacy_key from anon, authenticated;

create table public.item (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9-]{2,60}$'),
  name text not null,
  description text not null default '',
  state text not null default 'dormant' check (state in ('dormant', 'active', 'worn', 'destroyed')),
  wear smallint not null default 0 check (wear between 0 and 10),
  holder_character_id uuid references public.character (id) on delete set null,
  place_id uuid references public.place (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (chronicle_id, key)
);
alter table public.item enable row level security;
revoke all on public.item from anon, authenticated;

create table public.progeny (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  clan text,
  fate text not null default 'alive' check (fate in ('alive', 'torpor', 'missing', 'dead')),
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (character_id, name)
);
alter table public.progeny enable row level security;
revoke all on public.progeny from anon, authenticated;

-- Arvet en rollperson läser: för varje del de förseglade nycklarna från kontots senast avslutade försök, plus
-- rollens egna nycklar (förseglade eller inte).
create or replace function public.legacy_for(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select id, account_id from public.character where id = p_character),
  latest as (
    select distinct on (substring(lk.key from '^giovanni-[1-4]')) substring(lk.key from '^giovanni-[1-4]') as part,
           lk.character_id
      from public.legacy_key lk, me
     where lk.account_id = me.account_id and lk.sealed_at is not null and lk.character_id <> me.id
     order by substring(lk.key from '^giovanni-[1-4]'), lk.sealed_at desc, lk.id desc
  )
  select coalesce(jsonb_agg(distinct k.key), '[]')
    from (select lk.key from public.legacy_key lk join latest l on l.character_id = lk.character_id
           where lk.sealed_at is not null and substring(lk.key from '^giovanni-[1-4]') = l.part
          union all
          select lk.key from public.legacy_key lk, me where lk.character_id = me.id) k;
$$;
revoke execute on function public.legacy_for(uuid) from public, anon, authenticated;
grant execute on function public.legacy_for(uuid) to service_role;

-- Läsvägar för spelaren. Inga id:n lämnar dem.
create or replace function public.my_legacy(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then public.legacy_for(p_character) else '[]'::jsonb end;
$$;
revoke execute on function public.my_legacy(uuid) from public, anon;
grant execute on function public.my_legacy(uuid) to authenticated, service_role;

create or replace function public.my_items(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', i.key, 'name', i.name, 'description', i.description,
                                               'state', i.state, 'wear', i.wear) order by i.name), '[]')
    from public.item i
   where i.holder_character_id = p_character and public.owns_character(p_character);
$$;
revoke execute on function public.my_items(uuid) from public, anon;
grant execute on function public.my_items(uuid) to authenticated, service_role;

create or replace function public.my_progeny(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'clan', p.clan, 'fate', p.fate, 'note', p.note)
                            order by p.created_at), '[]')
    from public.progeny p
   where p.character_id = p_character and public.owns_character(p_character);
$$;
revoke execute on function public.my_progeny(uuid) from public, anon;
grant execute on function public.my_progeny(uuid) to authenticated, service_role;

-- Berättelsens effekter för arvet: legacy, legacy_seal, item och progeny. Först i kedjan; resten går vidare.
alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_fore_arv;
revoke execute on function public.apply_story_effects_fore_arv(uuid, jsonb, text, integer, text, text)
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
  v_char public.character;
  v_part text;
  v_n integer;
begin
  select * into v_char from public.character where id = p_character;
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'legacy' then
        -- En arvsnyckel för en senare del. Rollen utan konto (en bifigur) lämnar inget arv.
        if v_char.account_id is null or coalesce(e ->> 'key', '') !~ '^giovanni-[1-4]:[a-z0-9][a-z0-9.:-]{0,79}$' then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          insert into public.legacy_key (account_id, character_id, key)
          values (v_char.account_id, p_character, e ->> 'key')
          on conflict (character_id, key) do nothing;
          v_applied := v_applied || jsonb_build_array(e);
        end if;
      when 'legacy_seal' then
        -- Delen är slut: rollens nycklar för den delen blir arv som nästa del läser.
        v_part := coalesce(e ->> 'part', '');
        update public.legacy_key set sealed_at = clock_timestamp()
         where character_id = p_character and sealed_at is null
           and (v_part = '' or key like 'giovanni-' || v_part || ':%');
        get diagnostics v_n = row_count;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('sealed', v_n));
      when 'item' then
        -- Ett föremål: rollen får det, lämnar det ifrån sig, eller det byter tillstånd eller slits.
        if coalesce(e ->> 'key', '') !~ '^[a-z0-9-]{2,60}$'
           or coalesce(e ->> 'state', 'dormant') not in ('dormant', 'active', 'worn', 'destroyed') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          insert into public.item (chronicle_id, key, name, description, state, holder_character_id)
          values (v_char.chronicle_id, e ->> 'key', coalesce(e ->> 'name', e ->> 'key'),
                  coalesce(e ->> 'description', ''), coalesce(e ->> 'state', 'dormant'),
                  case when coalesce((e ->> 'give')::boolean, true) then p_character end)
          on conflict (chronicle_id, key) do update set
            name = coalesce(e ->> 'name', public.item.name),
            description = coalesce(e ->> 'description', public.item.description),
            state = coalesce(e ->> 'state', public.item.state),
            wear = least(10, greatest(0, public.item.wear + coalesce((e ->> 'wear')::int, 0))),
            holder_character_id = case
              when (e ->> 'drop')::boolean then null
              when (e ->> 'give')::boolean then p_character
              else public.item.holder_character_id end,
            updated_at = now();
          -- Slitet till tio är förstört.
          update public.item set state = 'destroyed'
           where chronicle_id = v_char.chronicle_id and key = e ->> 'key' and wear >= 10;
          v_applied := v_applied || jsonb_build_array(e);
        end if;
      when 'progeny' then
        -- Avkomma: ett nytt barn, eller ett nytt öde för ett som finns.
        if length(coalesce(e ->> 'name', '')) not between 1 and 80
           or coalesce(e ->> 'fate', 'alive') not in ('alive', 'torpor', 'missing', 'dead') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
          continue;
        end if;
        insert into public.progeny (character_id, name, clan, fate, note)
        values (p_character, e ->> 'name', e ->> 'clan', coalesce(e ->> 'fate', 'alive'), coalesce(e ->> 'note', ''))
        on conflict (character_id, name) do update set
          fate = coalesce(e ->> 'fate', public.progeny.fate),
          clan = coalesce(e ->> 'clan', public.progeny.clan),
          note = coalesce(nullif(e ->> 'note', ''), public.progeny.note);
        v_applied := v_applied || jsonb_build_array(e);
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_fore_arv(p_character, v_rest, p_area_slug, p_blood_max, p_title,
                                                          p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
