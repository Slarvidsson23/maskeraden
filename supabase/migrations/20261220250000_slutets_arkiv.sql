-- Slutets arkiv (steg 20): vilka utfall spelaren har nått, över alla sina rollpersoner. Ett utfall som spelaren inte
-- har nått står inte här, och spelaren läser bara sina egna. Spelservern skriver när slutet visas.

create table public.ending_archive (
  account_id uuid not null references public.account (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_.-]{2,60}$'),
  character_id uuid references public.character (id) on delete set null,
  first_at timestamptz not null default now(),
  primary key (account_id, key)
);
alter table public.ending_archive enable row level security;
create policy ending_archive_read_own on public.ending_archive for select to authenticated
  using (account_id = auth.uid());
revoke insert, update, delete on public.ending_archive from anon, authenticated;
grant select on public.ending_archive to authenticated;

create or replace function public.archive_endings(p_character uuid, p_keys text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account uuid := (select account_id from public.character where id = p_character);
  v_count integer;
begin
  if v_account is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.ending_archive (account_id, key, character_id)
  select v_account, k, p_character from unnest(p_keys) k
  on conflict (account_id, key) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.archive_endings(uuid, text[]) from public, anon, authenticated;
grant execute on function public.archive_endings(uuid, text[]) to service_role;
