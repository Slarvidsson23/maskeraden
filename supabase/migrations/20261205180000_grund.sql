-- Maskeraden: grund. Scheman, hjälpfunktioner, konton och krönikan.
-- Synlighetsmodellen: se teknisk specifikation, avsnittet Kunskaps- och synlighetsmodellen.

create extension if not exists pgcrypto with schema extensions;

-- Källdata som spelare aldrig får läsa. Exponeras inte i PostgREST.
create schema if not exists game_private;
revoke all on schema game_private from public;
revoke all on schema game_private from anon, authenticated;
grant usage on schema game_private to service_role;

-- UUIDv7: sorterbar i tid (RFC 9562). Postgres 18 har uuidv7(); tills dess egen funktion.
create or replace function public.uuid_v7()
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  b bytea := extensions.gen_random_bytes(16);
begin
  b := set_byte(b, 0, ((ms >> 40) & 255)::int);
  b := set_byte(b, 1, ((ms >> 32) & 255)::int);
  b := set_byte(b, 2, ((ms >> 24) & 255)::int);
  b := set_byte(b, 3, ((ms >> 16) & 255)::int);
  b := set_byte(b, 4, ((ms >> 8) & 255)::int);
  b := set_byte(b, 5, (ms & 255)::int);
  b := set_byte(b, 6, (get_byte(b, 6) & 15) | 112);  -- version 7
  b := set_byte(b, 8, (get_byte(b, 8) & 63) | 128);  -- variant 10
  return encode(b, 'hex')::uuid;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Krönikan: en stad. Allt i spelet hör till en krönika, så att fler städer kan finnas senare.
create table public.chronicle (
  id uuid primary key default public.uuid_v7(),
  slug text not null unique,
  name text not null,
  timezone text not null default 'Europe/Stockholm',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Konto: samma id som auth.users. Skapas av en trigger vid registrering.
create table public.account (
  id uuid primary key references auth.users (id) on delete cascade,
  signum text unique check (signum ~ '^[A-Za-zÅÄÖåäö0-9_-]{3,24}$'),
  status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  birthdate_verified boolean not null default false,
  locale text not null default 'sv',
  timezone text not null default 'Europe/Stockholm',
  player_tier text not null default 'novis' check (player_tier in ('novis', 'invanare', 'veteran', 'mastare')),
  chapters_played integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.platform_role (
  account_id uuid not null references public.account (id) on delete cascade,
  role text not null check (role in ('player', 'host', 'storyteller', 'head_storyteller', 'moderator', 'admin')),
  scope jsonb not null default '{}',
  created_at timestamptz not null default now(),
  primary key (account_id, role)
);

create trigger chronicle_touch before update on public.chronicle
  for each row execute function public.touch_updated_at();
create trigger account_touch before update on public.account
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.account (id) values (new.id) on conflict (id) do nothing;
  insert into public.platform_role (account_id, role) values (new.id, 'player') on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Är den inloggade spelledare eller högre?
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_role
    where account_id = auth.uid() and role in ('storyteller', 'head_storyteller', 'moderator', 'admin')
  );
$$;

alter table public.chronicle enable row level security;
alter table public.account enable row level security;
alter table public.platform_role enable row level security;

create policy chronicle_read on public.chronicle for select to authenticated using (true);

create policy account_read_own on public.account for select to authenticated using (id = auth.uid());
-- Spelaren får ändra språk och tidszon. Övriga kolumner ändras av servern.
create policy account_update_own on public.account for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.account from authenticated;
grant update (locale, timezone) on public.account to authenticated;

create policy platform_role_read_own on public.platform_role for select to authenticated
  using (account_id = auth.uid());
