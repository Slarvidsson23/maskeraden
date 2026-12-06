-- Begäranden mellan spelare (steg 5). Två nya mallar bredvid förvaringen av ett bevis:
--   Gå i god för mig: den som går i god sätter sin ställning på spel vid hovet. Får den hon gick i god för en
--     anmärkning medan borgen gäller, får borgensmannen också en.
--   Vittna för mig: mottagaren lägger fram något hon vet, som hennes vittnesmål. Det blir mindre säkert på vägen.
-- Varje begäran kan besvaras med ett eget villkor, som den första godtar eller avböjer. Den som inte svarar har
-- inte svarat: ingen borgen, inget vittnesmål.
--
-- Svek: den som förvarar ett bevis kan ge det till någon annan. Den som lämnade det får veta att det inte längre
-- finns där, med sina egna ord från avtalet.

create table public.player_request (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  kind text not null check (kind in ('vouch', 'witness')),
  from_character_id uuid not null references public.character (id) on delete cascade,
  from_persona_id uuid not null references public.persona (id),
  to_character_id uuid not null references public.character (id) on delete cascade,
  to_persona_id uuid not null references public.persona (id),
  -- Det den som ber skriver, med egna ord. Sparas som det skrevs.
  text text not null check (length(text) between 3 and 300),
  counter_text text check (length(counter_text) <= 300),
  status text not null default 'pending'
    check (status in ('pending', 'countered', 'accepted', 'declined', 'withdrawn')),
  respond_by timestamptz not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  -- Borgen gäller fyra veckor från att den gavs.
  vouch_until timestamptz,
  vouch_called boolean not null default false,
  -- Vittnesmålet: den kunskapspost vittnet har valt att lägga fram.
  witness_key text,
  expiry_noticed boolean not null default false,
  check (from_character_id <> to_character_id)
);
create index player_request_to on public.player_request (to_character_id);
create index player_request_from on public.player_request (from_character_id);
alter table public.player_request enable row level security;
revoke all on public.player_request from anon, authenticated;

alter table public.evidence_offer drop constraint if exists evidence_offer_status_check;
alter table public.evidence_offer add constraint evidence_offer_status_check
  check (status in ('pending', 'countered', 'accepted', 'declined', 'withdrawn', 'fallback', 'betrayed'));

create or replace function public.request_state(r public.player_request)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when r.status in ('pending', 'countered') and r.respond_by <= now() then 'expired' else r.status end;
$$;

create or replace function public.request_send(p_character uuid, p_kind text, p_persona uuid, p_text text,
                                               p_hours integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_me uuid;
  v_chronicle uuid;
  v_id uuid;
  v_event bigint;
begin
  if p_kind not in ('vouch', 'witness') or p_hours < 6 or p_hours > 48
     or length(trim(coalesce(p_text, ''))) not between 3 and 300 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  -- Man ber bara den man vet namnet på.
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_persona and name_known) then
    raise exception 'NOT_KNOWN' using errcode = 'P0001';
  end if;
  select pe.character_id into v_to from public.persona pe join public.character c on c.id = pe.character_id
   where pe.id = p_persona and pe.retired_at is null and not c.is_npc;
  if v_to is null or v_to = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.player_request where from_character_id = p_character and to_character_id = v_to
               and kind = p_kind and status in ('pending', 'countered') and respond_by > now()) then
    raise exception 'ALREADY_ASKED' using errcode = 'P0001';
  end if;
  select chronicle_id into v_chronicle from public.character where id = p_character;
  v_me := public.active_persona(p_character);
  insert into public.player_request (chronicle_id, kind, from_character_id, from_persona_id, to_character_id,
                                     to_persona_id, text, respond_by)
  values (v_chronicle, p_kind, p_character, v_me, v_to, p_persona, trim(p_text), now() + make_interval(hours => p_hours))
  returning id into v_id;
  v_event := public.new_event(v_chronicle, 'request.sent', 'player_request', v_id, '{}',
                              jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_to, null, 'request.received', jsonb_build_object('from', v_me, 'kind', p_kind),
                      array[v_me], 'inbox');
  return v_id;
end;
$$;

