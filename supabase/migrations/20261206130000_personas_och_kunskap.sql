-- Personas, förklädnader och masker, kunskapsposter och misstankar (E1.3), med igenkänning vid möte.
-- Regelmotorn avgör om ett ansikte känns igen (recognize); servern håller reda på vem som får veta vad.

-- =====================================================================
-- Aktiv persona: alias, förklädnad eller Obfuscate 3-mask
-- =====================================================================

alter table public.character add column active_persona_id uuid references public.persona (id);

create or replace function public.active_persona(p_character uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.id from public.character c join public.persona p on p.id = c.active_persona_id and p.retired_at is null
      where c.id = p_character),
    (select id from public.persona where character_id = p_character and is_primary));
$$;

-- Ett alias. p_appearance null = samma ansikte som den egna personan. p_kind och p_strength kommer från
-- regelmotorns disguise() eller mask().
create or replace function public.create_alias(
  p_character uuid, p_name text, p_short_desc text, p_description text, p_kind text, p_strength smallint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app uuid;
  v_id uuid;
begin
  if p_kind not in ('base', 'mundane_disguise', 'obfuscate_mask') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if (select count(*) from public.persona where character_id = p_character and not is_primary and retired_at is null) >= 3 then
    raise exception 'ALIAS_LIMIT' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.scene_participant where character_id = p_character and left_at is null) then
    raise exception 'IN_SCENE' using errcode = 'P0001';
  end if;
  if p_kind = 'base' then
    select appearance_id into v_app from public.persona where character_id = p_character and is_primary;
  else
    insert into public.appearance (character_id, description, kind, strength)
    values (p_character, coalesce(p_description, ''), p_kind, greatest(0, least(5, p_strength)))
    returning id into v_app;
  end if;
  insert into public.persona (character_id, display_name, short_desc, appearance_id, is_primary)
  values (p_character, p_name, p_short_desc, v_app, false)
  returning id into v_id;
  return v_id;
end;
$$;

-- Byt persona. Inte mitt i en scen: man går ut som en och kommer in som en annan.
create or replace function public.switch_persona(p_character uuid, p_persona uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.scene_participant where character_id = p_character and left_at is null) then
    raise exception 'IN_SCENE' using errcode = 'P0001';
  end if;
  if p_persona is not null and not exists (select 1 from public.persona where id = p_persona
                                            and character_id = p_character and retired_at is null) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.character set active_persona_id = p_persona where id = p_character;
  -- En mask varar bara tills den tas av.
  update public.persona p set retired_at = now()
    from public.appearance a
   where p.character_id = p_character and p.id is distinct from p_persona and not p.is_primary
     and a.id = p.appearance_id and a.kind = 'obfuscate_mask' and p.retired_at is null;
  return public.active_persona(p_character);
end;
$$;

create or replace function public.my_personas(p_character uuid)
returns table (id uuid, display_name text, short_desc text, kind text, strength smallint, is_primary boolean,
               active boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.short_desc, coalesce(a.kind, 'base'), coalesce(a.strength, 0)::smallint, p.is_primary,
         p.id = public.active_persona(p_character)
    from public.persona p left join public.appearance a on a.id = p.appearance_id
   where p.character_id = p_character and p.retired_at is null and public.owns_character(p_character)
   order by p.is_primary desc, p.created_at;
$$;

-- =====================================================================
-- Kunskapsposter och samband
-- =====================================================================

create table public.knowledge_entry (
  id uuid primary key default public.uuid_v7(),
  observer_character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id) on delete cascade,
  field text not null check (field in ('klan', 'sekt', 'ämbete', 'tillhåll', 'sire', 'generation', 'väsen', 'alias',
                                       'övrigt')),
  value text not null check (length(value) between 1 and 200),
  source text not null check (length(source) between 2 and 120),
  certainty text not null check (certainty in ('confirmed', 'claimed', 'suspicion')),
  learned_at timestamptz not null default now()
);
create unique index knowledge_once on public.knowledge_entry (observer_character_id, persona_id, field, value, source);
alter table public.knowledge_entry enable row level security;
-- Uppgifter kan vara fel. Servern berättar aldrig för observatören att en uppgift är fel.
create policy knowledge_read_own on public.knowledge_entry for select to authenticated
  using (public.owns_character(observer_character_id));
