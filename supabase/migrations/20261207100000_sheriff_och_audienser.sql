-- Sheriffen (E1.8): spår som upptäcks, tips, utredningar, hundar, efterlysningar och kallelser.
-- Audienser hos fursten och anklagelser vid hovet. Upptäckter är inte anmälningar: den som ser ett spår
-- väljer själv vad hon gör med det. Hundar rapporterar till sheriffen.

alter table game_private.trace add column area_id uuid references public.area (id),
                               add column discovered_by uuid[] not null default '{}',
                               add column checked_by jsonb not null default '{}';
update game_private.trace set area_id = (payload ->> 'area_id')::uuid
 where area_id is null and payload ? 'area_id' and payload ->> 'area_id' ~ '^[0-9a-f-]{36}$';
create index trace_area_idx on game_private.trace (area_id, created_at desc);

-- Spår som skapas med en scen får scenens område.
create or replace function public.trace_area()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.area_id is null and new.scene_id is not null then
    select pl.area_id into new.area_id from public.scene s join public.place pl on pl.id = s.place_id where s.id = new.scene_id;
  end if;
  if new.area_id is null and new.payload ? 'area_id' and new.payload ->> 'area_id' ~ '^[0-9a-f-]{36}$' then
    new.area_id := (new.payload ->> 'area_id')::uuid;
  end if;
  return new;
end;
$$;
create trigger trace_set_area before insert on game_private.trace for each row execute function public.trace_area();
revoke execute on function public.trace_area() from public, anon, authenticated;

-- =====================================================================
-- Hundar, tips, bevis och efterlysningar
-- =====================================================================

create table public.hound (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  sheriff_character_id uuid not null references public.character (id) on delete cascade,
  district_id uuid not null references public.district (id),
  created_at timestamptz not null default now(),
  unique (sheriff_character_id, district_id)
);

