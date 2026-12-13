-- Låsta scener, tillstånd och ensemble (G4 i utvecklingsplanen för Giovannikrönikan).
--
-- Middagen i del I tar ifrån rollen kontrollen: hon kan inte gå därifrån, hon kan domineras eller slås medvetslös,
-- och tolv andra gäster lever eller dör omkring henne.
--
-- story_run.locked: en låst berättelse. Spelservern nekar Gå därifrån, vila, resor, jakt och platsbyten medan den
--   pågår. Effekten release släpper låset.
-- character_condition: dominerad, medvetslös eller fastkedjad, av vem och sedan när. Effekten condition.
-- ensemble_fate: varje ensemblemedlems öde i krönikan (källdata). ensemble_seen: vilka medlemmar rollen har
--   uppfattat, och om hon vet vad de heter. Spelaren får aldrig ensemblens hela lista, bara de hon har uppfattat.

alter table public.story_run add column locked boolean not null default false;

create table public.character_condition (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.character (id) on delete cascade,
  kind text not null check (kind in ('dominated', 'unconscious', 'chained')),
  by_label text check (length(by_label) <= 80),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index character_condition_active on public.character_condition (character_id, kind) where ended_at is null;
alter table public.character_condition enable row level security;
revoke all on public.character_condition from anon, authenticated;

create table public.ensemble_fate (
  chronicle_id uuid not null references public.chronicle (id) on delete cascade,
  ensemble text not null check (ensemble ~ '^[a-z0-9-]{2,40}$'),
  member text not null check (member ~ '^[a-z0-9-]{2,40}$'),
  fate text not null default 'alive' check (fate in ('alive', 'dead', 'fled', 'missing')),
  changed_at timestamptz not null default now(),
  primary key (chronicle_id, ensemble, member)
);
alter table public.ensemble_fate enable row level security;
revoke all on public.ensemble_fate from anon, authenticated;

create table public.ensemble_seen (
  character_id uuid not null references public.character (id) on delete cascade,
  ensemble text not null check (ensemble ~ '^[a-z0-9-]{2,40}$'),
  member text not null check (member ~ '^[a-z0-9-]{2,40}$'),
  named boolean not null default false,
  seen_at timestamptz not null default now(),
  primary key (character_id, ensemble, member)
);
alter table public.ensemble_seen enable row level security;
revoke all on public.ensemble_seen from anon, authenticated;

-- Är rollen i en låst berättelse just nu?
create or replace function public.story_locked(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.story_run where character_id = p_character and status = 'active' and locked);
$$;
revoke execute on function public.story_locked(uuid) from public, anon, authenticated;
grant execute on function public.story_locked(uuid) to service_role;

-- Ensemblerna så som rollen har uppfattat dem: { ensemble: { medlem: { fate, named } } }. Bara uppfattade medlemmar.
create or replace function public.ensemble_for(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(x.ensemble, x.members), '{}')
    from (select s.ensemble,
                 jsonb_object_agg(s.member, jsonb_build_object('fate', coalesce(f.fate, 'alive'), 'named', s.named))
                   as members
            from public.ensemble_seen s
            join public.character c on c.id = s.character_id
            left join public.ensemble_fate f on f.chronicle_id = c.chronicle_id and f.ensemble = s.ensemble
                                             and f.member = s.member
           where s.character_id = p_character
           group by s.ensemble) x;
$$;
revoke execute on function public.ensemble_for(uuid) from public, anon, authenticated;
grant execute on function public.ensemble_for(uuid) to service_role;

create or replace function public.my_ensemble(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then public.ensemble_for(p_character) else '{}'::jsonb end;
$$;
revoke execute on function public.my_ensemble(uuid) from public, anon;
grant execute on function public.my_ensemble(uuid) to authenticated, service_role;

-- Berättelsens effekter: release, condition, fate och meet. Först i kedjan; resten går vidare.
alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_fore_middagen;
revoke execute on function public.apply_story_effects_fore_middagen(uuid, jsonb, text, integer, text, text)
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
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'release' then
        update public.story_run set locked = false where character_id = p_character and status = 'active';
        v_applied := v_applied || jsonb_build_array(e);
      when 'condition' then
        if coalesce(e ->> 'kind', '') not in ('dominated', 'unconscious', 'chained') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        elsif coalesce((e ->> 'on')::boolean, true) then
          insert into public.character_condition (character_id, kind, by_label)
          values (p_character, e ->> 'kind', left(e ->> 'by', 80))
          on conflict (character_id, kind) where ended_at is null do update set by_label = excluded.by_label;
          v_applied := v_applied || jsonb_build_array(e);
        else
          update public.character_condition set ended_at = now()
           where character_id = p_character and kind = e ->> 'kind' and ended_at is null;
          v_applied := v_applied || jsonb_build_array(e);
        end if;
      when 'fate' then
        if coalesce(e ->> 'ensemble', '') !~ '^[a-z0-9-]{2,40}$' or coalesce(e ->> 'member', '') !~ '^[a-z0-9-]{2,40}$'
           or coalesce(e ->> 'fate', '') not in ('alive', 'dead', 'fled', 'missing') then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          insert into public.ensemble_fate (chronicle_id, ensemble, member, fate)
          values (v_chronicle, e ->> 'ensemble', e ->> 'member', e ->> 'fate')
          on conflict (chronicle_id, ensemble, member) do update set fate = excluded.fate, changed_at = now();
          v_applied := v_applied || jsonb_build_array(e);
        end if;
      when 'meet' then
        if coalesce(e ->> 'ensemble', '') !~ '^[a-z0-9-]{2,40}$' or coalesce(e ->> 'member', '') !~ '^[a-z0-9-]{2,40}$' then
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        else
          insert into public.ensemble_seen (character_id, ensemble, member, named)
          values (p_character, e ->> 'ensemble', e ->> 'member', coalesce((e ->> 'name')::boolean, false))
          on conflict (character_id, ensemble, member)
            do update set named = public.ensemble_seen.named or excluded.named;
          v_applied := v_applied || jsonb_build_array(e);
        end if;
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_fore_middagen(p_character, v_rest, p_area_slug, p_blood_max,
                                                               p_title, p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
