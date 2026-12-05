-- Kapitel, nätter, platser och scener.
-- Scenens innehåll (inlägg, ankomster, slag) når andra spelare bara som observationer.

create table public.chapter (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  number integer not null,
  title text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind text not null default 'normal' check (kind in ('normal', 'pause')),
  status text not null default 'open' check (status in ('open', 'settling', 'post', 'locked')),
  unique (chronicle_id, number),
  check (ends_at > starts_at)
);

create table public.night (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  chapter_id uuid not null references public.chapter (id),
  date date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  unique (chronicle_id, date)
);

create table public.place (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  name text not null,
  kind text not null check (kind in ('permanent', 'temporary', 'haven', 'club', 'elysium')),
  -- 'public': alla vet om platsen. Annars styrs synligheten av kunskap (fas 1).
  visibility text not null default 'public' check (visibility in ('public', 'known', 'hidden')),
  is_elysium boolean not null default false,
  mood text not null default '',
  rules jsonb not null default '{}',
  witness_sensitivity smallint not null default 1,
  created_at timestamptz not null default now(),
  unique (chronicle_id, slug)
);

create table public.room (
  id uuid primary key default public.uuid_v7(),
  place_id uuid not null references public.place (id) on delete cascade,
  name text not null,
  visibility text not null default 'public' check (visibility in ('public', 'known', 'hidden'))
);

create table public.scene (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  place_id uuid not null references public.place (id),
  room_id uuid references public.room (id),
  night_id uuid references public.night (id),
  fiction_time timestamptz,
  pace text not null default 'live' check (pace in ('live', 'short_async', 'async')),
  status text not null default 'open' check (status in ('open', 'paused', 'closed')),
  host_persona_id uuid references public.persona (id),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.scene_participant (
  scene_id uuid not null references public.scene (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  -- Perceptionsfilter, till exempel Obfuscate. Läses bara av servern.
  visible_to jsonb not null default '{"mode": "all"}',
  primary key (scene_id, character_id, joined_at)
);
create index scene_participant_active on public.scene_participant (scene_id) where left_at is null;

create table public.post (
  id uuid primary key default public.uuid_v7(),
  scene_id uuid not null references public.scene (id) on delete cascade,
  author_character_id uuid not null references public.character (id),
  author_persona_id uuid not null references public.persona (id),
  mode text not null check (mode in ('say', 'emote', 'whisper', 'ooc', 'system')),
  body text not null check (length(body) between 1 and 4000),
  addressed_to uuid[],
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index post_scene_idx on public.post (scene_id, created_at);

-- Deltar rollpersonen i scenen (nu eller tidigare)?
create or replace function public.in_scene(p_scene_id uuid, p_character_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.scene_participant sp
    where sp.scene_id = p_scene_id and sp.character_id = p_character_id
  );
$$;

alter table public.chapter enable row level security;
alter table public.night enable row level security;
alter table public.place enable row level security;
alter table public.room enable row level security;
alter table public.scene enable row level security;
alter table public.scene_participant enable row level security;
alter table public.post enable row level security;

create policy chapter_read on public.chapter for select to authenticated using (true);
create policy night_read on public.night for select to authenticated using (true);
create policy place_read_public on public.place for select to authenticated using (visibility = 'public');
create policy room_read_public on public.room for select to authenticated
  using (visibility = 'public' and exists (select 1 from public.place p where p.id = place_id and p.visibility = 'public'));

-- En scen syns för den som har en rollperson i den.
create policy scene_read_participant on public.scene for select to authenticated
  using (exists (
    select 1 from public.scene_participant sp
    join public.character c on c.id = sp.character_id
    where sp.scene_id = scene.id and c.account_id = auth.uid()
  ));

-- Bara egna deltagarrader. Andras närvaro kommer som observationer, efter perceptionsfiltret.
create policy scene_participant_read_own on public.scene_participant for select to authenticated
  using (public.owns_character(character_id));

-- Bara egna inlägg. Andras inlägg kommer som observationer.
create policy post_read_own on public.post for select to authenticated
  using (public.owns_character(author_character_id));

revoke insert, update, delete on public.chapter, public.night, public.place, public.room, public.scene,
  public.scene_participant, public.post from anon, authenticated;
