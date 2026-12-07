-- Egen stad per spelare (Björn, 7 december). I enspelarläget får varje ny rollperson ett eget Vinterhamn, byggt ur
-- startdatan. Ingen annan spelares val syns i hennes stad.
--
-- Mallen är startdatan själv: driftsättningen sparar seed.sql i world_template. build_world kör den med nya id:n
-- (prefixet byts) och en egen slug. Utan mall hamnar nya rollpersoner i den delade staden, som förut.
--
-- Läsvägarna som förut var öppna för alla (krönikor, kapitel, nätter, platser, stadsdelar, ämbeten, påbud och
-- tillgångar) gäller nu bara de krönikor där spelaren har en rollperson.

create table public.world_template (
  id smallint primary key default 1 check (id = 1),
  script text not null,
  updated_at timestamptz not null default now()
);
alter table public.world_template enable row level security;
revoke all on public.world_template from anon, authenticated;

-- Krönikorna där inloggad spelare har en rollperson.
create or replace function public.my_chronicles()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct chronicle_id from public.character where account_id = auth.uid();
$$;
grant execute on function public.my_chronicles() to authenticated;

drop policy chronicle_read on public.chronicle;
create policy chronicle_read on public.chronicle for select to authenticated
  using (id in (select public.my_chronicles()));
drop policy chapter_read on public.chapter;
create policy chapter_read on public.chapter for select to authenticated
  using (chronicle_id in (select public.my_chronicles()));
drop policy night_read on public.night;
create policy night_read on public.night for select to authenticated
  using (chronicle_id in (select public.my_chronicles()));
drop policy district_read on public.district;
create policy district_read on public.district for select to authenticated
  using (chronicle_id in (select public.my_chronicles()));
drop policy office_read on public.office;
create policy office_read on public.office for select to authenticated
  using (chronicle_id in (select public.my_chronicles()));
drop policy place_read_public on public.place;
create policy place_read_public on public.place for select to authenticated
  using (visibility = 'public' and chronicle_id in (select public.my_chronicles()));
drop policy room_read_public on public.room;
create policy room_read_public on public.room for select to authenticated
  using (visibility = 'public' and exists (select 1 from public.place p where p.id = place_id and p.visibility = 'public'
                                             and p.chronicle_id in (select public.my_chronicles())));
drop policy edict_read on public.edict;
create policy edict_read on public.edict for select to authenticated
  using (revoked_at is null and effective_from <= now() and chronicle_id in (select public.my_chronicles()));
drop policy asset_read on public.asset;
create policy asset_read on public.asset for select to authenticated
  using (exists (select 1 from public.area a join public.district d on d.id = a.district_id
                  where a.id = asset.area_id and d.chronicle_id in (select public.my_chronicles())));

-- Bygg en ny stad ur mallen. Returnerar krönikans id.
create or replace function public.build_world()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new uuid := public.uuid_v7();
  v_prefix text := left(v_new::text, 23);
  v_slug text := 'vinterhamn-' || left(md5(v_new::text), 10);
  v_sql text;
  v_chronicle uuid;
begin
  select script into v_sql from public.world_template where id = 1;
  if v_sql is null then
    raise exception 'NO_TEMPLATE' using errcode = 'P0001';
  end if;
  v_sql := replace(v_sql, '01938000-0000-7000-8000-', v_prefix || '-');
  v_sql := replace(v_sql, '''vinterhamn''', quote_literal(v_slug));
  execute v_sql;
  v_chronicle := (v_prefix || '-000000000001')::uuid;
  if not exists (select 1 from public.chronicle where id = v_chronicle and slug = v_slug) then
    raise exception 'WORLD_FAILED' using errcode = 'P0001';
  end if;
  update public.chronicle set mode = 'solo' where id = v_chronicle;
  -- Den nya staden börjar sitt första kapitel nu.
  update public.chapter set starts_at = now(), ends_at = now() + interval '7 days'
   where chronicle_id = v_chronicle and number = 1;
  return v_chronicle;
end;
$$;
revoke execute on function public.build_world() from public, anon, authenticated;
grant execute on function public.build_world() to service_role;

-- Var en ny rollperson hamnar: en egen stad i enspelarläget, annars den delade.
create or replace function public.chronicle_for_new_character()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shared public.chronicle;
begin
  select * into v_shared from public.chronicle where slug = 'vinterhamn';
  if v_shared.mode = 'solo' and exists (select 1 from public.world_template) then
    return public.build_world();
  end if;
  return v_shared.id;
end;
$$;
revoke execute on function public.chronicle_for_new_character() from public, anon, authenticated;
grant execute on function public.chronicle_for_new_character() to service_role;

-- Läget och de öppna klanerna gäller rollpersonens egen stad. Utan rollperson: den delade stadens.
drop function public.game_mode();
create or replace function public.game_mode(p_character uuid default null)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select ch.mode from public.character c join public.chronicle ch on ch.id = c.chronicle_id
      where c.id = p_character and (auth.uid() is null or public.owns_character(p_character))),
    (select mode from public.chronicle where slug = 'vinterhamn'),
    'solo');
$$;
grant execute on function public.game_mode(uuid) to anon, authenticated, service_role;

drop function public.open_clans();
create or replace function public.open_clans(p_character uuid default null)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select ch.open_clans from public.character c join public.chronicle ch on ch.id = c.chronicle_id
      where c.id = p_character),
    (select open_clans from public.chronicle where slug = 'vinterhamn'));
$$;
grant execute on function public.open_clans(uuid) to anon, authenticated, service_role;
