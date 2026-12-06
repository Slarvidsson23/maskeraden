-- Salongskalendern (efter Elysium och Counsel of Primogen). Den som bestämmer kalendern har makt. En värd bjuder in
-- med egna ord till en kväll på en plats; den som uteblir sänder ett budskap. Kommer för få dör salongen, och det
-- märks på värdens anseende. Att hålla salong syns: Uppmärksamheten stiger.
--
-- Synlighet: kalendern visar titel, natt, plats och värd med det namn betraktaren känner värden under. Gästlistan
-- ser bara värden och de gäster som har tackat ja, och alltid med betraktarens egna namn på personerna. Allt läses
-- genom my_salons.

create table public.salon (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  host_character_id uuid not null references public.character (id) on delete cascade,
  host_persona_id uuid not null references public.persona (id),
  place_id uuid not null references public.place (id),
  kind text not null check (kind in ('kultur', 'divertissemang', 'schack')),
  title text not null check (length(title) between 3 and 80),
  night_date date not null,
  status text not null default 'planned' check (status in ('planned', 'held', 'dead')),
  created_at timestamptz not null default now()
);
create index salon_open on public.salon (chronicle_id, night_date) where status = 'planned';

create table public.salon_invitation (
  salon_id uuid not null references public.salon (id) on delete cascade,
  guest_character_id uuid not null references public.character (id) on delete cascade,
  -- Personan värden bjöd in. Gästen svarar som den hon var när hon blev inbjuden.
  guest_persona_id uuid not null references public.persona (id),
  text text not null check (length(text) between 10 and 600),
  answer text not null default 'pending' check (answer in ('pending', 'accepted', 'declined')),
  answered_at timestamptz,
  primary key (salon_id, guest_character_id)
);

alter table public.salon enable row level security;
alter table public.salon_invitation enable row level security;
revoke all on public.salon, public.salon_invitation from anon, authenticated;

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase', 'tend', 'expand', 'challenge', 'salon', 'hunt'));

-- En salong kostar 3 K. Det är vad det kostar att hålla ett rum varmt och glasen fulla.
create or replace function public.salon_host(p_character uuid, p_place text, p_date date, p_kind text, p_title text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ch public.character;
  v_place uuid;
  v_id uuid;
begin
  select * into v_ch from public.character where id = p_character;
  if v_ch.court_standing <> 'recognized' then
    raise exception 'NOT_RECOGNIZED' using errcode = 'P0001';
  end if;
  select id into v_place from public.place
   where chronicle_id = v_ch.chronicle_id and slug = p_place and kind in ('elysium', 'club', 'permanent');
  if v_place is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_date <= (now() at time zone 'Europe/Stockholm')::date or p_date > (now() at time zone 'Europe/Stockholm')::date + 14
     or p_kind not in ('kultur', 'divertissemang', 'schack') or length(trim(p_title)) not between 3 and 80 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.salon where host_character_id = p_character and status = 'planned') then
    raise exception 'ALREADY_HOSTING' using errcode = 'P0001';
  end if;
  -- Två salonger samma natt på samma plats går inte.
  if exists (select 1 from public.salon where place_id = v_place and night_date = p_date and status = 'planned') then
    raise exception 'TAKEN' using errcode = 'P0001';
  end if;
  if coalesce((select capital from public.purse where character_id = p_character), 0) < 300 then
    raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
  end if;
  perform public.purse_add(p_character, public.current_chapter(v_ch.chronicle_id), 'salon', -300, 0, null, 0,
                           trim(p_title));
  insert into public.salon (chronicle_id, host_character_id, host_persona_id, place_id, kind, title, night_date)
  values (v_ch.chronicle_id, p_character, public.active_persona(p_character), v_place, p_kind, trim(p_title), p_date)
  returning id into v_id;
  perform public.empire_bump(p_character, 1);
  return v_id;
end;
$$;

-- En handskriven inbjudan till någon värden känner igen.
create or replace function public.salon_invite(p_character uuid, p_salon uuid, p_persona uuid, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.salon;
  v_guest uuid;
  v_event bigint;
begin
  select * into s from public.salon where id = p_salon and host_character_id = p_character and status = 'planned';
  if s.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recognition r where r.observer_character_id = p_character
                   and r.persona_id = p_persona and r.level >= 1) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select pe.character_id into v_guest from public.persona pe join public.character c on c.id = pe.character_id
   where pe.id = p_persona and c.chronicle_id = s.chronicle_id and not c.is_npc;
  if v_guest is null or v_guest = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if length(trim(p_text)) not between 10 and 600 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if (select count(*) from public.salon_invitation where salon_id = s.id) >= 12 then
    raise exception 'TOO_MANY' using errcode = 'P0001';
  end if;
  insert into public.salon_invitation (salon_id, guest_character_id, guest_persona_id, text)
  values (s.id, v_guest, p_persona, trim(p_text))
  on conflict do nothing;
  if not found then
    raise exception 'ALREADY_INVITED' using errcode = 'P0001';
  end if;
  v_event := public.new_event(s.chronicle_id, 'salon.invited', 'salon', s.id, '{}',
                              jsonb_build_object('system', 'court'));
  perform public.emit(v_event, v_guest, null, 'salon.invited',
                      jsonb_build_object('title', s.title, 'date', s.night_date, 'host', s.host_persona_id),
                      array[s.host_persona_id], 'notice');
end;
$$;