-- Svar: mottagaren godtar, avböjer eller skriver ett eget villkor; den som bad godtar eller avböjer villkoret,
-- eller drar tillbaka. Vid ett vittnesmål anger mottagaren vad hon vittnar om (en av sina kunskapsposter).
create or replace function public.request_answer(p_character uuid, p_request uuid, p_answer text, p_text text,
                                                 p_knowledge text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.player_request;
  v_to_me boolean;
  v_new text;
  k public.knowledge_item;
  v_event bigint;
  v_my_persona uuid;
  v_other uuid;
begin
  select * into r from public.player_request where id = p_request for update;
  if r.id is null or p_character not in (r.from_character_id, r.to_character_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if public.request_state(r) not in ('pending', 'countered') then
    raise exception 'CLOSED' using errcode = 'P0001';
  end if;
  v_to_me := r.to_character_id = p_character;
  if v_to_me and r.status = 'pending' and p_answer in ('accept', 'decline', 'counter') then
    v_new := case p_answer when 'accept' then 'accepted' when 'decline' then 'declined' else 'countered' end;
  elsif not v_to_me and r.status = 'countered' and p_answer in ('accept', 'decline') then
    v_new := case p_answer when 'accept' then 'accepted' else 'declined' end;
  elsif not v_to_me and p_answer = 'withdraw' then
    v_new := 'withdrawn';
  else
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if v_new = 'countered' and length(trim(coalesce(p_text, ''))) not between 3 and 300 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;

  if r.kind = 'witness' and v_to_me and v_new in ('accepted', 'countered') then
    -- Vittnet väljer vad hon lägger fram, en av sina egna kunskapsposter.
    select key into r.witness_key from public.knowledge_item
     where character_id = r.to_character_id and (key = p_knowledge or id::text = p_knowledge);
    if r.witness_key is null then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;
  if v_new = 'accepted' and r.kind = 'witness' then
    select * into k from public.knowledge_item where character_id = r.to_character_id and key = r.witness_key;
    if k.id is null then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
    values (r.from_character_id, k.key, k.title, k.body,
            case k.certainty when 'säker' then 'trolig' else 'hörsägen' end,
            'Vittnesmål från ' || public.persona_label(r.from_character_id, r.to_persona_id))
    on conflict (character_id, key) do nothing;
  end if;
  if v_new = 'accepted' and r.kind = 'vouch' then
    insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_character_id,
                                      issuer_label, positive, label, event_text, event_key, expires_at)
    values (r.chronicle_id, r.from_character_id, r.from_persona_id, r.to_character_id,
            (select display_name from public.persona where id = r.to_persona_id), true, 'Borgen',
            'Någon har gått i god för hen vid hovet.', 'vouch:' || r.id, now() + interval '28 days')
    on conflict do nothing;
  end if;

  update public.player_request
     set status = v_new,
         counter_text = case when v_new = 'countered' then trim(p_text) else counter_text end,
         respond_by = case when v_new = 'countered' then now() + (respond_by - created_at) else respond_by end,
         decided_at = case when v_new in ('accepted', 'declined', 'withdrawn') then now() else decided_at end,
         vouch_until = case when v_new = 'accepted' and kind = 'vouch' then now() + interval '28 days' end,
         witness_key = r.witness_key
   where id = r.id;
  v_my_persona := case when v_to_me then r.to_persona_id else r.from_persona_id end;
  v_other := case when v_to_me then r.from_character_id else r.to_character_id end;
  v_event := public.new_event(r.chronicle_id, 'request.answered', 'player_request', r.id, '{}',
                              jsonb_build_object('personaId', v_my_persona));
  perform public.emit(v_event, v_other, null, 'request.answered',
                      jsonb_build_object('from', v_my_persona, 'answer', v_new, 'kind', r.kind), array[v_my_persona],
                      'inbox');
  return v_new;
end;
$$;

-- Borgen: får den man gick i god för en anmärkning medan borgen gäller, får borgensmannen en också. En gång.
create or replace function public.vouch_on_marker()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.player_request;
  v_event bigint;
begin
  if new.positive then
    return new;
  end if;
  for r in select * from public.player_request
            where kind = 'vouch' and status = 'accepted' and not vouch_called and vouch_until > now()
              and from_character_id = new.subject_character_id for update loop
    update public.player_request set vouch_called = true where id = r.id;
    insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_label, positive,
                                      label, event_text, event_key, expires_at)
    values (r.chronicle_id, r.to_character_id, r.to_persona_id, 'Harpyorna', false, 'Fel borgen',
            'Gick i god för någon som inte höll.', 'vouch-called:' || r.id, now() + interval '28 days')
    on conflict do nothing;
    v_event := public.new_event(r.chronicle_id, 'request.vouch_called', 'player_request', r.id, '{}',
                                jsonb_build_object('system', 'court'));
    perform public.emit(v_event, r.to_character_id, null, 'request.vouch_called',
                        jsonb_build_object('who', r.from_persona_id), array[r.from_persona_id], 'notice');
  end loop;
  return new;
