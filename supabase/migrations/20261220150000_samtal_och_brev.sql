-- Telefonen, del två: att ringa och att skriva brev. Den som bara har fast telefon går att ringa. De äldre, som
-- saknar telefon, når man med brev; svaret kommer nästa natt.

alter table public.phone_message
  add column via text not null default 'sms' check (via in ('sms', 'call', 'letter')),
  add column visible_on date;

drop function public.phone_exchange(uuid, text, text, text);
create or replace function public.phone_exchange(p_character uuid, p_npc_slug text, p_body text, p_reply text,
                                                 p_via text default 'sms')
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
  if v_npc is null or p_via not in ('sms', 'call', 'letter') then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.phone_message (character_id, npc_id, from_me, body, via)
  values (p_character, v_npc, true, p_body, p_via);
  if p_reply is not null then
    -- Ett brev besvaras nästa natt.
    insert into public.phone_message (character_id, npc_id, from_me, body, created_at, via, visible_on)
    values (p_character, v_npc, false, p_reply, now() + interval '1 second', p_via,
            case when p_via = 'letter' then public.character_date(p_character) + 1 end);
  end if;
  return v_npc;
end;
$$;
revoke execute on function public.phone_exchange(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.phone_exchange(uuid, text, text, text, text) to service_role;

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
                                           and m.npc_id = n.id
                                           and (m.visible_on is null or m.visible_on <= public.character_date(p_character))
                                         order by m.created_at desc limit 1),
                                'at', max(pm.created_at),
                                'unread', count(*) filter (where not pm.from_me and pm.read_at is null)) as t
        from public.phone_message pm join public.npc n on n.id = pm.npc_id
       where pm.character_id = p_character
         and (pm.visible_on is null or pm.visible_on <= public.character_date(p_character))
       group by n.id, n.slug, n.name
    ) q
  ), '[]'::jsonb) end;
$$;

create or replace function public.phone_thread(p_character uuid, p_npc_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'from_me', m.from_me, 'body', m.body, 'created_at', m.created_at,
                                        'via', m.via)
                     order by m.created_at)
      from public.phone_message m join public.npc n on n.id = m.npc_id
     where m.character_id = p_character and n.slug = p_npc_slug
       and (m.visible_on is null or m.visible_on <= public.character_date(p_character))
  ), '[]'::jsonb) end;
$$;
