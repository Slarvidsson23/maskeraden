-- Notiser (E1.12): olästa per kanal. Blockering av en kontakt, som gäller alla personas på samma konto.
-- Konsekvensnivån: spelaren väljer; en sänkning gäller från nästa kapitel.

alter table public.observation add column read_at timestamptz;
create index observation_unread on public.observation (recipient_character_id, channel) where read_at is null;

create or replace function public.unread_counts(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else
    coalesce((select jsonb_object_agg(channel, n) from (
      select channel, count(*)::int n from public.observation
       where recipient_character_id = p_character and read_at is null and channel in ('inbox', 'notice', 'feed')
       group by channel) x), '{}')
  end;
$$;

create or replace function public.mark_read(p_character uuid, p_channels text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.owns_character(p_character) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.observation set read_at = now()
   where recipient_character_id = p_character and read_at is null and channel = any (p_channels);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- =====================================================================
-- Blockering
-- =====================================================================

create table public.account_block (
  blocker_account_id uuid not null references public.account (id) on delete cascade,
  blocked_account_id uuid not null references public.account (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_account_id, blocked_account_id),
  check (blocker_account_id <> blocked_account_id)
);
alter table public.account_block enable row level security;
-- Vilket konto som blockerats avslöjas aldrig; spelaren ser bara de personas hon själv valde.
revoke all on public.account_block from anon, authenticated;

create table public.persona_block (
  character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (character_id, persona_id)
);
alter table public.persona_block enable row level security;
create policy persona_block_read_own on public.persona_block for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.persona_block from anon, authenticated;

-- Har mottagarens konto blockerat kontot bakom personan?
create or replace function public.is_blocked(p_recipient uuid, p_persona uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.account_block b
      join public.character rc on rc.id = p_recipient and rc.account_id = b.blocker_account_id
      join public.persona p on p.id = p_persona
      join public.character pc on pc.id = p.character_id and pc.account_id = b.blocked_account_id);
$$;

create or replace function public.block_persona(p_character uuid, p_persona uuid, p_block boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid;
  v_them uuid;
begin
  select c.account_id into v_me from public.character c where c.id = p_character;
  select c.account_id into v_them from public.persona p join public.character c on c.id = p.character_id where p.id = p_persona;
  if v_them is null or v_me = v_them
     or not exists (select 1 from public.recognition where observer_character_id = p_character and persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_block then
    insert into public.account_block (blocker_account_id, blocked_account_id) values (v_me, v_them) on conflict do nothing;
    insert into public.persona_block (character_id, persona_id) values (p_character, p_persona) on conflict do nothing;
  else
    delete from public.persona_block where character_id = p_character and persona_id = p_persona;
    -- Blockeringen hävs först när ingen av kontots rollpersoner längre blockerar någon av det kontots personas.
    if not exists (select 1 from public.persona_block pb join public.character c on c.id = pb.character_id
                    join public.persona p on p.id = pb.persona_id join public.character pc on pc.id = p.character_id
                   where c.account_id = v_me and pc.account_id = v_them) then
      delete from public.account_block where blocker_account_id = v_me and blocked_account_id = v_them;
    end if;
  end if;
end;
$$;

-- Notiser i inkorgen från ett blockerat konto skickas aldrig. Scenen är delad och påverkas inte.
create or replace function public.emit(p_event bigint, p_recipient uuid, p_scene uuid, p_template text, p_params jsonb,
                                       p_shown uuid[] default '{}', p_channel text default 'scene')
returns uuid
language sql
security definer
set search_path = ''
as $$
  insert into public.observation (event_id, recipient_character_id, scene_id, template, params, shown_persona_ids, channel)
  select p_event, p_recipient, p_scene, p_template,
         p_params || jsonb_build_object('labels', public.labels_for(p_recipient, p_shown)),
         p_shown, p_channel
   where p_channel <> 'inbox' or coalesce(array_length(p_shown, 1), 0) = 0
      or not exists (select 1 from unnest(p_shown) s where public.is_blocked(p_recipient, s))
  returning id;
$$;

-- Brev och trådar från ett blockerat konto syns inte.
create or replace function public.my_letters(p_character uuid)
returns table (id uuid, direction text, other_persona_id uuid, other_label text, body text, sent_at timestamptz,
               delivered_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, 'in', l.from_persona_id, public.persona_label(p_character, l.from_persona_id), l.body, l.sent_at, l.delivered_at
    from public.letter l
   where l.to_character_id = p_character and l.delivered_at is not null and public.owns_character(p_character)
     and not public.is_blocked(p_character, l.from_persona_id)
  union all
  select l.id, 'out', l.to_persona_id, public.persona_label(p_character, l.to_persona_id), l.body, l.sent_at, l.delivered_at
    from public.letter l
   where l.from_character_id = p_character and public.owns_character(p_character)
  order by 6 desc
  limit 200;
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
     and public.can_read_thread(p_character, p_thread) and not public.is_blocked(p_character, p.persona_id)
   order by p.created_at desc
   limit 200;
$$;

-- =====================================================================
-- Konsekvensnivå
-- =====================================================================

alter table public.character add column consequence_pending smallint check (consequence_pending between 1 and 3),
                             add column consequence_from timestamptz;

-- En höjning gäller direkt. En sänkning gäller från nästa kapitelskifte.
create or replace function public.set_consequence_level(p_character uuid, p_level smallint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.character;
  v_next timestamptz;
begin
  if p_level not between 1 and 3 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  select * into c from public.character where id = p_character for update;
  if p_level >= c.consequence_level then
    update public.character set consequence_level = p_level, consequence_pending = null, consequence_from = null
     where id = p_character;
    return jsonb_build_object('level', p_level, 'from', null);
  end if;
  select ends_at into v_next from public.chapter where id = public.current_chapter(c.chronicle_id);
  update public.character set consequence_pending = p_level, consequence_from = v_next where id = p_character;
  return jsonb_build_object('level', c.consequence_level, 'pending', p_level, 'from', v_next);
end;
$$;

create or replace function public.my_settings(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else (
    select jsonb_build_object('consequence_level', c.consequence_level, 'consequence_pending', c.consequence_pending,
                              'consequence_from', c.consequence_from,
                              'blocked', coalesce((select jsonb_agg(jsonb_build_object('persona_id', pb.persona_id,
                                                     'label', public.persona_label(p_character, pb.persona_id)))
                                                   from public.persona_block pb where pb.character_id = c.id), '[]'),
                              'story', (select jsonb_build_object('official', s.official, 'true_story', s.true_story)
                                          from public.character_story s where s.character_id = c.id))
      from public.character c where c.id = p_character)
  end;
$$;

-- =====================================================================
-- Tiden: allt som körs var femte minut
-- =====================================================================

create or replace function public.advance_time_all()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  v := public.advance_time();
  update public.character set consequence_level = consequence_pending, consequence_pending = null, consequence_from = null
   where consequence_pending is not null and consequence_from <= now();
  return v || jsonb_build_object(
    'meetings', public.close_meetings(),
    'summons', public.expire_summons(),
    'delayed', public.run_delayed_consequences(),
    'news', public.generate_news());
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.is_blocked(uuid, uuid)',
    'public.block_persona(uuid, uuid, boolean)',
    'public.emit(bigint, uuid, uuid, text, jsonb, uuid[], text)',
    'public.set_consequence_level(uuid, smallint)',
    'public.advance_time_all()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array['public.unread_counts(uuid)', 'public.mark_read(uuid, text[])', 'public.my_letters(uuid)',
                           'public.thread_posts(uuid, uuid)', 'public.my_settings(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;