end;
$$;
create trigger status_marker_vouch after insert on public.status_marker
  for each row execute function public.vouch_on_marker();

-- Svek: den som förvarar ett bevis ger det till någon annan. Den som lämnade det får veta att det inte finns
-- där längre, med sina egna villkor citerade. Inte till vem.
create or replace function public.evidence_betray(p_character uuid, p_offer uuid, p_persona uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.evidence_offer;
  v_to uuid;
  v_event bigint;
begin
  select * into o from public.evidence_offer
   where id = p_offer and to_character_id = p_character and status = 'accepted' for update;
  if o.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character
                  and persona_id = p_persona and name_known) then
    raise exception 'NOT_KNOWN' using errcode = 'P0001';
  end if;
  select character_id into v_to from public.persona where id = p_persona and retired_at is null;
  if v_to is null or v_to = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.evidence set holder_character_id = v_to
   where id = o.evidence_id and holder_character_id = p_character;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.evidence_offer set status = 'betrayed', decided_at = now() where id = o.id;
  v_event := public.new_event(o.chronicle_id, 'offer.betrayed', 'evidence_offer', o.id, '{}',
                              jsonb_build_object('system', 'offer'));
  perform public.emit(v_event, o.from_character_id, null, 'offer.betrayed',
                      jsonb_build_object('keeper', o.to_persona_id, 'terms', o.terms), array[o.to_persona_id], 'notice');
  perform public.emit(v_event, v_to, null, 'offer.given',
                      jsonb_build_object('from', public.active_persona(p_character)),
                      array[public.active_persona(p_character)], 'notice');
end;
$$;

create or replace function public.my_requests(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'kind', r.kind, 'sent', r.from_character_id = p_character,
           'other', public.persona_label(p_character,
                      case when r.from_character_id = p_character then r.to_persona_id else r.from_persona_id end),
           'text', r.text, 'counter', r.counter_text, 'status', public.request_state(r), 'respond_by', r.respond_by,
           'created_at', r.created_at, 'vouch_until', r.vouch_until, 'vouch_called', r.vouch_called)
           order by r.created_at desc), '[]'::jsonb)
    from public.player_request r
   where p_character in (r.from_character_id, r.to_character_id)
     and (r.status in ('pending', 'countered') or r.created_at > now() - interval '28 days')
     and public.owns_character(p_character);
$$;

-- Den som bad får veta, en gång, att begäran gick ut utan svar.
create or replace function public.requests_on_night_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.player_request;
  v_event bigint;
begin
  for r in select * from public.player_request
            where chronicle_id = new.chronicle_id and status in ('pending', 'countered') and respond_by <= now()
              and not expiry_noticed for update loop
    update public.player_request set expiry_noticed = true where id = r.id;
    v_event := public.new_event(r.chronicle_id, 'request.expired', 'player_request', r.id, '{}',
                                jsonb_build_object('system', 'offer'));
    perform public.emit(v_event, r.from_character_id, null, 'request.expired',
                        jsonb_build_object('to', r.to_persona_id, 'kind', r.kind), array[r.to_persona_id], 'notice');
  end loop;
  return new;
end;
$$;
create trigger night_requests after update of closed_at on public.night
  for each row when (old.closed_at is null and new.closed_at is not null)
  execute function public.requests_on_night_closed();

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.request_send(uuid, text, uuid, text, integer)',
    'public.request_answer(uuid, uuid, text, text, text)',
    'public.vouch_on_marker()',
    'public.evidence_betray(uuid, uuid, uuid)',
    'public.requests_on_night_closed()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.my_requests(uuid) from public, anon;
grant execute on function public.my_requests(uuid) to authenticated, service_role;