revoke insert, update, delete on public.knowledge_entry from anon, authenticated;

create table public.persona_link (
  id uuid primary key default public.uuid_v7(),
  observer_character_id uuid not null references public.character (id) on delete cascade,
  persona_a uuid not null references public.persona (id) on delete cascade,
  persona_b uuid not null references public.persona (id) on delete cascade,
  certainty text not null default 'suspicion' check (certainty in ('suspicion', 'confirmed')),
  source text not null,
  created_at timestamptz not null default now(),
  check (persona_a < persona_b)
);
create unique index persona_link_once on public.persona_link (observer_character_id, persona_a, persona_b);
alter table public.persona_link enable row level security;
create policy persona_link_read_own on public.persona_link for select to authenticated
  using (public.owns_character(observer_character_id));
revoke insert, update, delete on public.persona_link from anon, authenticated;

-- Prövningar som redan gjorts i en scen, så att ingen slår om samma ansikte gång på gång.
create table game_private.recognition_check (
  scene_id uuid not null references public.scene (id) on delete cascade,
  observer_character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id) on delete cascade,
  linked_persona_id uuid not null references public.persona (id) on delete cascade,
  recognized boolean not null,
  checked_at timestamptz not null default now(),
  primary key (scene_id, observer_character_id, persona_id, linked_persona_id)
);

