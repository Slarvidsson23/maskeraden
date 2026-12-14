-- Spelledningens konton (14 december). Ett konto blir spelledare eller administratör genom en inbjudan som bara
-- bär en kontrollsumma av e-postadressen (sha256 av adressen i gemener), så att ingen adress står i det offentliga
-- repot. Finns kontot redan får det rollen direkt; annars när det skapas.
--
-- Administratörer måste ha loggat in med två steg (aal2) för att läsa utvärderingen.

create table public.staff_invite (
  email_sha256 text primary key check (email_sha256 ~ '^[0-9a-f]{64}$'),
  role text not null check (role in ('storyteller', 'head_storyteller', 'moderator', 'admin')),
  created_at timestamptz not null default now()
);
alter table public.staff_invite enable row level security;
revoke all on public.staff_invite from anon, authenticated;

create or replace function public.email_sha256(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(lower(trim(p_email)), 'UTF8')), 'hex');
$$;
revoke execute on function public.email_sha256(text) from public, anon, authenticated;

-- Startdatan och spelledningen själv bjuder in. Kan köras hur många gånger som helst.
create or replace function public.invite_staff(p_email_sha256 text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.staff_invite (email_sha256, role) values (p_email_sha256, p_role)
  on conflict (email_sha256) do update set role = excluded.role;
  insert into public.platform_role (account_id, role)
  select a.id, p_role
    from public.account a
    join auth.users u on u.id = a.id
   where public.email_sha256(u.email) = p_email_sha256
  on conflict do nothing;
end;
$$;
revoke execute on function public.invite_staff(text, text) from public, anon, authenticated;

-- Ett nytt konto med en väntande inbjudan får rollen när det skapas.
create or replace function public.staff_invite_on_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.platform_role (account_id, role)
  select new.id, i.role
    from auth.users u
    join public.staff_invite i on i.email_sha256 = public.email_sha256(u.email)
   where u.id = new.id
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.staff_invite_on_account() from public, anon, authenticated;
create trigger staff_invite_on_account
  after insert on public.account
  for each row execute function public.staff_invite_on_account();

-- Utvärderingen: spelledningen, och för administratörer bara efter inloggning i två steg.
create or replace function public.eval_guard()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if exists (select 1 from public.platform_role where account_id = auth.uid() and role = 'admin')
     and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
    raise exception 'MFA_REQUIRED' using errcode = '42501', hint = 'Logga in med två steg.';
  end if;
end;
$$;