create table public.tip (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  from_character_id uuid references public.character (id),
  from_persona_id uuid references public.persona (id),
  anonymous boolean not null default false,
  body text not null check (length(body) between 5 and 2000),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

-- Bevis i en rollpersons bevisarkiv: vad hon vet om ett spår, och vem det pekar på om det gör det.
create table public.evidence (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  holder_character_id uuid not null references public.character (id) on delete cascade,
  trace_id uuid,
  area_id uuid references public.area (id),
  summary text not null,
  points_to_persona_id uuid references public.persona (id),
  source text not null,
  created_at timestamptz not null default now(),
  unique (holder_character_id, trace_id)
);

create table public.wanted (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  persona_id uuid not null references public.persona (id),
  level smallint not null check (level between 1 and 5),
  reason text not null check (length(reason) between 3 and 500),
  issued_by_label text not null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz
);
create unique index wanted_one_active on public.wanted (persona_id) where lifted_at is null;

alter table public.hound enable row level security;
alter table public.tip enable row level security;
alter table public.evidence enable row level security;
alter table public.wanted enable row level security;
-- Bevis läses av den som har dem. Efterlysningar är offentliga och läses via wanted_list().
create policy evidence_read_own on public.evidence for select to authenticated
  using (public.owns_character(holder_character_id));
revoke insert, update, delete on public.evidence from anon, authenticated;
revoke all on public.hound, public.tip, public.wanted from anon, authenticated;

alter table public.court_case drop constraint if exists court_case_kind_check;
alter table public.court_case add constraint court_case_kind_check
  check (kind in ('presentation', 'domain', 'audience', 'summons', 'accusation'));
alter table public.court_case add column deadline timestamptz,
                              add column opened_by_character_id uuid references public.character (id),
                              add column opened_by_label text;

create or replace function public.sheriff_of(p_chronicle uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.holder_character_id from public.mandate m join public.office o on o.id = m.office_id
   where o.chronicle_id = p_chronicle and o.kind = 'sheriff' and m.revoked_at is null;
$$;

-- =====================================================================
-- Upptäckt av spår (körs av spelservern med regelmotorn, vid nattens första aktivitet)
-- =====================================================================

-- Spår som vakten kan pröva i natt: i sina domäner, eller i stadsdelar med en av sheriffens hundar.
-- Varje spår prövas högst en gång per vakt och natt. Spår äldre än tre kapitel (21 dygn) är borta.
create or replace function public.pending_trace_checks(p_character uuid)
returns table (trace_id uuid, severity smallint, hound boolean, area_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.severity, h.id is not null, t.area_id
    from game_private.trace t
    join public.area a on a.id = t.area_id
    join public.character c on c.id = p_character and c.chronicle_id = t.chronicle_id
    left join public.hound h on h.district_id = a.district_id and h.sheriff_character_id = p_character
   where (a.holder_character_id = p_character or h.id is not null)
     and not (p_character = any (t.discovered_by))
     and t.created_at > now() - interval '21 days'
     and coalesce(t.checked_by ->> p_character::text, '') <> public.game_date()::text;
$$;

create or replace function public.record_trace_check(p_character uuid, p_trace uuid, p_found boolean, p_hound boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t game_private.trace;
  v_area text;
  v_event bigint;
  v_summary text;
begin
  update game_private.trace
     set checked_by = jsonb_set(checked_by, array[p_character::text], to_jsonb(public.game_date()::text)),
         discovered_by = case when p_found then discovered_by || p_character else discovered_by end
   where id = p_trace returning * into t;
  if not p_found then
    return;
  end if;
  select name into v_area from public.area where id = t.area_id;
  v_summary := initcap(replace(t.kind, '_', ' ')) || ' i ' || coalesce(v_area, 'staden') || ', ' ||
               to_char(t.created_at at time zone 'Europe/Stockholm', 'DD/MM HH24:MI');
  insert into public.evidence (chronicle_id, holder_character_id, trace_id, area_id, summary, source)
  values (t.chronicle_id, p_character, t.id, t.area_id, v_summary, case when p_hound then 'En av dina hundar' else 'Dina vakter' end)
  on conflict do nothing;
  v_event := public.new_event(t.chronicle_id, 'trace.discovered', 'character', p_character,
                              jsonb_build_object('kind', t.kind), jsonb_build_object('system', 'watch'));
  perform public.emit(v_event, p_character, null, 'trace.discovered',
                      jsonb_build_object('kind', t.kind, 'area', v_area, 'hound', p_hound), '{}', 'notice');
end;
$$;

-- =====================================================================
-- Sheriffens handlingar
-- =====================================================================

create or replace function public.place_hound(p_sheriff uuid, p_district uuid, p_remove boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status int;
  v_chronicle uuid;
begin
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_sheriff;
  if p_remove then
    delete from public.hound where sheriff_character_id = p_sheriff and district_id = p_district;
  else
    select coalesce((backgrounds ->> 'status')::int, 0) into v_status from public.character_sheet where character_id = p_sheriff;
    if (select count(*) from public.hound where sheriff_character_id = p_sheriff) >= greatest(1, v_status + 1) then
      raise exception 'HOUND_LIMIT' using errcode = 'P0001';
    end if;
    insert into public.hound (chronicle_id, sheriff_character_id, district_id) values (v_chronicle, p_sheriff, p_district)
    on conflict do nothing;
  end if;
  return (select count(*)::int from public.hound where sheriff_character_id = p_sheriff);
end;
$$;

-- Spår i ett område som ännu inte är kända av sheriffen, nyaste först, för en undersökning.
create or replace function public.scene_traces(p_sheriff uuid, p_area uuid)
returns table (trace_id uuid, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.created_at from game_private.trace t
   where t.area_id = p_area and not (p_sheriff = any (t.discovered_by)) and t.created_at > now() - interval '21 days'
     and public.holds_office(p_sheriff, array['sheriff'])
   order by t.created_at desc;
$$;

-- En undersökning: varje framgång ger ett spår. Vid minst tre framgångar pekar spåret på någon.
create or replace function public.record_investigation(p_sheriff uuid, p_area uuid, p_found integer, p_identify boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_out jsonb := '[]';
  v_persona uuid;
  v_area text;
  v_summary text;
begin
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_sheriff, 1);
  select name into v_area from public.area where id = p_area;
  for t in select * from game_private.trace where area_id = p_area and not (p_sheriff = any (discovered_by))
                                              and created_at > now() - interval '21 days'
            order by created_at desc limit greatest(0, p_found) loop
    update game_private.trace set discovered_by = discovered_by || p_sheriff where id = t.id;
    v_persona := null;
    if p_identify then
      v_persona := coalesce((t.payload ->> 'offenderPersonaId')::uuid,
                            (select id from public.persona where character_id = (t.payload ->> 'character_id')::uuid
                              and is_primary));
    end if;
    v_summary := initcap(replace(t.kind, '_', ' ')) || ' i ' || coalesce(v_area, 'staden') || ', ' ||
                 to_char(t.created_at at time zone 'Europe/Stockholm', 'DD/MM HH24:MI');
    insert into public.evidence (chronicle_id, holder_character_id, trace_id, area_id, summary, points_to_persona_id, source)
    values (t.chronicle_id, p_sheriff, t.id, p_area, v_summary, v_persona, 'Undersökning')
    on conflict (holder_character_id, trace_id) do update set points_to_persona_id = coalesce(excluded.points_to_persona_id,
                                                                                               public.evidence.points_to_persona_id);
    if v_persona is not null then
      perform public.raise_recognition(p_sheriff, v_persona, 1::smallint, false, false);
    end if;
    v_out := v_out || jsonb_build_array(jsonb_build_object('summary', v_summary,
               'points_to', case when v_persona is null then null else public.persona_label(p_sheriff, v_persona) end));
  end loop;
  return v_out;
end;
$$;

-- Korsreferera register: vilka som varit synliga på platsen de senaste tre nätterna, som sheriffen känner dem.
create or replace function public.place_register(p_sheriff uuid, p_place uuid)
returns table (label text, last_seen timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_sheriff, 1);
  return query
    select public.persona_label(p_sheriff, sp.persona_id), max(sp.joined_at)
      from public.scene_participant sp join public.scene s on s.id = sp.scene_id
     where s.place_id = p_place and sp.joined_at > now() - interval '3 days' and sp.hidden_level = 0
       and sp.character_id <> p_sheriff
     group by sp.persona_id
     order by 2 desc;
end;
$$;

create or replace function public.issue_wanted(p_sheriff uuid, p_persona uuid, p_level smallint, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_label text;
  v_id uuid;
  v_event bigint;
  r record;
begin
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if p_level not between 1 and 3 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_sheriff and persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_sheriff;
  select display_name || ', Sheriff' into v_label from public.persona where character_id = p_sheriff and is_primary;
  update public.wanted set lifted_at = now() where persona_id = p_persona and lifted_at is null;
  insert into public.wanted (chronicle_id, persona_id, level, reason, issued_by_label)
  values (v_chronicle, p_persona, p_level, p_reason, v_label) returning id into v_id;
  v_event := public.new_event(v_chronicle, 'court.wanted', 'wanted', v_id, jsonb_build_object('level', p_level),
                              jsonb_build_object('label', v_label));
  for r in select id from public.character where chronicle_id = v_chronicle and status = 'active' and not is_npc loop
    perform public.emit(v_event, r.id, null, 'court.wanted',
                        jsonb_build_object('persona', p_persona, 'level', p_level, 'reason', p_reason, 'by', v_label),
                        array[p_persona], 'feed');
  end loop;
  return v_id;
end;
$$;

create or replace function public.lift_wanted(p_sheriff uuid, p_wanted uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.holds_office(p_sheriff, array['sheriff', 'prince']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  update public.wanted set lifted_at = now() where id = p_wanted and lifted_at is null;
end;
$$;

create or replace function public.wanted_list(p_character uuid)
returns table (id uuid, label text, level smallint, reason text, issued_by text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select w.id, public.persona_label(p_character, w.persona_id), w.level, w.reason, w.issued_by_label, w.created_at
    from public.wanted w join public.character c on c.id = p_character and c.chronicle_id = w.chronicle_id
   where w.lifted_at is null and public.owns_character(p_character)
   order by w.created_at desc;
$$;

-- =====================================================================
-- Tips, kallelser, audienser och anklagelser
-- =====================================================================

create or replace function public.send_tip(p_character uuid, p_body text, p_anonymous boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_sheriff uuid;
  v_persona uuid;
  v_id uuid;
  v_event bigint;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_persona := public.active_persona(p_character);
  insert into public.tip (chronicle_id, from_character_id, from_persona_id, anonymous, body)
  values (v_chronicle, p_character, v_persona, p_anonymous, p_body) returning id into v_id;
  v_sheriff := public.sheriff_of(v_chronicle);
  if v_sheriff is not null and v_sheriff <> p_character then
    v_event := public.new_event(v_chronicle, 'sheriff.tip', 'tip', v_id, '{}', jsonb_build_object('system', 'tip'));
    perform public.emit(v_event, v_sheriff, null, 'sheriff.tip',
                        jsonb_build_object('from', case when p_anonymous then null else v_persona end, 'body', p_body),
                        case when p_anonymous then '{}'::uuid[] else array[v_persona] end, 'inbox');
  end if;
  return v_id;
end;
$$;

-- Kallelse från sheriffen eller fursten. Svarsfönster två nätter; uteblivande är ett brott i sig.
create or replace function public.summon(p_by uuid, p_persona uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target uuid;
  v_chronicle uuid;
  v_label text;
  v_id uuid;
  v_event bigint;
begin
  if not public.holds_office(p_by, array['sheriff', 'prince', 'seneschal']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_by and persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_target from public.persona where id = p_persona;
  select chronicle_id into v_chronicle from public.character where id = p_by;
  select p.display_name || ', ' || o.name into v_label from public.mandate m join public.office o on o.id = m.office_id
    join public.persona p on p.id = m.holder_persona_id
   where m.holder_character_id = p_by and m.revoked_at is null and o.kind in ('sheriff', 'prince', 'seneschal') limit 1;
  insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim, deadline,
                                 opened_by_character_id, opened_by_label)
  values (v_chronicle, 'summons', v_target, p_persona, jsonb_build_object('text', p_reason), now() + interval '2 days',
          p_by, v_label)
  returning id into v_id;
  v_event := public.new_event(v_chronicle, 'court.summons', 'court_case', v_id, '{}', jsonb_build_object('label', v_label));
  perform public.emit(v_event, v_target, null, 'court.summons',
                      jsonb_build_object('by', v_label, 'reason', p_reason, 'case_id', v_id), '{}', 'notice');
  return v_id;
end;
$$;

-- Den kallade svarar: inställer sig (med ett vittnesmål) eller bestrider kallelsen.
create or replace function public.answer_summons(p_character uuid, p_case uuid, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.court_case;
  v_event bigint;
begin
  update public.court_case set status = 'recognized', decision = p_text, decided_at = now(), decided_by_label = 'Svar'
   where id = p_case and kind = 'summons' and subject_character_id = p_character and status = 'open'
  returning * into c;
  if c.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_event := public.new_event(c.chronicle_id, 'court.summons_answered', 'court_case', p_case, '{}',
                              jsonb_build_object('personaId', c.subject_persona_id));
  perform public.emit(v_event, c.opened_by_character_id, null, 'court.summons_answered',
                      jsonb_build_object('who', c.subject_persona_id, 'text', p_text), array[c.subject_persona_id], 'inbox');
end;
$$;

-- Kallelser som inte besvarats i tid blir ett spår och ett besked till den som kallade.
create or replace function public.expire_summons()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  n integer := 0;
  v_event bigint;
begin
  for c in select * from public.court_case where kind = 'summons' and status = 'open' and deadline <= now()
            for update skip locked loop
    update public.court_case set status = 'denied', decision = 'Infann sig inte.', decided_at = now(),
                                 decided_by_label = 'Hovet'
     where id = c.id;
    insert into game_private.trace (chronicle_id, kind, severity, payload)
    values (c.chronicle_id, 'summons_ignored', 2, jsonb_build_object('character_id', c.subject_character_id,
                                                                     'offenderPersonaId', c.subject_persona_id));
    v_event := public.new_event(c.chronicle_id, 'court.summons_ignored', 'court_case', c.id, '{}',
                                jsonb_build_object('system', 'court'));
    if c.opened_by_character_id is not null then
      perform public.emit(v_event, c.opened_by_character_id, null, 'court.summons_ignored',
                          jsonb_build_object('who', c.subject_persona_id), array[c.subject_persona_id], 'notice');
    end if;
    perform public.emit(v_event, c.subject_character_id, null, 'court.summons_missed', '{}', '{}', 'notice');
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Begära audiens hos fursten eller seneschalen.
create or replace function public.request_audience(p_character uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim)
  values ((select chronicle_id from public.character where id = p_character), 'audience', p_character,
          public.active_persona(p_character), jsonb_build_object('text', p_text))
  returning id into v_id;
  return v_id;
end;
$$;

-- Sheriffen lägger fram bevis inför fursten. Anklagelsen kräver att beviset finns i hennes arkiv.
create or replace function public.accuse(p_sheriff uuid, p_evidence uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evidence;
  v_target uuid;
  v_label text;
  v_id uuid;
begin
  select * into e from public.evidence where id = p_evidence and holder_character_id = p_sheriff;
  if e.id is null or e.points_to_persona_id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not public.holds_office(p_sheriff, array['sheriff']) then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;
  select character_id into v_target from public.persona where id = e.points_to_persona_id;
  select display_name || ', Sheriff' into v_label from public.persona where character_id = p_sheriff and is_primary;
  insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim,
                                 opened_by_character_id, opened_by_label)
  values (e.chronicle_id, 'accusation', v_target, e.points_to_persona_id,
          jsonb_build_object('text', p_text, 'evidence', e.summary), p_sheriff, v_label)
  returning id into v_id;
  return v_id;
end;
$$;

-- Beslut i audienser och anklagelser: ett besked till den det gäller och till den som anklagade.
create or replace function public.decide_hearing(p_case uuid, p_decision text, p_note text, p_by_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.court_case;
  v_event bigint;
begin
  update public.court_case set status = p_decision, decision = p_note, decided_by_label = p_by_label, decided_at = now()
   where id = p_case and kind in ('audience', 'accusation') and status = 'open' and p_decision in ('recognized', 'conditions', 'denied')
  returning * into c;
  if c.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  v_event := public.new_event(c.chronicle_id, 'court.' || c.kind || '_decided', 'court_case', p_case,
                              jsonb_build_object('decision', p_decision), jsonb_build_object('label', p_by_label));
  perform public.emit(v_event, c.subject_character_id, null, 'court.' || c.kind || '_decided',
                      jsonb_build_object('decision', p_decision, 'note', p_note, 'by', p_by_label), '{}', 'notice');
  if c.opened_by_character_id is not null then
    perform public.emit(v_event, c.opened_by_character_id, null, 'court.accusation_outcome',
                        jsonb_build_object('who', c.subject_persona_id, 'decision', p_decision, 'note', p_note,
                                           'by', p_by_label), array[c.subject_persona_id], 'notice');
  end if;
end;
$$;

create or replace function public.decide_case(p_case uuid, p_decision text, p_note text, p_by_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  case (select kind from public.court_case where id = p_case)
    when 'presentation' then perform public.decide_presentation(p_case, p_decision, p_note, p_by_label);
    when 'domain' then perform public.decide_domain(p_case, p_decision, p_note, p_by_label);
    when 'audience', 'accusation' then perform public.decide_hearing(p_case, p_decision, p_note, p_by_label);
    else raise exception 'NOT_FOUND' using errcode = 'P0002';
  end case;
end;
$$;

-- Hovets inkorg: kallelser hanteras av sheriffen, allt annat av furste och seneschal.
drop function public.court_inbox(uuid);
create function public.court_inbox(p_character uuid)
returns table (case_id uuid, kind text, persona_id uuid, name text, short_desc text, claim jsonb, created_at timestamptz,
               opened_by text)
language sql
stable
security definer
set search_path = ''
as $$
  select cc.id, cc.kind, p.id, p.display_name, p.short_desc, cc.claim, cc.created_at, cc.opened_by_label
  from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
  where cc.status = 'open' and cc.kind <> 'summons'
    and public.owns_character(p_character)
    and public.holds_office(p_character, array['prince', 'seneschal'])
  order by cc.created_at;
$$;

-- Sheriffens skrivbord: tips, bevis, hundar och kallelser.
create or replace function public.sheriff_desk(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) or not public.holds_office(p_character, array['sheriff']) then null
  else jsonb_build_object(
    'tips', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'body', t.body, 'at', t.created_at,
        'from', case when t.anonymous then null else public.persona_label(p_character, t.from_persona_id) end)
        order by t.created_at desc)
      from public.tip t join public.character c on c.id = p_character and c.chronicle_id = t.chronicle_id
      where t.created_at > now() - interval '21 days'), '[]'),
    'hounds', coalesce((select jsonb_agg(jsonb_build_object('district_id', h.district_id, 'district', d.name))
      from public.hound h join public.district d on d.id = h.district_id where h.sheriff_character_id = p_character), '[]'),
    'summons', coalesce((select jsonb_agg(jsonb_build_object('id', cc.id, 'who', public.persona_label(p_character, cc.subject_persona_id),
        'reason', cc.claim ->> 'text', 'status', cc.status, 'answer', cc.decision, 'deadline', cc.deadline)
        order by cc.created_at desc)
      from public.court_case cc where cc.kind = 'summons' and cc.opened_by_character_id = p_character
        and cc.created_at > now() - interval '21 days'), '[]'))
  end;
$$;

create or replace function public.my_evidence(p_character uuid)
returns table (id uuid, summary text, points_to text, source text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.summary,
         case when e.points_to_persona_id is null then null else public.persona_label(p_character, e.points_to_persona_id) end,
         e.source, e.created_at
    from public.evidence e
   where e.holder_character_id = p_character and public.owns_character(p_character)
   order by e.created_at desc;
$$;

-- Den egna personans öppna kallelser.
create or replace function public.my_summons(p_character uuid)
returns table (case_id uuid, by_label text, reason text, deadline timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select cc.id, cc.opened_by_label, cc.claim ->> 'text', cc.deadline from public.court_case cc
   where cc.kind = 'summons' and cc.status = 'open' and cc.subject_character_id = p_character
     and public.owns_character(p_character);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.sheriff_of(uuid)',
    'public.pending_trace_checks(uuid)',
    'public.record_trace_check(uuid, uuid, boolean, boolean)',
    'public.place_hound(uuid, uuid, boolean)',
    'public.scene_traces(uuid, uuid)',
    'public.record_investigation(uuid, uuid, integer, boolean)',
    'public.place_register(uuid, uuid)',
    'public.issue_wanted(uuid, uuid, smallint, text)',
    'public.lift_wanted(uuid, uuid)',
    'public.send_tip(uuid, text, boolean)',
    'public.summon(uuid, uuid, text)',
    'public.answer_summons(uuid, uuid, text)',
    'public.expire_summons()',
    'public.request_audience(uuid, text)',
    'public.accuse(uuid, uuid, text)',
    'public.decide_hearing(uuid, text, text, text)',
    'public.decide_case(uuid, text, text, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.wanted_list(uuid)', 'public.court_inbox(uuid)', 'public.sheriff_desk(uuid)',
                           'public.my_evidence(uuid)', 'public.my_summons(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
