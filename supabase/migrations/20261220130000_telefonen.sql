-- Telefonen (steg 3): rollen är ung och har en mobil. Meddelanden till och från människorna och vampyrerna som
-- använder telefon. De äldre har ingen: dem når man med brev eller ett besök.
--
-- Bara rollens egna samtal går att läsa. Spelservern skriver båda sidor, med bifigurens svar ur regelmotorn.

create table public.phone_message (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  npc_id uuid not null references public.npc (id) on delete cascade,
  from_me boolean not null,
  body text not null check (length(body) between 1 and 600),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index phone_message_thread on public.phone_message (character_id, npc_id, created_at);
alter table public.phone_message enable row level security;
create policy phone_message_read_own on public.phone_message for select to authenticated
  using (public.owns_character(character_id));
revoke insert, update, delete on public.phone_message from anon, authenticated;

-- Samtalen i telefonen: en rad per bifigur rollen har skrivit med, senaste först.
create or replace function public.phone_threads(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then '[]'::jsonb else coalesce((
    select jsonb_agg(t order by t ->> 'at' desc) from (
      select jsonb_build_object('npc', n.slug, 'name', n.name,
                                'last', (select m.body from public.phone_message m where m.character_id = p_character
                                           and m.npc_id = n.id order by m.created_at desc limit 1),
                                'at', max(pm.created_at),
                                'unread', count(*) filter (where not pm.from_me and pm.read_at is null)) as t
        from public.phone_message pm join public.npc n on n.id = pm.npc_id
       where pm.character_id = p_character
       group by n.id, n.slug, n.name
    ) q
  ), '[]'::jsonb) end;
$$;
revoke execute on function public.phone_threads(uuid) from public, anon;
grant execute on function public.phone_threads(uuid) to authenticated, service_role;

-- Skriv in ett utbyte: rollens meddelande och, om bifiguren svarar, svaret. Svaret räknas som läst först när rollen
-- öppnar samtalet.
create or replace function public.phone_exchange(p_character uuid, p_npc_slug text, p_body text, p_reply text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_npc uuid;
begin
  select n.id into v_npc from public.npc n join public.character c on c.chronicle_id = n.chronicle_id
   where c.id = p_character and n.slug = p_npc_slug;
  if v_npc is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.phone_message (character_id, npc_id, from_me, body) values (p_character, v_npc, true, p_body);
  if p_reply is not null then
    insert into public.phone_message (character_id, npc_id, from_me, body, created_at)
    values (p_character, v_npc, false, p_reply, now() + interval '1 second');
  end if;
  return v_npc;
end;
$$;
revoke execute on function public.phone_exchange(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.phone_exchange(uuid, text, text, text) to service_role;

-- Att öppna ett samtal läser det.
create or replace function public.phone_read(p_character uuid, p_npc_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.phone_message m set read_at = now()
    from public.npc n
   where public.owns_character(p_character) and m.character_id = p_character and m.npc_id = n.id
     and n.slug = p_npc_slug and not m.from_me and m.read_at is null;
$$;
revoke execute on function public.phone_read(uuid, text) from public, anon;
grant execute on function public.phone_read(uuid, text) to authenticated, service_role;

-- Ett samtal i telefonen, äldst först.
create or replace function public.phone_thread(p_character uuid, p_npc_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'from_me', m.from_me, 'body', m.body, 'created_at', m.created_at)
                     order by m.created_at)
      from public.phone_message m join public.npc n on n.id = m.npc_id
     where m.character_id = p_character and n.slug = p_npc_slug
  ), '[]'::jsonb) end;
$$;
revoke execute on function public.phone_thread(uuid, text) from public, anon;
grant execute on function public.phone_thread(uuid, text) to authenticated, service_role;