-- Kräver svar: också begäranden och salongsinbjudningar.
create or replace function public.my_attention(p_character uuid)
returns table (key text, kind text, title text, detail text, due_at timestamptz, view text, tab text, ref text)
language sql
stable
security definer
set search_path = ''
as $$
  select * from (
    -- Kallelser till förhör som inte har besvarats.
    select 'summons:' || c.id as key, 'summons' as kind, 'Kallelse till förhör' as title,
           coalesce(c.claim ->> 'text', '') || case when c.opened_by_label is not null then ' Från ' || c.opened_by_label || '.' else '' end
             as detail,
           c.deadline as due_at, 'court' as view, 'court' as tab, c.id::text as ref
      from public.court_case c
     where c.subject_character_id = p_character and c.kind = 'summons' and c.status = 'open'
    union all
    -- Ett förslag om en tjänst som den andra parten har lagt fram.
    select 'boon-proposed:' || b.id, 'boon_proposed', 'Ett förslag om en tjänst', b.terms, null::timestamptz, 'court', 'boons', b.id::text
      from public.boon b
     where b.status = 'proposed'
       and ((b.proposed_by = 'creditor' and b.debtor_character_id = p_character)
         or (b.proposed_by = 'debtor' and b.creditor_character_id = p_character))
    union all
    -- En tjänst som har åberopats av den man står i skuld till.
    select 'boon-invoked:' || b.id, 'boon_invoked', 'En tjänst har åberopats', coalesce(b.request, b.terms), b.deadline,
           'court', 'boons', b.id::text
      from public.boon b
     where b.status = 'invoked' and b.debtor_character_id = p_character
    union all
    -- Ombedd att vittna om en tjänst.
    select 'boon-witness:' || b.id, 'boon_witness', 'Du har ombetts vittna om en tjänst', b.terms, null::timestamptz, 'court', 'boons',
           b.id::text
      from public.boon b
     where b.witness_character_id = p_character and b.witness_status = 'pending' and b.status in ('proposed', 'active')
    union all
    -- Ett svarsfönster i en scen.
    select 'window:' || w.id, 'window', 'Något i en scen väntar på ditt svar', '', w.deadline, 'scenes', null::text, w.id::text
      from public.response_window w
     where w.character_id = p_character and w.status = 'open' and w.deadline > now()
    union all
    -- Ett erbjudande om att förvara ett bevis, eller ett motkrav på ett eget erbjudande.
    select 'offer:' || o.id, 'offer',
           case when o.status = 'countered' then 'Ett motkrav från ' || public.persona_label(p_character, o.to_persona_id)
                else public.persona_label(p_character, o.from_persona_id) || ' ber dig förvara något' end,
           case when o.status = 'countered' then o.counter_text else o.terms end,
           o.respond_by, 'contacts', null::text, o.id::text
      from public.evidence_offer o
     where o.respond_by > now()
       and ((o.status = 'pending' and o.to_character_id = p_character)
         or (o.status = 'countered' and o.from_character_id = p_character))
    union all
    -- En begäran: att gå i god eller vittna, eller ett eget villkor tillbaka.
    select 'request:' || r.id, 'request',
           case when r.status = 'countered' then 'Ett villkor från ' || public.persona_label(p_character, r.to_persona_id)
                when r.kind = 'vouch' then public.persona_label(p_character, r.from_persona_id) || ' ber dig gå i god'
                else public.persona_label(p_character, r.from_persona_id) || ' ber dig vittna' end,
           case when r.status = 'countered' then r.counter_text else r.text end,
           r.respond_by, 'contacts', null::text, r.id::text
      from public.player_request r
     where r.respond_by > now()
       and ((r.status = 'pending' and r.to_character_id = p_character)
         or (r.status = 'countered' and r.from_character_id = p_character))
    union all
    -- En inbjudan till salong som rollen inte har svarat på.
    select 'salon:' || s.id, 'salon', 'Salong: ' || s.title,
           'Från ' || public.persona_label(p_character, s.host_persona_id) || '.',
           (s.night_date + time '20:00') at time zone 'Europe/Stockholm', 'court', null::text, s.id::text
      from public.salon_invitation i join public.salon s on s.id = i.salon_id
     where i.guest_character_id = p_character and i.answer = 'pending' and s.status = 'planned'
    union all
    -- En inbjudan som rollen inte har svarat på.
    select 'event:' || e.id, 'event', 'Inbjudan: ' || e.title, e.description, e.starts_at, 'inbox', 'calendar', e.id::text
      from public.event_invite i
      join public.event e on e.id = i.event_id
     where i.character_id = p_character and e.cancelled_at is null and e.starts_at > now()
       and not exists (select 1 from public.event_rsvp r where r.event_id = e.id and r.character_id = p_character)
  ) x
  where public.owns_character(p_character)
  order by x.due_at nulls last, x.key;
$$;
