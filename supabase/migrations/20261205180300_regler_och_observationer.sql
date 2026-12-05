-- Handlingar, slag, svarsfönster, statuseffekter, händelselogg, observationer och realtid.

create table public.action (
  id uuid primary key default public.uuid_v7(),
  idempotency_key uuid not null unique,
  card_id text not null,
  card_version text not null default '1',
  actor_character_id uuid not null references public.character (id),
  actor_persona_id uuid not null references public.persona (id),
  scene_id uuid references public.scene (id),
  -- Mål som persona-id. Aldrig rollperson-id.
  targets jsonb not null default '[]',
  choices jsonb not null default '{}',
  status text not null default 'proposed'
    check (status in ('proposed', 'declared', 'resolved', 'cancelled', 'st_review')),
  reserved jsonb not null default '{}',
  -- Utfallet så som användaren får se det. Det fullständiga utfallet ligger i game_private.
  result_view jsonb,
  profile_version text not null,
  engine_version text not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index action_actor_idx on public.action (actor_character_id, created_at desc);

-- Slag med alla tärningar. Användaren ser sina egna slag.
create table public.roll (
  id uuid primary key default public.uuid_v7(),
  action_id uuid not null references public.action (id) on delete cascade,
  roller_character_id uuid not null references public.character (id),
  pool smallint not null,
  difficulty smallint not null,
  dice smallint[] not null,
  specialty boolean not null default false,
  willpower boolean not null default false,
  result jsonb not null,
  rng_ref text not null,
  created_at timestamptz not null default now()
);

-- Fullständigt utfall och dolda indata (målets Vilja, generation). Bara servern och spelledare.
create table game_private.action_outcome (
  action_id uuid primary key references public.action (id) on delete cascade,
  hidden_inputs jsonb not null default '{}',
  outcome jsonb not null,
  internal_reason text,
  created_at timestamptz not null default now()
);

create table public.response_window (
  id uuid primary key default public.uuid_v7(),
  action_id uuid not null references public.action (id) on delete cascade,
  character_id uuid not null references public.character (id),
  -- Vad målet ser: mall, giltiga val, standardval. Inget om användarens rollperson.
  view jsonb not null,
  choices text[] not null,
  default_choice text not null,
  deadline timestamptz not null,
  status text not null default 'open' check (status in ('open', 'answered', 'expired', 'cancelled')),
  choice text,
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  check (default_choice = any (choices) or cardinality(choices) = 0)
);
create index response_window_open on public.response_window (deadline) where status = 'open';

create table game_private.response_window_effect (
  window_id uuid primary key references public.response_window (id) on delete cascade,
  pending_effect jsonb not null
);

create table public.status_effect (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  kind text not null,
  source_persona_id uuid references public.persona (id),
  scene_id uuid references public.scene (id),
  duration text not null check (duration in ('turn', 'scene', 'night', 'chapter')),
  params jsonb not null default '{}',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  caused_by_action_id uuid references public.action (id)
);
create index status_effect_character_idx on public.status_effect (character_id);

-- Händelseloggen: bara tillägg. Ingen klient läser den.
create table public.domain_event (
  id bigint generated always as identity primary key,
  uuid uuid not null unique default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  type text not null,
  aggregate_type text not null,
  aggregate_id uuid not null,
  payload jsonb not null default '{}',
  actor jsonb not null default '{}',
  caused_by_action_id uuid references public.action (id),
  chapter_id uuid references public.chapter (id),
  night_id uuid references public.night (id),
  created_at timestamptz not null default now()
);

create or replace function public.forbid_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% är bara tillägg', tg_table_name using errcode = 'P0001';
end;
$$;
create trigger domain_event_append_only before update or delete on public.domain_event
  for each row execute function public.forbid_change();

-- En observation per mottagare: den vy just den mottagaren ska se.
create table public.observation (
  id uuid primary key default public.uuid_v7(),
  event_id bigint not null references public.domain_event (id),
  recipient_character_id uuid not null references public.character (id) on delete cascade,
  scene_id uuid references public.scene (id),
  template text not null,
  params jsonb not null default '{}',
  shown_persona_ids uuid[] not null default '{}',
  channel text not null default 'scene' check (channel in ('scene', 'inbox', 'feed', 'notice')),
  observed_at timestamptz not null default now(),
  learned_at timestamptz not null default now()
);
create index observation_recipient_idx on public.observation (recipient_character_id, id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  account_id uuid,
  action text not null,
  reason text not null,
  target jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function public.forbid_change();

alter table public.action enable row level security;
alter table public.roll enable row level security;
alter table public.response_window enable row level security;
alter table public.status_effect enable row level security;
alter table public.domain_event enable row level security;
alter table public.observation enable row level security;
alter table public.audit_log enable row level security;

create policy action_read_own on public.action for select to authenticated
  using (public.owns_character(actor_character_id));
create policy roll_read_own on public.roll for select to authenticated
  using (public.owns_character(roller_character_id));
create policy response_window_read_own on public.response_window for select to authenticated
  using (public.owns_character(character_id));
create policy status_effect_read_own on public.status_effect for select to authenticated
  using (public.owns_character(character_id));
create policy observation_read_own on public.observation for select to authenticated
  using (public.owns_character(recipient_character_id));
-- domain_event och audit_log: ingen policy alls, alltså ingen läsning för spelare.

revoke insert, update, delete on public.action, public.roll, public.response_window, public.status_effect,
  public.observation from anon, authenticated;
revoke all on public.domain_event, public.audit_log from anon, authenticated;

-- Realtid: varje ny observation skickas till mottagarens privata kanal char:<id>.
create or replace function public.broadcast_observation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'id', new.id,
      'scene_id', new.scene_id,
      'template', new.template,
      'params', new.params,
      'shown_persona_ids', new.shown_persona_ids,
      'channel', new.channel,
      'observed_at', new.observed_at
    ),
    'observation',
    'char:' || new.recipient_character_id::text,
    true
  );
  return null;
end;
$$;

create trigger observation_broadcast after insert on public.observation
  for each row execute function public.broadcast_observation();

-- Behörighet för privata kanaler: char:<egen rollperson> och account:<eget konto>.
create or replace function public.can_listen(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_topic like 'account:%' then
    return substring(p_topic from 9) = auth.uid()::text;
  elsif p_topic like 'char:%' then
    begin
      v_id := substring(p_topic from 6)::uuid;
    exception when invalid_text_representation then
      return false;
    end;
    return public.owns_character(v_id);
  end if;
  return false;
end;
$$;

create policy realtime_listen_own on realtime.messages for select to authenticated
  using (public.can_listen(realtime.topic()));
