-- Ett erbjudande mellan spelare: be någon förvara ett bevis, med villkor och en svarstid. Mottagaren tar emot,
-- avböjer eller ställer ett motkrav. Utan svar, eller efter ett nej, kan avsändaren lämna det hos Nadja, och då är
-- hon skyldig Nadja en tjänst. Båda ser vem som har beviset nu och vad var och en har lovat; ingen annan ser något.

create table public.evidence_offer (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  evidence_id uuid not null references public.evidence (id) on delete cascade,
  from_character_id uuid not null references public.character (id) on delete cascade,
  from_persona_id uuid not null references public.persona (id),
  to_character_id uuid not null references public.character (id) on delete cascade,
  to_persona_id uuid not null references public.persona (id),
  -- Det avsändaren förbinder sig till, med egna ord. Sparas som det skrevs, så att det kan citeras senare.
  terms text not null check (length(terms) between 3 and 300),
  counter_text text check (length(counter_text) <= 300),
  status text not null default 'pending'
    check (status in ('pending', 'countered', 'accepted', 'declined', 'withdrawn', 'fallback')),
  respond_by timestamptz not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (from_character_id <> to_character_id)
);
create index evidence_offer_to on public.evidence_offer (to_character_id);
create index evidence_offer_from on public.evidence_offer (from_character_id);
-- Bara ett öppet erbjudande per bevis.
create unique index evidence_offer_open on public.evidence_offer (evidence_id) where status in ('pending', 'countered');
alter table public.evidence_offer enable row level security;
revoke all on public.evidence_offer from anon, authenticated;

-- Läget som det ser ut för en av parterna. Ett obesvarat erbjudande efter svarstiden räknas som utgånget.
create or replace function public.offer_state(o public.evidence_offer)
returns text
language sql
stable
set search_path = ''
as $$
  select case when o.status in ('pending', 'countered') and o.respond_by <= now() then 'expired' else o.status end;
$$;

