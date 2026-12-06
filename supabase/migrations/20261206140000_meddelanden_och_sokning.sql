-- Meddelanden (E1.6): grupptrådar för kotterier och klaner, anslagstavlor på platser och en kanal utanför
-- roll (OOC). Sökning (E1.12) över det rollpersonen själv har rätt att läsa.

-- =====================================================================
-- Grupptrådar
-- =====================================================================

create table public.thread (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  kind text not null check (kind in ('coterie', 'clan')),
  name text not null check (length(name) between 2 and 60),
  clan text,
  created_at timestamptz not null default now(),
  check ((kind = 'clan') = (clan is not null))
);
create unique index thread_clan_once on public.thread (chronicle_id, clan) where kind = 'clan';

create table public.thread_member (
  thread_id uuid not null references public.thread (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id),
  role text not null default 'member' check (role in ('owner', 'member', 'invited')),
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (thread_id, character_id)
);

create table public.thread_post (
  id uuid primary key default public.uuid_v7(),
  thread_id uuid not null references public.thread (id) on delete cascade,
  character_id uuid not null references public.character (id),
  persona_id uuid not null references public.persona (id),
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
create index thread_post_thread on public.thread_post (thread_id, created_at desc);

alter table public.thread enable row level security;
alter table public.thread_member enable row level security;
alter table public.thread_post enable row level security;
-- Läses via my_threads() och thread_posts(), som visar avsändaren som läsaren känner henne.
revoke all on public.thread, public.thread_member, public.thread_post from anon, authenticated;

-- Klanens tråd finns för varje klan. Medlemskapet följer den verkliga klanen.
insert into public.thread (chronicle_id, kind, name, clan)
select c.id, 'clan', 'Klanen ' || initcap(k), k
  from public.chronicle c cross join unnest(array['brujah', 'nosferatu', 'toreador', 'ventrue', 'malkavian', 'tremere',
                                                  'gangrel']) k
on conflict do nothing;

create or replace function public.can_read_thread(p_character uuid, p_thread uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.thread_member m where m.thread_id = p_thread and m.character_id = p_character
                  and m.role <> 'invited')
      or exists (select 1 from public.thread t join public.character c on c.id = p_character
                  where t.id = p_thread and t.kind = 'clan' and c.true_clan = t.clan and c.chronicle_id = t.chronicle_id
                    and c.status = 'active');
$$;

create or replace function public.create_coterie(p_character uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select count(*) from public.thread_member m join public.thread t on t.id = m.thread_id
       where m.character_id = p_character and m.role = 'owner') >= 3 then
    raise exception 'THREAD_LIMIT' using errcode = 'P0001';
  end if;
  insert into public.thread (chronicle_id, kind, name)
  values ((select chronicle_id from public.character where id = p_character), 'coterie', p_name)
  returning id into v_id;
  insert into public.thread_member (thread_id, character_id, persona_id, role)
  values (v_id, p_character, public.active_persona(p_character), 'owner');
  return v_id;
end;
$$;

create or replace function public.invite_to_thread(p_character uuid, p_thread uuid, p_persona uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_t public.thread;
  v_me uuid;
  v_event bigint;
begin
  select * into v_t from public.thread where id = p_thread;
  if v_t.kind <> 'coterie' or not exists (select 1 from public.thread_member where thread_id = p_thread
                                             and character_id = p_character and role = 'owner') then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.recognition where observer_character_id = p_character and persona_id = p_persona
                  and name_known) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select character_id into v_to from public.persona where id = p_persona and retired_at is null;
  if v_to is null or v_to = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.thread_member (thread_id, character_id, persona_id, role) values (p_thread, v_to, p_persona, 'invited')
  on conflict do nothing;
  select persona_id into v_me from public.thread_member where thread_id = p_thread and character_id = p_character;
  v_event := public.new_event(v_t.chronicle_id, 'thread.invited', 'thread', p_thread, '{}',
                              jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_to, null, 'thread.invited', jsonb_build_object('from', v_me, 'name', v_t.name,
                      'thread_id', p_thread), array[v_me], 'inbox');
end;
$$;

create or replace function public.answer_thread(p_character uuid, p_thread uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  case p_action
    when 'accept' then
      update public.thread_member set role = 'member', joined_at = now()
       where thread_id = p_thread and character_id = p_character and role = 'invited';
    when 'decline', 'leave' then
      delete from public.thread_member where thread_id = p_thread and character_id = p_character and role <> 'owner';
    when 'mute' then
      update public.thread_member set muted = not muted where thread_id = p_thread and character_id = p_character;
    else
      raise exception 'INVALID' using errcode = 'P0001';
  end case;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.post_thread(p_character uuid, p_thread uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_t public.thread;
  v_persona uuid;
  v_id uuid;
  v_event bigint;
  r record;
begin
  select * into v_t from public.thread where id = p_thread;
  if v_t.id is null or not public.can_read_thread(p_character, p_thread) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- I klanens tråd talar man under den persona man bär nu; i ett kotteri under den man gick med som.
  v_persona := coalesce((select persona_id from public.thread_member where thread_id = p_thread
                          and character_id = p_character), public.active_persona(p_character));
  insert into public.thread_post (thread_id, character_id, persona_id, body)
  values (p_thread, p_character, v_persona, p_body) returning id into v_id;
  v_event := public.new_event(v_t.chronicle_id, 'thread.post', 'thread', p_thread, jsonb_build_object('post', v_id),
                              jsonb_build_object('personaId', v_persona));
  for r in
    select c.id from public.character c
     where c.chronicle_id = v_t.chronicle_id and c.status = 'active' and c.id <> p_character
       and public.can_read_thread(c.id, p_thread)
       and not exists (select 1 from public.thread_member m where m.thread_id = p_thread and m.character_id = c.id
                         and m.muted)
  loop
    perform public.emit(v_event, r.id, null, 'thread.post',
                        jsonb_build_object('author', v_persona, 'name', v_t.name, 'thread_id', p_thread),
                        array[v_persona], 'inbox');
  end loop;
  return v_id;
end;
$$;

create or replace function public.my_threads(p_character uuid)
returns table (id uuid, kind text, name text, role text, muted boolean, last_post_at timestamptz, invited_by text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.kind, t.name, coalesce(m.role, 'member'), coalesce(m.muted, false),
         (select max(p.created_at) from public.thread_post p where p.thread_id = t.id and p.removed_at is null),
         case when m.role = 'invited' then
           (select public.persona_label(p_character, o.persona_id) from public.thread_member o
             where o.thread_id = t.id and o.role = 'owner' limit 1) end
    from public.thread t
    join public.character c on c.id = p_character and c.chronicle_id = t.chronicle_id
    left join public.thread_member m on m.thread_id = t.id and m.character_id = p_character
   where public.owns_character(p_character)
     and (m.character_id is not null or (t.kind = 'clan' and c.true_clan = t.clan))
   order by 6 desc nulls last;
$$;

create or replace function public.thread_posts(p_character uuid, p_thread uuid)
returns table (id uuid, author text, mine boolean, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.persona_label(p_character, p.persona_id), p.character_id = p_character, p.body, p.created_at
    from public.thread_post p
   where p.thread_id = p_thread and p.removed_at is null and public.owns_character(p_character)
     and public.can_read_thread(p_character, p_thread)
   order by p.created_at desc
   limit 200;
$$;

-- =====================================================================
-- Anslagstavlor
-- =====================================================================

create table public.board_post (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  place_id uuid not null references public.place (id),
  character_id uuid not null references public.character (id),
  persona_id uuid not null references public.persona (id),
  body text not null check (length(body) between 3 and 1000),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
create index board_post_place on public.board_post (place_id, created_at desc);
alter table public.board_post enable row level security;
revoke all on public.board_post from anon, authenticated;

create or replace function public.post_board(p_character uuid, p_place uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_chronicle uuid;
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  if not exists (select 1 from public.place where id = p_place and chronicle_id = v_chronicle and visibility = 'public') then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if (select count(*) from public.board_post where character_id = p_character and created_at > now() - interval '1 day'
       and removed_at is null) >= 5 then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into public.board_post (chronicle_id, place_id, character_id, persona_id, body)
  values (v_chronicle, p_place, p_character, public.active_persona(p_character), p_body)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.remove_board_post(p_character uuid, p_post uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.board_post set removed_at = now() where id = p_post and character_id = p_character and removed_at is null;
$$;

create or replace function public.board(p_character uuid, p_place uuid)
returns table (id uuid, author text, mine boolean, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, public.persona_label(p_character, b.persona_id), b.character_id = p_character, b.body, b.created_at
    from public.board_post b
    join public.place pl on pl.id = b.place_id and pl.visibility = 'public'
    join public.character c on c.id = p_character and c.chronicle_id = b.chronicle_id
   where b.place_id = p_place and b.removed_at is null and public.owns_character(p_character)
     and b.created_at > now() - interval '30 days'
   order by b.created_at desc
   limit 100;
$$;

-- =====================================================================
-- Utanför roll
-- =====================================================================

create table public.ooc_post (
  id uuid primary key default public.uuid_v7(),
  account_id uuid not null references public.account (id) on delete cascade,
  channel text not null check (channel in ('valkommen', 'hjalp', 'scensok', 'allmant')),
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
create index ooc_post_channel on public.ooc_post (channel, created_at desc);
alter table public.ooc_post enable row level security;
-- Visar kontots signum, aldrig rollpersonsnamn. Läses via ooc_feed().
revoke all on public.ooc_post from anon, authenticated;

create or replace function public.post_ooc(p_account uuid, p_channel text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select count(*) from public.ooc_post where account_id = p_account and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into public.ooc_post (account_id, channel, body) values (p_account, p_channel, p_body) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.ooc_feed(p_channel text)
returns table (id uuid, signum text, mine boolean, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, a.signum, o.account_id = auth.uid(), o.body, o.created_at
    from public.ooc_post o join public.account a on a.id = o.account_id
   where o.channel = p_channel and o.removed_at is null and auth.uid() is not null
   order by o.created_at desc
   limit 100;
$$;

-- =====================================================================
-- Sökning
-- =====================================================================

-- Söker bara i det rollpersonen redan har rätt att läsa. Historik och sökning följer originalets läsrätt.
create or replace function public.search_mine(p_character uuid, p_query text)
returns table (kind text, title text, snippet text, at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (
    select '%' || replace(replace(replace(trim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat
     where length(trim(p_query)) >= 3 and public.owns_character(p_character)
  )
  select * from (
    select 'scen'::text, coalesce(pl.name, 'Scen'), coalesce(o.params ->> 'body', o.params ->> 'claim', o.params ->> 'text'),
           o.observed_at
      from public.observation o cross join q
      left join public.scene s on s.id = o.scene_id
      left join public.place pl on pl.id = s.place_id
     where o.recipient_character_id = p_character
       and coalesce(o.params ->> 'body', o.params ->> 'claim', o.params ->> 'text', '') ilike q.pat
    union all
    select 'brev', l.other_label, l.body, l.sent_at
      from public.my_letters(p_character) l cross join q where l.body ilike q.pat
    union all
    select 'tråd', t.name, p.body, p.created_at
      from public.thread_post p join public.thread t on t.id = p.thread_id cross join q
     where p.removed_at is null and public.can_read_thread(p_character, p.thread_id) and p.body ilike q.pat
    union all
    select 'lore', f.title, f.body, f.learned_at
      from public.lore_fragment f cross join q
     where f.character_id = p_character and (f.title ilike q.pat or f.body ilike q.pat)
    union all
    select 'kontakt', coalesce(r.nickname, public.persona_label(p_character, r.persona_id)), r.note, r.updated_at
      from public.recognition r cross join q
     where r.observer_character_id = p_character and (r.note ilike q.pat or r.nickname ilike q.pat)
  ) hits(kind, title, snippet, at)
  order by at desc
  limit 50;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.create_coterie(uuid, text)',
    'public.invite_to_thread(uuid, uuid, uuid)',
    'public.answer_thread(uuid, uuid, text)',
    'public.post_thread(uuid, uuid, text)',
    'public.post_board(uuid, uuid, text)',
    'public.remove_board_post(uuid, uuid)',
    'public.post_ooc(uuid, text, text)',
    'public.can_read_thread(uuid, uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.my_threads(uuid)',
    'public.thread_posts(uuid, uuid)',
    'public.board(uuid, uuid)',
    'public.ooc_feed(text)',
    'public.search_mine(uuid, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
