-- Socialt spel (E1.9) med Harpya och primogen (E1.8): statusmarkörer, klanprestige och tjänsteskulder.

-- =====================================================================
-- Ämbeten som spelare kan inneha
-- =====================================================================


-- Spelledningen tillsätter och avsätter. Servern håller exakt ett verkställande mandat per ämbete.
create or replace function public.appoint_office(p_office uuid, p_character uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_office public.office;
  v_persona uuid;
  v_id uuid;
  v_event bigint;
begin
  select * into v_office from public.office where id = p_office for update;
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  if v_office.id is null or v_persona is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.mandate set revoked_at = now() where office_id = p_office and revoked_at is null;
  if p_character is not null then
    insert into public.mandate (office_id, holder_character_id, holder_persona_id)
    values (p_office, p_character, v_persona) returning id into v_id;
    v_event := public.new_event(v_office.chronicle_id, 'court.appointed', 'office', p_office,
                                jsonb_build_object('office', v_office.name), jsonb_build_object('system', 'staff'));
    perform public.emit(v_event, p_character, null, 'court.appointed', jsonb_build_object('office', v_office.name),
                        '{}', 'notice');
  end if;
  return v_id;
end;
$$;

create or replace function public.vacate_office(p_office uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.mandate set revoked_at = now() where office_id = p_office and revoked_at is null;
$$;

-- =====================================================================
-- Status och prestige
-- =====================================================================

create table public.status_marker (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  subject_character_id uuid not null references public.character (id) on delete cascade,
  subject_persona_id uuid not null references public.persona (id),
  issuer_character_id uuid references public.character (id),
  -- Utgivaren som hon visas: ett namn eller ett erkänt sigill.
  issuer_label text not null check (length(issuer_label) between 2 and 80),
  positive boolean not null,
  label text not null check (length(label) between 2 and 40),
  event_text text not null check (length(event_text) between 3 and 300),
  event_key text not null,
  -- "camarilla" eller "clan:<klan>".
  circle text not null default 'camarilla' check (circle ~ '^(camarilla|clan:[a-z]+)$'),
  status text not null default 'active' check (status in ('active', 'contested', 'consumed', 'struck')),
  contest_reason text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
-- Samma händelse kan ge högst en verksam ändring per person och krets.
create unique index status_marker_once on public.status_marker (subject_character_id, circle, event_key)
  where status <> 'struck';
alter table public.status_marker enable row level security;
revoke all on public.status_marker from anon, authenticated;

create table public.clan_prestige (
  character_id uuid primary key references public.character (id) on delete cascade,
  value smallint not null default 0 check (value between 0 and 5),
  updated_at timestamptz not null default now()
);
alter table public.clan_prestige enable row level security;
create policy clan_prestige_read_own on public.clan_prestige for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.clan_prestige from anon, authenticated;

-- Tre aktiva markörer av samma slag i samma krets ändrar Status (eller prestige) med 1.
create or replace function public.apply_markers(p_subject uuid, p_circle text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pos integer;
  v_neg integer;
  v_change integer;
begin
  select count(*) filter (where positive), count(*) filter (where not positive)
    into v_pos, v_neg
    from public.status_marker
   where subject_character_id = p_subject and circle = p_circle and status = 'active'
     and (expires_at is null or expires_at > now());
  v_change := v_pos / 3 - v_neg / 3;
  if v_pos >= 3 then
    update public.status_marker set status = 'consumed'
     where id in (select id from public.status_marker
                   where subject_character_id = p_subject and circle = p_circle and status = 'active' and positive
                   order by created_at limit (v_pos / 3) * 3);
  end if;
  if v_neg >= 3 then
    update public.status_marker set status = 'consumed'
     where id in (select id from public.status_marker
                   where subject_character_id = p_subject and circle = p_circle and status = 'active' and not positive
                   order by created_at limit (v_neg / 3) * 3);
  end if;
  if v_change <> 0 then
    if p_circle = 'camarilla' then
      update public.character_sheet
         set backgrounds = jsonb_set(coalesce(backgrounds, '{}'), '{status}',
               to_jsonb(greatest(0, least(5, coalesce((backgrounds ->> 'status')::int, 0) + v_change))))
       where character_id = p_subject;
    else
      insert into public.clan_prestige (character_id, value) values (p_subject, greatest(0, least(5, v_change)))
      on conflict (character_id) do update
        set value = greatest(0, least(5, public.clan_prestige.value + v_change)), updated_at = now();
    end if;
  end if;
  return v_change;
end;
$$;

-- Ett yttrande. p_issuer null = hovet eller spelledningen (till exempel en bruten tjänsteskuld).
create or replace function public.give_status_marker(
  p_issuer uuid, p_issuer_label text, p_subject_persona uuid, p_positive boolean, p_label text, p_event_text text,
  p_event_key text, p_circle text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subject uuid;
  v_chronicle uuid;
  v_id uuid;
  v_change integer;
  v_event bigint;
  r record;
begin
  select character_id into v_subject from public.persona where id = p_subject_persona;
  select chronicle_id into v_chronicle from public.character where id = v_subject;
  if v_subject is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_issuer is not null then
    -- Bara en erkänd Harpya ger markörer med formell verkan, och bara om personer hon vet vem de är.
    if not public.holds_office(p_issuer, array['harpy']) then
      raise exception 'NOT_ALLOWED' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.recognition where observer_character_id = p_issuer
                    and persona_id = p_subject_persona and name_known) then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    if p_issuer = v_subject then
      raise exception 'INVALID' using errcode = 'P0001';
    end if;
  end if;
  insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_character_id,
                                    issuer_label, positive, label, event_text, event_key, circle, expires_at)
  values (v_chronicle, v_subject, p_subject_persona, p_issuer, p_issuer_label, p_positive, p_label, p_event_text,
          p_event_key, p_circle, now() + interval '8 weeks')
  returning id into v_id;
  v_change := public.apply_markers(v_subject, p_circle);
  v_event := public.new_event(v_chronicle, 'status.marker', 'status_marker', v_id,
                              jsonb_build_object('positive', p_positive, 'change', v_change),
                              jsonb_build_object('label', p_issuer_label));
  -- Yttrandet hörs i kretsen. Den det gäller ser personan hon själv bar.
  for r in select c.id from public.character c
            where c.chronicle_id = v_chronicle and c.status = 'active' and not c.is_npc
              and (p_circle = 'camarilla' or c.true_clan = substr(p_circle, 6)) loop
    perform public.emit(v_event, r.id, null,
                        case when r.id = v_subject then 'status.marker_you' else 'status.marker' end,
                        jsonb_build_object('subject', p_subject_persona, 'issuer', p_issuer_label, 'label', p_label,
                                           'positive', p_positive, 'event', p_event_text,
                                           'change', case when r.id = v_subject then v_change else 0 end),
                        array[p_subject_persona], case when r.id = v_subject then 'notice' else 'feed' end);
  end loop;
  return v_id;
end;
$$;

-- En annan Harpya kan bestrida tolkningen. Markören vilar tills spelledningen avgjort.
create or replace function public.contest_status_marker(p_harpy uuid, p_marker uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.holds_office(p_harpy, array['harpy']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  update public.status_marker set status = 'contested', contest_reason = p_reason
   where id = p_marker and status = 'active' and issuer_character_id is distinct from p_harpy;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.decide_marker_contest(p_marker uuid, p_uphold boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.status_marker;
begin
  update public.status_marker set status = case when p_uphold then 'active' else 'struck' end
   where id = p_marker and status = 'contested' returning * into m;
  if m.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_uphold then
    perform public.apply_markers(m.subject_character_id, m.circle);
  end if;
end;
$$;

-- Primogen ger eller drar tillbaka prestige inom sin egen klan.
create or replace function public.set_clan_prestige(p_primogen uuid, p_subject_persona uuid, p_delta integer)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clan text;
  v_subject uuid;
  v_value smallint;
  v_event bigint;
  v_chronicle uuid;
begin
  if p_delta not in (-1, 1) then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select o.scope_clan into v_clan from public.mandate m join public.office o on o.id = m.office_id
   where m.holder_character_id = p_primogen and m.revoked_at is null and o.kind = 'primogen';
  select p.character_id into v_subject from public.persona p join public.character c on c.id = p.character_id
   where p.id = p_subject_persona and c.true_clan = v_clan and c.status = 'active';
  if v_clan is null or v_subject is null or v_subject = p_primogen then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.clan_prestige (character_id, value) values (v_subject, greatest(0, p_delta))
  on conflict (character_id) do update
    set value = greatest(0, least(5, public.clan_prestige.value + p_delta)), updated_at = now()
  returning value into v_value;
  select chronicle_id into v_chronicle from public.character where id = v_subject;
  v_event := public.new_event(v_chronicle, 'status.prestige', 'character', v_subject,
                              jsonb_build_object('delta', p_delta), jsonb_build_object('characterId', p_primogen));
  perform public.emit(v_event, v_subject, null, 'status.prestige',
                      jsonb_build_object('delta', p_delta, 'value', v_value), '{}', 'notice');
  return v_value;
end;
$$;

-- Klanens medlemmar, för primogen. Primogen vet vilka som hör till klanen.
create or replace function public.clan_members(p_character uuid)
returns table (persona_id uuid, label text, prestige smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.persona_label(p_character, p.id), coalesce(cp.value, 0)::smallint
    from public.mandate m
    join public.office o on o.id = m.office_id and o.kind = 'primogen'
    join public.character c on c.true_clan = o.scope_clan and c.chronicle_id = o.chronicle_id and c.status = 'active'
                            and c.id <> p_character and not c.is_npc
    join public.persona p on p.character_id = c.id and p.is_primary
    left join public.clan_prestige cp on cp.character_id = c.id
   where m.holder_character_id = p_character and m.revoked_at is null and public.owns_character(p_character)
   order by 2;
$$;

-- Primogen kallar till rådsmöte: furste, seneschal och primogen bjuds in.
create or replace function public.call_council(p_character uuid, p_place uuid, p_starts timestamptz, p_topic text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_persona uuid;
  v_chronicle uuid;
  v_event bigint;
  r record;
begin
  if not public.holds_office(p_character, array['primogen']) and not public.holds_office(p_character, array['prince']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if p_starts < now() then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select id into v_persona from public.persona where character_id = p_character and is_primary;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  insert into public.event (chronicle_id, host_character_id, host_persona_id, place_id, title, description, starts_at,
                            ends_at, visibility)
  values (v_chronicle, p_character, v_persona, p_place, 'Rådsmöte', p_topic, p_starts, p_starts + interval '2 hours',
          'invite')
  returning id into v_id;
  insert into public.event_rsvp (event_id, character_id, status) values (v_id, p_character, 'yes');
  v_event := public.new_event(v_chronicle, 'event.invited', 'event', v_id, '{}', jsonb_build_object('personaId', v_persona));
  for r in select distinct m.holder_character_id as c from public.mandate m join public.office o on o.id = m.office_id
            where o.chronicle_id = v_chronicle and o.kind in ('prince', 'seneschal', 'primogen') and m.revoked_at is null
              and m.holder_character_id <> p_character loop
    insert into public.event_invite (event_id, character_id) values (v_id, r.c) on conflict do nothing;
    perform public.emit(v_event, r.c, null, 'event.invited',
                        jsonb_build_object('host', v_persona, 'title', 'Rådsmöte', 'starts_at', p_starts),
                        array[v_persona], 'inbox');
  end loop;
  return v_id;
end;
$$;

-- =====================================================================
-- Tjänsteskulder
-- =====================================================================

create table public.boon (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  creditor_character_id uuid not null references public.character (id),
  creditor_persona_id uuid not null references public.persona (id),
  debtor_character_id uuid not null references public.character (id),
  debtor_persona_id uuid not null references public.persona (id),
  level text not null check (level in ('trivial', 'minor', 'major', 'life')),
  terms text not null check (length(terms) between 3 and 1000),
  trigger_text text not null default '' check (length(trigger_text) <= 300),
  limits text not null default '' check (length(limits) <= 300),
  transferable boolean not null default false,
  secret boolean not null default true,
  proposed_by text not null check (proposed_by in ('creditor', 'debtor')),
  witness_character_id uuid references public.character (id),
  witness_persona_id uuid references public.persona (id),
  witness_status text check (witness_status in ('pending', 'confirmed', 'declined')),
  status text not null default 'proposed'
    check (status in ('proposed', 'active', 'invoked', 'disputed', 'paid', 'settled', 'forgiven', 'broken', 'declined')),
  request text,
  response text,
  deadline timestamptz,
  history jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (creditor_character_id <> debtor_character_id)
);
create index boon_creditor on public.boon (creditor_character_id);
create index boon_debtor on public.boon (debtor_character_id);
alter table public.boon enable row level security;
-- Parterna läser via my_boons(), som aldrig lämnar ut rollperson-id.
revoke all on public.boon from anon, authenticated;

create or replace function public.propose_boon(
  p_character uuid, p_other_persona uuid, p_my_role text, p_level text, p_terms text, p_trigger text, p_limits text,
  p_transferable boolean, p_secret boolean, p_witness_persona uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid;
  v_other uuid;
  v_witness uuid;
  v_chronicle uuid;
  v_id uuid;
  v_event bigint;
begin
  if p_my_role not in ('creditor', 'debtor') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select id into v_me from public.persona where character_id = p_character and is_primary;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  -- Man kan bara göra upp med den man vet vem det är.
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_other_persona and name_known) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_other from public.persona where id = p_other_persona and retired_at is null;
  if v_other is null or v_other = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_witness_persona is not null then
    select p.character_id into v_witness from public.persona p
      join public.recognition r on r.persona_id = p.id and r.observer_character_id = p_character and r.name_known
     where p.id = p_witness_persona;
    if v_witness is null or not public.holds_office(v_witness, array['harpy']) or v_witness in (p_character, v_other) then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;
  insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                           debtor_persona_id, level, terms, trigger_text, limits, transferable, secret, proposed_by,
                           witness_character_id, witness_persona_id, witness_status, history)
  values (v_chronicle,
          case when p_my_role = 'creditor' then p_character else v_other end,
          case when p_my_role = 'creditor' then v_me else p_other_persona end,
          case when p_my_role = 'debtor' then p_character else v_other end,
          case when p_my_role = 'debtor' then v_me else p_other_persona end,
          p_level, p_terms, coalesce(p_trigger, ''), coalesce(p_limits, ''), p_transferable, p_secret, p_my_role,
          v_witness, p_witness_persona, case when v_witness is null then null else 'pending' end,
          jsonb_build_array(jsonb_build_object('at', now(), 'by', p_my_role, 'action', 'propose')))
  returning id into v_id;
  v_event := public.new_event(v_chronicle, 'boon.proposed', 'boon', v_id, jsonb_build_object('level', p_level),
                              jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_other, null, 'boon.proposed',
                      jsonb_build_object('from', v_me, 'level', p_level, 'terms', p_terms,
                                         'you_owe', p_my_role = 'creditor'),
                      array[v_me], 'inbox');
  return v_id;
end;
$$;

-- Ett steg i skuldens livscykel. Övergången räknas av regelmotorn (boonTransition) och prövas igen här.
create or replace function public.boon_act(
  p_character uuid, p_boon uuid, p_action text, p_from text, p_to text, p_text text, p_negative_marker boolean,
  p_transfer_persona uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.boon;
  v_role text;
  v_other uuid;
  v_my_persona uuid;
  v_new_char uuid;
  v_event bigint;
begin
  select * into b from public.boon where id = p_boon for update;
  if b.id is null or p_character not in (b.creditor_character_id, b.debtor_character_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if b.status <> p_from then
    raise exception 'STALE' using errcode = 'P0001';
  end if;
  v_role := case when p_character = b.creditor_character_id then 'creditor' else 'debtor' end;
  v_other := case when v_role = 'creditor' then b.debtor_character_id else b.creditor_character_id end;
  v_my_persona := case when v_role = 'creditor' then b.creditor_persona_id else b.debtor_persona_id end;

  if p_action = 'transfer' then
    select p.character_id into v_new_char from public.persona p
      join public.recognition r on r.persona_id = p.id and r.observer_character_id = p_character and r.name_known
     where p.id = p_transfer_persona;
    if v_new_char is null or v_new_char in (b.creditor_character_id, b.debtor_character_id) then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    update public.boon set creditor_character_id = v_new_char, creditor_persona_id = p_transfer_persona
     where id = p_boon;
  end if;

  update public.boon
     set status = p_to,
         request = case when p_action = 'invoke' then p_text else request end,
         response = case when p_action in ('fulfil', 'offer_equivalent', 'dispute', 'refuse') then p_text else response end,
         deadline = case when p_action = 'invoke' then now() + interval '2 days'
                         when p_to in ('invoked') then deadline else null end,
         updated_at = now(),
         history = history || jsonb_build_array(jsonb_build_object('at', now(), 'by', v_role, 'action', p_action,
                                                                   'text', coalesce(p_text, '')))
   where id = p_boon;

  v_event := public.new_event(b.chronicle_id, 'boon.' || p_action, 'boon', p_boon,
                              jsonb_build_object('status', p_to), jsonb_build_object('personaId', v_my_persona));
  perform public.emit(v_event, v_other, null, 'boon.changed',
                      jsonb_build_object('from', v_my_persona, 'action', p_action, 'text', coalesce(p_text, ''),
                                         'terms', b.terms),
                      array[v_my_persona], 'inbox');
  if p_action = 'transfer' then
    perform public.emit(v_event, v_new_char, null, 'boon.transferred',
                        jsonb_build_object('from', v_my_persona, 'terms', b.terms), array[v_my_persona], 'inbox');
  end if;
  -- En vägran i en krets som erkänner skulden ger en social kostnad.
  if p_negative_marker then
    perform public.give_status_marker(null, 'Hovet', b.debtor_persona_id, false, 'Löftesbrytare',
                                      'Vägrade infria en bevittnad tjänsteskuld.', 'boon:' || p_boon, 'camarilla');
  end if;
  return jsonb_build_object('status', p_to);
end;
$$;

create or replace function public.witness_boon(p_harpy uuid, p_boon uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.boon;
  v_event bigint;
  v_persona uuid;
begin
  update public.boon set witness_status = case when p_accept then 'confirmed' else 'declined' end, updated_at = now()
   where id = p_boon and witness_character_id = p_harpy and witness_status = 'pending'
  returning * into b;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_persona := b.witness_persona_id;
  v_event := public.new_event(b.chronicle_id, 'boon.witnessed', 'boon', p_boon, jsonb_build_object('accept', p_accept),
                              jsonb_build_object('personaId', v_persona));
  perform public.emit(v_event, b.creditor_character_id, null, 'boon.witnessed', jsonb_build_object('harpy', v_persona,
                      'accept', p_accept, 'terms', b.terms), array[v_persona], 'inbox');
  perform public.emit(v_event, b.debtor_character_id, null, 'boon.witnessed', jsonb_build_object('harpy', v_persona,
                      'accept', p_accept, 'terms', b.terms), array[v_persona], 'inbox');
end;
$$;

-- Obesvarade åberopanden blir utestående ärenden hos spelledningen och hovet.
create or replace function public.expire_boon_invocations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  n integer := 0;
  v_event bigint;
begin
  for b in select * from public.boon where status = 'invoked' and deadline <= now() for update skip locked loop
    update public.boon set status = 'disputed', deadline = null, updated_at = now(),
           history = history || jsonb_build_array(jsonb_build_object('at', now(), 'by', 'system', 'action', 'timeout'))
     where id = b.id;
    v_event := public.new_event(b.chronicle_id, 'boon.timeout', 'boon', b.id, '{}', jsonb_build_object('system', 'boon'));
    perform public.emit(v_event, b.creditor_character_id, null, 'boon.timeout',
                        jsonb_build_object('other', b.debtor_persona_id, 'terms', b.terms), array[b.debtor_persona_id],
                        'notice');
    perform public.emit(v_event, b.debtor_character_id, null, 'boon.timeout_you',
                        jsonb_build_object('other', b.creditor_persona_id, 'terms', b.terms),
                        array[b.creditor_persona_id], 'notice');
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.my_boons(p_character uuid)
returns table (id uuid, my_role text, other_persona_id uuid, other_label text, level text, terms text, trigger_text text,
               limits text, transferable boolean, secret boolean, proposed_by text, witness_label text,
               witness_status text, status text, request text, response text, deadline timestamptz,
               updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id,
         case when b.creditor_character_id = p_character then 'creditor' else 'debtor' end,
         case when b.creditor_character_id = p_character then b.debtor_persona_id else b.creditor_persona_id end,
         public.persona_label(p_character,
           case when b.creditor_character_id = p_character then b.debtor_persona_id else b.creditor_persona_id end),
         b.level, b.terms, b.trigger_text, b.limits, b.transferable, b.secret, b.proposed_by,
         case when b.witness_persona_id is null then null else public.persona_label(p_character, b.witness_persona_id) end,
         b.witness_status, b.status, b.request, b.response, b.deadline, b.updated_at
    from public.boon b
   where public.owns_character(p_character) and p_character in (b.creditor_character_id, b.debtor_character_id)
   order by b.updated_at desc;
$$;

-- Harpyans register: skulder hon bevittnar eller har bevittnat, och markörer som väntar på prövning.
create or replace function public.harpy_ledger(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) or not public.holds_office(p_character, array['harpy']) then null
  else jsonb_build_object(
    'boons', coalesce((select jsonb_agg(jsonb_build_object(
        'id', b.id, 'creditor', public.persona_label(p_character, b.creditor_persona_id),
        'debtor', public.persona_label(p_character, b.debtor_persona_id), 'level', b.level, 'terms', b.terms,
        'status', b.status, 'witness_status', b.witness_status, 'request', b.request, 'response', b.response)
        order by b.updated_at desc)
      from public.boon b where b.witness_character_id = p_character and b.witness_status <> 'declined'), '[]'),
    'markers', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'subject', public.persona_label(p_character, m.subject_persona_id), 'issuer', m.issuer_label,
        'label', m.label, 'positive', m.positive, 'event', m.event_text, 'status', m.status,
        'mine', m.issuer_character_id = p_character, 'at', m.created_at)
        order by m.created_at desc)
      from public.status_marker m
      join public.character c on c.id = p_character and c.chronicle_id = m.chronicle_id
      where m.circle = 'camarilla' and m.status in ('active', 'contested')), '[]'))
  end;
$$;

-- Den egna ställningen: Status, prestige och markörer.
create or replace function public.my_standing(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else jsonb_build_object(
    'status', coalesce((select (s.backgrounds ->> 'status')::int from public.character_sheet s
                         where s.character_id = p_character), 0),
    'prestige', coalesce((select value from public.clan_prestige where character_id = p_character), 0),
    'offices', coalesce((select jsonb_agg(o.name) from public.mandate m join public.office o on o.id = m.office_id
                          where m.holder_character_id = p_character and m.revoked_at is null), '[]'),
    'markers', coalesce((select jsonb_agg(jsonb_build_object(
        'label', m.label, 'positive', m.positive, 'event', m.event_text, 'issuer', m.issuer_label,
        'circle', m.circle, 'status', m.status, 'at', m.created_at) order by m.created_at desc)
      from public.status_marker m where m.subject_character_id = p_character and m.status in ('active', 'contested')), '[]'))
  end;
$$;

-- Det som är känt om en annan personas ställning: offentliga markörer i Camarillan och ämbeten.
create or replace function public.persona_standing(p_character uuid, p_persona uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character)
               or not exists (select 1 from public.recognition r where r.observer_character_id = p_character
                               and r.persona_id = p_persona and r.level >= 1) then null
  else jsonb_build_object(
    'markers', coalesce((select jsonb_agg(jsonb_build_object('label', m.label, 'positive', m.positive,
                                                            'event', m.event_text, 'issuer', m.issuer_label)
                                          order by m.created_at desc)
      from public.status_marker m where m.subject_persona_id = p_persona and m.circle = 'camarilla'
                                    and m.status = 'active'), '[]'),
    'offices', coalesce((select jsonb_agg(o.name) from public.mandate m join public.office o on o.id = m.office_id
                          where m.holder_persona_id = p_persona and m.revoked_at is null), '[]'))
  end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.appoint_office(uuid, uuid)',
    'public.vacate_office(uuid)',
    'public.apply_markers(uuid, text)',
    'public.give_status_marker(uuid, text, uuid, boolean, text, text, text, text)',
    'public.contest_status_marker(uuid, uuid, text)',
    'public.decide_marker_contest(uuid, boolean)',
    'public.set_clan_prestige(uuid, uuid, integer)',
    'public.call_council(uuid, uuid, timestamptz, text)',
    'public.propose_boon(uuid, uuid, text, text, text, text, text, boolean, boolean, uuid)',
    'public.boon_act(uuid, uuid, text, text, text, text, boolean, uuid)',
    'public.witness_boon(uuid, uuid, boolean)',
    'public.expire_boon_invocations()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.clan_members(uuid)',
    'public.my_boons(uuid)',
    'public.harpy_ledger(uuid)',
    'public.my_standing(uuid)',
    'public.persona_standing(uuid, uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
