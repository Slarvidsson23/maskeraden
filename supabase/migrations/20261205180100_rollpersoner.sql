-- Rollpersoner, rollblad, utseenden och personas.
-- Grundregel: klienten får aldrig rollperson-id för andra. Andra visas bara som personas,
-- och persona-tabellen är därför bara läsbar för ägaren. Kontaktboken läses via my_contacts().

create table public.character (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  account_id uuid not null references public.account (id) on delete cascade,
  kind text not null check (kind in ('vampire', 'ghoul', 'mortal_pc')),
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'active', 'torpor', 'retired', 'dead')),
  -- Verkliga värden. Läses bara av ägaren och servern.
  true_clan text,
  true_sect text,
  true_generation smallint check (true_generation between 4 and 13),
  temp_generation smallint check (temp_generation between 3 and 13),
  temp_generation_until timestamptz,
  age_tier text not null default 'fledgling' check (age_tier in ('fledgling', 'neonate', 'ancilla', 'elder')),
  consequence_level smallint not null default 2 check (consequence_level between 1 and 3),
  content_limits jsonb not null default '{}',
  domitor_character_id uuid references public.character (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'vampire' or true_generation is not null or status = 'draft'),
  check (kind = 'ghoul' or domitor_character_id is null)
);
create index character_account_idx on public.character (account_id);

create table public.character_sheet (
  character_id uuid primary key references public.character (id) on delete cascade,
  attributes jsonb not null default '{}',
  abilities jsonb not null default '{}',
  specialties jsonb not null default '{}',
  disciplines jsonb not null default '{}',
  backgrounds jsonb not null default '{}',
  virtues jsonb not null default '{}',
  humanity smallint not null default 7 check (humanity between 0 and 10),
  willpower_perm smallint not null default 1 check (willpower_perm between 1 and 10),
  willpower_cur smallint not null default 1 check (willpower_cur between 0 and 10),
  blood_cur smallint not null default 0 check (blood_cur >= 0),
  health jsonb not null default '[]',
  merits jsonb not null default '[]',
  flaws jsonb not null default '[]',
  nature text,
  demeanor text,
  xp_unspent integer not null default 0 check (xp_unspent >= 0),
  profile_version text not null default 'vinterhamn-0.1.0',
  -- Optimistisk låsning för redigering som inte är regelhandlingar.
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  check (willpower_cur <= willpower_perm)
);

create table public.appearance (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  description text not null,
  kind text not null default 'base' check (kind in ('base', 'mundane_disguise', 'obfuscate_mask', 'vicissitude')),
  strength smallint not null default 0,
  active_from timestamptz not null default now(),
  active_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.persona (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  display_name text not null check (length(display_name) between 2 and 60),
  epithet text,
  claimed_clan text,
  claimed_title text,
  portrait_path text,
  short_desc text not null default '',
  appearance_id uuid references public.appearance (id),
  is_primary boolean not null default false,
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index persona_one_primary on public.persona (character_id) where is_primary;
create index persona_character_idx on public.persona (character_id);

-- Igenkänning per par av observatör och persona.
create table public.recognition (
  observer_character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id) on delete cascade,
  level smallint not null default 1 check (level between 0 and 5),
  face_known boolean not null default false,
  name_known boolean not null default false,
  voice_known boolean not null default false,
  faded boolean not null default false,
  noted boolean not null default false,
  nickname text,
  note text,
  scenes_count integer not null default 0,
  nights_count integer not null default 0,
  last_seen_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (observer_character_id, persona_id)
);

create trigger character_touch before update on public.character
  for each row execute function public.touch_updated_at();
create trigger character_sheet_touch before update on public.character_sheet
  for each row execute function public.touch_updated_at();
create trigger persona_touch before update on public.persona
  for each row execute function public.touch_updated_at();
create trigger recognition_touch before update on public.recognition
  for each row execute function public.touch_updated_at();

-- Tillhör rollpersonen den inloggade? Används av alla RLS-policyer för spelardata.
create or replace function public.owns_character(p_character_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.character c
    where c.id = p_character_id and c.account_id = auth.uid()
  );
$$;

alter table public.character enable row level security;
alter table public.character_sheet enable row level security;
alter table public.appearance enable row level security;
alter table public.persona enable row level security;
alter table public.recognition enable row level security;

-- Bara läsning från klienten. Alla ändringar går via spelservern (Edge Functions).
create policy character_read_own on public.character for select to authenticated
  using (account_id = auth.uid());
create policy character_sheet_read_own on public.character_sheet for select to authenticated
  using (public.owns_character(character_id));
create policy appearance_read_own on public.appearance for select to authenticated
  using (public.owns_character(character_id));
create policy persona_read_own on public.persona for select to authenticated
  using (public.owns_character(character_id));
create policy recognition_read_own on public.recognition for select to authenticated
  using (public.owns_character(observer_character_id));

-- Spelaren får sätta smeknamn och anteckning i sin egen kontaktbok.
create policy recognition_note_own on public.recognition for update to authenticated
  using (public.owns_character(observer_character_id))
  with check (public.owns_character(observer_character_id));
revoke insert, update, delete on public.character, public.character_sheet, public.appearance,
  public.persona, public.recognition from anon, authenticated;
grant update (nickname, note, noted) on public.recognition to authenticated;

-- Kontaktboken: de personas som rollpersonen känner igen, utan rollperson-id.
create or replace function public.my_contacts(p_character_id uuid)
returns table (
  persona_id uuid,
  display_name text,
  epithet text,
  short_desc text,
  level smallint,
  name_known boolean,
  nickname text,
  note text,
  last_seen_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         case when r.name_known then p.display_name else null end,
         case when r.name_known then p.epithet else null end,
         p.short_desc,
         r.level, r.name_known, r.nickname, r.note, r.last_seen_at
  from public.recognition r
  join public.persona p on p.id = r.persona_id
  where r.observer_character_id = p_character_id
    and public.owns_character(p_character_id)
  order by r.last_seen_at desc nulls last;
$$;
revoke execute on function public.my_contacts(uuid) from public, anon;
grant execute on function public.my_contacts(uuid) to authenticated;
