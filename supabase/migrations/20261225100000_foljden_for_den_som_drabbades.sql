-- Följden för den som drabbades (Mänsklighet och korrigeringsplan, 12 december): ett val sparar vem som
-- påverkades, var och hur, också när samvetet inte prövas. Raden syns bara för rollens egen spelare: i kvittot
-- och under platsens namn. Personen själv märker följden genom flaggan i nästa scen.
create table public.person_trace (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.character (id) on delete cascade,
  person text not null check (length(person) between 1 and 80),
  key text not null check (key ~ '^[a-z0-9.-]{1,80}$'),
  kind text not null check (kind in ('hjalp', 'skada', 'lofte', 'mote')),
  place text not null check (place ~ '^[a-z0-9-]{1,80}$'),
  note text not null check (length(note) between 1 and 400),
  source text,
  created_at timestamptz not null default now()
);
create index person_trace_character_place on public.person_trace (character_id, place, created_at desc);
alter table public.person_trace enable row level security;
create policy person_trace_read_own on public.person_trace for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.person_trace from anon, authenticated;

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
  v_ok boolean;
  v_cost integer;
  v_have integer;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'relation' then
        perform public.relate(p_character, e ->> 'npc', coalesce((e ->> 'trust')::int, 0),
                              coalesce(e ->> 'belief', ''), coalesce(e ->> 'note', ''),
                              coalesce((e ->> 'respect')::int, 0), coalesce((e ->> 'loyalty')::int, 0));
        v_applied := v_applied || jsonb_build_array(e);
      when 'business' then
        v_ok := public.business_story_effect(p_character, e ->> 'slug', coalesce((e ->> 'loyalty')::int, 0),
                                             coalesce((e ->> 'visibility')::int, 0), coalesce((e ->> 'level')::int, 0),
                                             coalesce((e ->> 'capital')::int, 0), coalesce(e ->> 'note', ''));
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', case when v_ok then 'done' else 'unchanged' end));
      when 'capital' then
        -- Något i berättelsen kostar pengar. Har rollen mindre dras det hon har; kvittot säger hur mycket.
        v_cost := least(0, coalesce((e ->> 'amount')::int, 0));
        v_have := coalesce((select capital from public.purse where character_id = p_character), 0);
        v_cost := greatest(v_cost, -greatest(v_have, 0));
        if v_cost < 0 then
          perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'purchase', v_cost, 0, null, 0,
                                   coalesce(e ->> 'note', ''));
        end if;
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('paid', -v_cost));
      when 'affected' then
        -- Någon bär en följd av valet, också under syndens tröskel. Flaggan låter nästa möte känna av det.
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', true)
        on conflict (character_id, key) do update set value = true, set_at = now();
        insert into public.person_trace (character_id, person, key, kind, place, note, source)
        values (p_character, e ->> 'person', e ->> 'key', e ->> 'kind', e ->> 'place', e ->> 'note', p_source);
        v_applied := v_applied || jsonb_build_array(e);
      when 'tie_threat' then
        update public.character set tie_threat = coalesce((e ->> 'active')::boolean, false)
         where id = p_character and tie_name is not null and tie_state is distinct from 'forlorat';
        v_applied := v_applied || jsonb_build_array(e);
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_base(p_character, v_rest, p_area_slug, p_blood_max, p_title,
                                                      p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