create or replace function public.offer_evidence(p_character uuid, p_evidence uuid, p_persona uuid, p_terms text,
                                                 p_hours integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evidence;
  v_to uuid;
  v_me uuid;
  v_id uuid;
  v_event bigint;
begin
  if p_hours < 6 or p_hours > 48 or length(trim(coalesce(p_terms, ''))) < 3 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into e from public.evidence where id = p_evidence and holder_character_id = p_character for update;
  if e.id is null then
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
  select id into v_me from public.persona where character_id = p_character and is_primary;
  insert into public.evidence_offer (chronicle_id, evidence_id, from_character_id, from_persona_id, to_character_id,
                                     to_persona_id, terms, respond_by)
  values (e.chronicle_id, e.id, p_character, v_me, v_to, p_persona, trim(p_terms), now() + make_interval(hours => p_hours))
  returning id into v_id;
  v_event := public.new_event(e.chronicle_id, 'offer.sent', 'evidence_offer', v_id, '{}', jsonb_build_object('personaId', v_me));
  -- Notisen säger bara att någon ber om något. Villkoren läses i spelet.
  perform public.emit(v_event, v_to, null, 'offer.received', jsonb_build_object('from', v_me), array[v_me], 'inbox');
  return v_id;
end;
$$;

-- Svar från mottagaren (accept, decline, counter) eller från avsändaren på ett motkrav (accept, decline), eller att
-- avsändaren drar tillbaka (withdraw).
create or replace function public.answer_offer(p_character uuid, p_offer uuid, p_answer text, p_text text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.evidence_offer;
  v_to_me boolean;
  v_other uuid;
  v_other_persona uuid;
  v_my_persona uuid;
  v_new text;
  v_event bigint;
begin
  select * into o from public.evidence_offer where id = p_offer for update;
  if o.id is null or p_character not in (o.from_character_id, o.to_character_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if public.offer_state(o) = 'expired' then
    raise exception 'EXPIRED' using errcode = 'P0001';
  end if;
  v_to_me := o.to_character_id = p_character;
  if v_to_me and o.status = 'pending' and p_answer in ('accept', 'decline', 'counter') then
    v_new := case p_answer when 'accept' then 'accepted' when 'decline' then 'declined' else 'countered' end;
  elsif not v_to_me and o.status = 'countered' and p_answer in ('accept', 'decline') then
    v_new := case p_answer when 'accept' then 'accepted' else 'declined' end;
  elsif not v_to_me and o.status in ('pending', 'countered') and p_answer = 'withdraw' then
    v_new := 'withdrawn';
  else
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if v_new = 'countered' and length(trim(coalesce(p_text, ''))) < 3 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if v_new = 'accepted' then
    -- Beviset byter hand bara om avsändaren fortfarande har det.
    update public.evidence set holder_character_id = o.to_character_id
     where id = o.evidence_id and holder_character_id = o.from_character_id;
    if not found then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;
  update public.evidence_offer
     set status = v_new,
         counter_text = case when v_new = 'countered' then trim(p_text) else counter_text end,
         -- Ett motkrav ger avsändaren lika lång tid att svara som mottagaren fick.
         respond_by = case when v_new = 'countered' then now() + (respond_by - created_at) else respond_by end,
         decided_at = case when v_new in ('accepted', 'declined', 'withdrawn') then now() else decided_at end
   where id = o.id;
  v_my_persona := case when v_to_me then o.to_persona_id else o.from_persona_id end;
  v_other := case when v_to_me then o.from_character_id else o.to_character_id end;
  v_other_persona := case when v_to_me then o.from_persona_id else o.to_persona_id end;
  v_event := public.new_event(o.chronicle_id, 'offer.answered', 'evidence_offer', o.id, '{}',
                              jsonb_build_object('personaId', v_my_persona));
  perform public.emit(v_event, v_other, null, 'offer.answered',
                      jsonb_build_object('from', v_my_persona, 'answer', v_new), array[v_my_persona], 'inbox');
  return v_new;
end;
$$;

-- Utan svar eller efter ett nej: lämna beviset hos Nadja. Hon förvarar det, och avsändaren är skyldig henne en tjänst.
create or replace function public.offer_fallback(p_character uuid, p_offer uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.evidence_offer;
  v_nadja_persona uuid;
  v_nadja uuid;
  v_title text;
begin
  select * into o from public.evidence_offer where id = p_offer and from_character_id = p_character for update;
  if o.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if public.offer_state(o) not in ('declined', 'expired') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select n.persona_id, p.character_id into v_nadja_persona, v_nadja
    from public.npc n join public.persona p on p.id = n.persona_id
   where n.chronicle_id = o.chronicle_id and n.slug = 'nadja';
  if v_nadja is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.evidence set holder_character_id = v_nadja
   where id = o.evidence_id and holder_character_id = p_character
  returning summary into v_title;
  if v_title is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                           debtor_persona_id, level, terms, proposed_by, status, secret)
  values (o.chronicle_id, v_nadja, v_nadja_persona, p_character, o.from_persona_id, 'minor',
          'Nadja förvarar ”' || v_title || '” åt dig. Hon ger det inte till någon annan, och du är skyldig henne en tjänst.',
          'creditor', 'active', true);
  update public.evidence_offer set status = 'fallback', decided_at = now() where id = o.id;
end;
$$;

-- Erbjudandena som en av parterna ser dem. Aldrig rollperson-id, aldrig den andras andra erbjudanden.
create or replace function public.my_offers(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', o.id,
           'sent', o.from_character_id = p_character,
           'other', public.persona_label(p_character,
                      case when o.from_character_id = p_character then o.to_persona_id else o.from_persona_id end),
           'title', e.summary,
           'terms', o.terms,
           'counter', o.counter_text,
           'status', public.offer_state(o),
           'respond_by', o.respond_by,
           'created_at', o.created_at,
           'holder', case when e.holder_character_id = p_character then 'me'
                          when e.holder_character_id in (o.from_character_id, o.to_character_id) then 'other'
                          else 'elsewhere' end
         ) order by o.created_at desc), '[]'::jsonb)
    from public.evidence_offer o
    join public.evidence e on e.id = o.evidence_id
   where p_character in (o.from_character_id, o.to_character_id)
     and public.owns_character(p_character);
$$;

-- När natten byts får avsändaren veta att ett erbjudande gick ut utan svar, en gång.
alter table public.evidence_offer add column expiry_noticed boolean not null default false;
create or replace function public.offers_on_night_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
  v_event bigint;
begin
  for o in select * from public.evidence_offer
            where chronicle_id = new.chronicle_id and status in ('pending', 'countered') and respond_by <= now()
              and not expiry_noticed for update loop
    update public.evidence_offer set expiry_noticed = true where id = o.id;
    v_event := public.new_event(o.chronicle_id, 'offer.expired', 'evidence_offer', o.id, '{}',
                                jsonb_build_object('system', 'offer'));
    perform public.emit(v_event, o.from_character_id, null, 'offer.expired',
                        jsonb_build_object('to', o.to_persona_id), array[o.to_persona_id], 'notice');
  end loop;
  return new;
end;
$$;
create trigger night_offers_expired after update of closed_at on public.night
  for each row when (old.closed_at is null and new.closed_at is not null)
  execute function public.offers_on_night_closed();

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

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.offer_evidence(uuid, uuid, uuid, text, integer)',
    'public.answer_offer(uuid, uuid, text, text)',
    'public.offer_fallback(uuid, uuid)',
    'public.offers_on_night_closed()',
    'public.offer_state(public.evidence_offer)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.my_offers(uuid) from public, anon;
grant execute on function public.my_offers(uuid) to authenticated, service_role;