create or replace function public.salon_answer(p_character uuid, p_salon uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_answer not in ('accepted', 'declined') then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  update public.salon_invitation i set answer = p_answer, answered_at = now()
    from public.salon s
   where i.salon_id = p_salon and i.guest_character_id = p_character and s.id = i.salon_id and s.status = 'planned';
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;

-- Natten är slut: salongerna den natten avgörs. Minst två gäster som tackade ja gör en salong; annars dog den.
-- Värden får veta vilka som uteblev, med de namn hon känner dem under.
create or replace function public.resolve_salons(p_chronicle uuid, p_date date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.salon;
  v_came integer;
  v_away jsonb;
  v_event bigint;
  g record;
  v_n integer := 0;
begin
  for s in select * from public.salon where chronicle_id = p_chronicle and status = 'planned' and night_date <= p_date
            for update loop
    select count(*) into v_came from public.salon_invitation where salon_id = s.id and answer = 'accepted';
    select coalesce(jsonb_agg(public.persona_label(s.host_character_id, guest_persona_id)), '[]'::jsonb)
      into v_away from public.salon_invitation where salon_id = s.id and answer <> 'accepted';
    update public.salon set status = case when v_came >= 2 then 'held' else 'dead' end where id = s.id;
    insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_label, positive,
                                      label, event_text, event_key, expires_at)
    values (p_chronicle, s.host_character_id, s.host_persona_id, 'Harpyorna', v_came >= 2,
            case when v_came >= 2 then 'Värd' else 'Tom salong' end,
            case when v_came >= 2 then 'Höll salong: ' || s.title || '.'
                 else 'Bjöd till salong, men ingen av betydelse kom: ' || s.title || '.' end,
            'salon:' || s.id, now() + interval '28 days')
    on conflict do nothing;
    v_event := public.new_event(p_chronicle, 'salon.resolved', 'salon', s.id, '{}',
                                jsonb_build_object('system', 'court'));
    perform public.emit(v_event, s.host_character_id, null, case when v_came >= 2 then 'salon.held' else 'salon.dead' end,
                        jsonb_build_object('title', s.title, 'came', v_came, 'away', v_away), '{}', 'notice');
    for g in select guest_character_id from public.salon_invitation where salon_id = s.id and answer = 'accepted' loop
      perform public.emit(v_event, g.guest_character_id, null, 'salon.attended',
                          jsonb_build_object('title', s.title, 'held', v_came >= 2, 'host', s.host_persona_id),
                          array[s.host_persona_id], 'notice');
    end loop;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

create or replace function public.salons_on_night_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.resolve_salons(new.chronicle_id, new.date);
  return new;
end;
$$;
create trigger night_salons after update of closed_at on public.night
  for each row when (old.closed_at is null and new.closed_at is not null)
  execute function public.salons_on_night_closed();

create or replace function public.my_salons(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    -- Kalendern: det som sägs i Elysium.
    'calendar', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', s.id, 'title', s.title, 'kind', s.kind, 'date', s.night_date, 'place', pl.name,
                   'host', case when s.host_character_id = p_character then 'du'
                                else public.persona_label(p_character, s.host_persona_id) end,
                   'mine', s.host_character_id = p_character,
                   'invited', exists (select 1 from public.salon_invitation i
                                       where i.salon_id = s.id and i.guest_character_id = p_character))
                   order by s.night_date, s.title)
                   from public.salon s join public.place pl on pl.id = s.place_id
                  where s.chronicle_id = me.chronicle_id and s.status = 'planned'), '[]'::jsonb),
    -- Det egna: gästlistan och svaren.
    'hosting', (select jsonb_build_object(
                   'id', s.id, 'title', s.title, 'date', s.night_date, 'place', pl.name,
                   'guests', coalesce((select jsonb_agg(jsonb_build_object(
                                'label', public.persona_label(p_character, i.guest_persona_id), 'answer', i.answer)
                                order by i.answered_at nulls last)
                                from public.salon_invitation i where i.salon_id = s.id), '[]'::jsonb))
                  from public.salon s join public.place pl on pl.id = s.place_id
                 where s.host_character_id = p_character and s.status = 'planned'
                 limit 1),
    -- Inbjudningarna: värdens egna ord, och vilka andra som har tackat ja om man själv har gjort det.
    'invitations', coalesce((select jsonb_agg(jsonb_build_object(
                      'salon', s.id, 'title', s.title, 'kind', s.kind, 'date', s.night_date, 'place', pl.name,
                      'host', public.persona_label(p_character, s.host_persona_id), 'text', i.text,
                      'answer', i.answer,
                      'coming', case when i.answer = 'accepted' then
                                  coalesce((select jsonb_agg(public.persona_label(p_character, o.guest_persona_id))
                                              from public.salon_invitation o
                                             where o.salon_id = s.id and o.answer = 'accepted'
                                               and o.guest_character_id <> p_character), '[]'::jsonb)
                                end)
                      order by s.night_date)
                      from public.salon_invitation i join public.salon s on s.id = i.salon_id
                      join public.place pl on pl.id = s.place_id
                     where i.guest_character_id = p_character and s.status = 'planned'), '[]'::jsonb))
  from public.character me
  where me.id = p_character and public.owns_character(p_character);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.salon_host(uuid, text, date, text, text)',
    'public.salon_invite(uuid, uuid, uuid, text)',
    'public.salon_answer(uuid, uuid, text)',
    'public.resolve_salons(uuid, date)',
    'public.salons_on_night_closed()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.my_salons(uuid) from public, anon;
grant execute on function public.my_salons(uuid) to authenticated, service_role;