create or replace function public.add_knowledge(
  p_observer uuid, p_persona uuid, p_field text, p_value text, p_source text, p_certainty text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.knowledge_entry (observer_character_id, persona_id, field, value, source, certainty)
  select p_observer, p_persona, p_field, p_value, p_source, p_certainty
   where p_observer <> (select character_id from public.persona where id = p_persona)
  on conflict do nothing;
$$;

-- Spelarens egen anteckning om en persona hon känner till.
create or replace function public.note_knowledge(
  p_character uuid, p_persona uuid, p_field text, p_value text, p_certainty text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.recognition where observer_character_id = p_character and persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_certainty not in ('claimed', 'suspicion') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  perform public.add_knowledge(p_character, p_persona, p_field, p_value, 'Egen anteckning', p_certainty);
end;
$$;

-- Par att pröva i en scen: en observatör som uppfattar en persona vars ansikte (eller verkliga ansikte, under
-- förklädnad eller mask) hon redan känner under ett annat namn.
create or replace function public.pending_recognitions(p_scene uuid)
returns table (observer_character_id uuid, persona_id uuid, linked_persona_id uuid, level smallint, cover text,
               strength smallint, same_face boolean, bearer_character_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select o.character_id, t.persona_id, q.id, r.level,
         case a.kind when 'obfuscate_mask' then 'mask' when 'mundane_disguise' then 'disguise' else 'none' end,
         a.strength,
         q.appearance_id = a.id or a.kind in ('mundane_disguise', 'obfuscate_mask'),
         t.character_id
    from public.active_participants(p_scene) t
    join public.persona tp on tp.id = t.persona_id
    join public.appearance a on a.id = tp.appearance_id
    join public.active_participants(p_scene) o on o.character_id <> t.character_id
    join public.persona q on q.character_id = t.character_id and q.id <> t.persona_id
    join public.appearance qa on qa.id = q.appearance_id and qa.kind = 'base'
    join public.recognition r on r.observer_character_id = o.character_id and r.persona_id = q.id
                             and r.level >= 1 and r.face_known
   where public.perceives(o.character_id, p_scene, t.character_id)
     and (q.appearance_id = a.id or a.kind in ('mundane_disguise', 'obfuscate_mask'))
     and not exists (select 1 from public.persona_link l
                      where l.observer_character_id = o.character_id
                        and l.persona_a = least(t.persona_id, q.id) and l.persona_b = greatest(t.persona_id, q.id))
     and not exists (select 1 from game_private.recognition_check rc
                      where rc.scene_id = p_scene and rc.observer_character_id = o.character_id
                        and rc.persona_id = t.persona_id and rc.linked_persona_id = q.id);
$$;

-- Utfallet av en prövning. Ett igenkänt ansikte ger en misstanke och en observation till observatören, inget annat.
create or replace function public.record_recognition(
  p_scene uuid, p_observer uuid, p_persona uuid, p_linked uuid, p_recognized boolean, p_through_mask boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_event bigint;
begin
  insert into game_private.recognition_check (scene_id, observer_character_id, persona_id, linked_persona_id, recognized)
  values (p_scene, p_observer, p_persona, p_linked, p_recognized) on conflict do nothing;
  if not found or not p_recognized then
    return;
  end if;
  insert into public.persona_link (observer_character_id, persona_a, persona_b, certainty, source)
  values (p_observer, least(p_persona, p_linked), greatest(p_persona, p_linked), 'suspicion',
          case when p_through_mask then 'Auspex' else 'Igenkänt ansikte' end)
  on conflict do nothing;
  select chronicle_id into v_chronicle from public.scene where id = p_scene;
  v_event := public.new_event(v_chronicle, 'recognition.suspicion', 'scene', p_scene, '{}',
                              jsonb_build_object('system', 'recognition'));
  perform public.emit(v_event, p_observer, p_scene,
                      case when p_through_mask then 'recognition.through_mask' else 'recognition.face' end,
                      jsonb_build_object('persona', p_persona, 'linked', p_linked), array[p_persona, p_linked], 'scene');
end;
$$;

-- Ett bekräftat samband: bevis, vittnesmål från nivå 4, eget erkännande eller hovets fastställelse.
create or replace function public.confirm_link(p_observer uuid, p_a uuid, p_b uuid, p_source text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.persona_link (observer_character_id, persona_a, persona_b, certainty, source)
  values (p_observer, least(p_a, p_b), greatest(p_a, p_b), 'confirmed', p_source)
  on conflict (observer_character_id, persona_a, persona_b) do update
    set certainty = 'confirmed', source = excluded.source;
$$;

-- Kontaktbokens uppgifter och samband, med etiketter så som observatören känner personerna.
create or replace function public.my_knowledge(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else jsonb_build_object(
    'entries', coalesce((select jsonb_agg(jsonb_build_object('persona_id', k.persona_id, 'field', k.field,
                                                            'value', k.value, 'source', k.source,
                                                            'certainty', k.certainty, 'learned_at', k.learned_at)
                                          order by k.learned_at desc)
                           from public.knowledge_entry k where k.observer_character_id = p_character), '[]'),
    'links', coalesce((select jsonb_agg(jsonb_build_object('a', l.persona_a, 'b', l.persona_b,
                                                          'a_label', public.persona_label(p_character, l.persona_a),
                                                          'b_label', public.persona_label(p_character, l.persona_b),
                                                          'certainty', l.certainty, 'source', l.source)
                                        order by l.created_at desc)
                         from public.persona_link l where l.observer_character_id = p_character), '[]'))
  end;
$$;

-- En presentation i en scen ger åhörarna personans påstådda klan, som en påstådd uppgift.
create or replace function public.knowledge_on_introduce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clan text;
begin
  if new.template = 'post.introduce' then
    select claimed_clan into v_clan from public.persona where id = (new.params ->> 'author')::uuid;
    if v_clan is not null then
      perform public.add_knowledge(new.recipient_character_id, (new.params ->> 'author')::uuid, 'klan', v_clan,
                                   'Egen presentation', 'claimed');
    end if;
  end if;
  return new;
end;
$$;
create trigger observation_knowledge after insert on public.observation
  for each row when (new.template = 'post.introduce') execute function public.knowledge_on_introduce();

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.active_persona(uuid)',
    'public.create_alias(uuid, text, text, text, text, smallint)',
    'public.switch_persona(uuid, uuid)',
    'public.add_knowledge(uuid, uuid, text, text, text, text)',
    'public.note_knowledge(uuid, uuid, text, text, text)',
    'public.pending_recognitions(uuid)',
    'public.record_recognition(uuid, uuid, uuid, uuid, boolean, boolean)',
    'public.confirm_link(uuid, uuid, uuid, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.my_personas(uuid)', 'public.my_knowledge(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
revoke execute on function public.knowledge_on_introduce() from public, anon, authenticated;
