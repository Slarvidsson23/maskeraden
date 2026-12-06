-- Skattjakten (efter Elysium): någon utlyser ett pris, och staden mobiliserar. Ledtrådarna finns på platser i
-- staden, i ordning; den som är på platsen när hon har den förra ledtråden hittar nästa. Den som först har alla och
-- lämnar fram fyndet får priset. Äran går till givaren, inte till finnaren.
--
-- Synlighet: ingen ser någon annans framsteg. hunt_view visar jakten, det egna och om den är vunnen, aldrig av vem.

create table public.hunt (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  title text not null,
  giver_npc text,
  giver_label text not null,
  announcement text not null,
  prize_text text not null,
  prize_capital integer not null default 0 check (prize_capital >= 0),
  -- Givaren blir skyldig finnaren en tjänst av den här nivån.
  prize_boon text check (prize_boon in ('trivial', 'minor', 'major')),
  -- Det finnaren får veta när hon lämnar fram fyndet.
  reveal_key text,
  reveal_title text,
  reveal_text text,
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'won', 'closed')),
  winner_character_id uuid references public.character (id),
  won_at timestamptz,
  unique (chronicle_id, slug)
);

create table public.hunt_clue (
  hunt_id uuid not null references public.hunt (id) on delete cascade,
  n smallint not null check (n between 1 and 9),
  place_id uuid not null references public.place (id),
  title text not null,
  text text not null,
  primary key (hunt_id, n)
);

create table public.hunt_find (
  hunt_id uuid not null references public.hunt (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  n smallint not null,
  found_at timestamptz not null default now(),
  primary key (hunt_id, character_id, n)
);

alter table public.hunt enable row level security;
alter table public.hunt_clue enable row level security;
alter table public.hunt_find enable row level security;
revoke all on public.hunt, public.hunt_clue, public.hunt_find from anon, authenticated;

-- Den som kommer till en plats med en ledtråd, och har den förra, hittar den.
create or replace function public.hunt_on_scene_join()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  v_event bigint;
begin
  for c in select cl.hunt_id, cl.n, cl.title, cl.text, h.chronicle_id, h.title as hunt_title
             from public.scene s
             join public.hunt_clue cl on cl.place_id = s.place_id
             join public.hunt h on h.id = cl.hunt_id
            where s.id = new.scene_id and h.status = 'open' and now() between h.opens_at and h.closes_at
              and not exists (select 1 from public.hunt_find f
                               where f.hunt_id = cl.hunt_id and f.character_id = new.character_id and f.n = cl.n)
              and (cl.n = 1 or exists (select 1 from public.hunt_find f where f.hunt_id = cl.hunt_id
                                         and f.character_id = new.character_id and f.n = cl.n - 1)) loop
    insert into public.hunt_find (hunt_id, character_id, n) values (c.hunt_id, new.character_id, c.n);
    v_event := public.new_event(c.chronicle_id, 'hunt.clue', 'hunt', c.hunt_id, '{}',
                                jsonb_build_object('system', 'hunt'));
    perform public.emit(v_event, new.character_id, null, 'hunt.clue',
                        jsonb_build_object('hunt', c.hunt_title, 'title', c.title), '{}', 'notice');
  end loop;
  return new;
end;
$$;
create trigger scene_participant_hunt after insert on public.scene_participant
  for each row execute function public.hunt_on_scene_join();

-- Lämna fram fyndet. Den första som har alla ledtrådar vinner.
create or replace function public.hunt_claim(p_character uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.hunt;
  v_ch public.character;
  v_total integer;
  v_found integer;
  v_giver uuid;
  v_giver_persona uuid;
  v_event bigint;
  f record;
begin
  select * into v_ch from public.character where id = p_character;
  select * into h from public.hunt where chronicle_id = v_ch.chronicle_id and slug = p_slug for update;
  if h.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if h.status <> 'open' then
    raise exception 'HUNT_OVER' using errcode = 'P0001';
  end if;
  select count(*) into v_total from public.hunt_clue where hunt_id = h.id;
  select count(*) into v_found from public.hunt_find where hunt_id = h.id and character_id = p_character;
  if v_found < v_total then
    raise exception 'HUNT_INCOMPLETE' using errcode = 'P0001';
  end if;
  update public.hunt set status = 'won', winner_character_id = p_character, won_at = now() where id = h.id;
  if h.prize_capital > 0 then
    perform public.purse_add(p_character, public.current_chapter(h.chronicle_id), 'hunt', h.prize_capital, 0, null, 0,
                             h.title);
  end if;
  if h.prize_boon is not null and h.giver_npc is not null then
    select pe.character_id, pe.id into v_giver, v_giver_persona
      from public.npc n join public.persona pe on pe.id = n.persona_id
     where n.chronicle_id = h.chronicle_id and n.slug = h.giver_npc;
    if v_giver is not null then
      insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                               debtor_persona_id, level, terms, proposed_by, status, secret, history)
      values (h.chronicle_id, p_character, public.active_persona(p_character), v_giver, v_giver_persona, h.prize_boon,
              'Priset i ' || h.title || '.', 'debtor', 'active', false,
              jsonb_build_array(jsonb_build_object('at', now(), 'what', 'Utlovat pris i ' || h.title)));
    end if;
  end if;
  if h.reveal_key is not null then
    insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
    values (p_character, h.reveal_key, h.reveal_title, h.reveal_text, 'säker', h.title)
    on conflict do nothing;
  end if;
  v_event := public.new_event(h.chronicle_id, 'hunt.won', 'hunt', h.id, '{}', jsonb_build_object('system', 'hunt'));
  perform public.emit(v_event, p_character, null, 'hunt.you_won',
                      jsonb_build_object('hunt', h.title, 'giver', h.giver_label, 'prize', h.prize_text), '{}', 'notice');
  -- Alla andra som letade får veta att det är över, inte vem som vann.
  for f in select distinct character_id from public.hunt_find where hunt_id = h.id and character_id <> p_character loop
    perform public.emit(v_event, f.character_id, null, 'hunt.over',
                        jsonb_build_object('hunt', h.title, 'giver', h.giver_label), '{}', 'notice');
  end loop;
  return jsonb_build_object('result', 'won', 'prize', h.prize_text);
end;
$$;

create or replace function public.hunt_view(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', h.slug, 'title', h.title, 'giver', h.giver_label, 'announcement', h.announcement,
    'prize', h.prize_text, 'closes_at', h.closes_at,
    'status', case when h.status = 'open' and h.closes_at < now() then 'closed' else h.status end,
    'won_by_me', h.winner_character_id = p_character,
    'total', (select count(*) from public.hunt_clue c where c.hunt_id = h.id),
    'found', coalesce((select jsonb_agg(jsonb_build_object('n', c.n, 'title', c.title, 'text', c.text) order by c.n)
                         from public.hunt_find f join public.hunt_clue c on c.hunt_id = f.hunt_id and c.n = f.n
                        where f.hunt_id = h.id and f.character_id = p_character), '[]'::jsonb))
    order by h.opens_at desc), '[]'::jsonb)
  from public.hunt h join public.character me on me.id = p_character and me.chronicle_id = h.chronicle_id
  where public.owns_character(p_character) and h.opens_at <= now()
    and (h.status = 'open' or coalesce(h.won_at, h.closes_at) > now() - interval '14 days');
$$;

do $$
declare
  f text;
begin
  foreach f in array array['public.hunt_on_scene_join()', 'public.hunt_claim(uuid, text)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.hunt_view(uuid) from public, anon;
grant execute on function public.hunt_view(uuid) to authenticated, service_role;
