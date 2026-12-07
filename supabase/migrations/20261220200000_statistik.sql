-- Statistik (steg 10). Hur spelet används, för spelledningen: vad spelare gör, vilka berättelser de börjar och
-- avslutar, och vilka vyer de öppnar. Bara summor: ingen rad pekar ut en spelare.

-- Vyer spelare öppnar. Skrivs av spelservern (account/usage), aldrig direkt av klienten.
create table public.usage_view (
  id bigint generated always as identity primary key,
  view text not null check (view ~ '^[a-z-]{2,24}$'),
  solo boolean not null default true,
  at timestamptz not null default now()
);
create index usage_view_at on public.usage_view (at);
alter table public.usage_view enable row level security;
revoke all on public.usage_view from anon, authenticated;

create or replace function public.log_view(p_view text, p_solo boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.usage_view (view, solo) values (p_view, p_solo);
$$;
revoke execute on function public.log_view(text, boolean) from public, anon, authenticated;
grant execute on function public.log_view(text, boolean) to service_role;

-- Summor för de senaste p_days dagarna. Bara för spelledningen.
create or replace function public.usage_summary(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - make_interval(days => greatest(1, least(90, p_days)));
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'since', v_since,
    'players', jsonb_build_object(
      'characters_created', (select count(*) from public.character where not is_npc and created_at >= v_since),
      'active_characters', (select count(distinct character_id) from public.story_run where started_at >= v_since),
      'solo_cities', (select count(*) from public.chronicle where mode = 'solo' and created_at >= v_since)),
    'nights', jsonb_build_object(
      'rested', (select count(*) from public.domain_event where type = 'night.rested' and created_at >= v_since),
      'hours_per_night', (select round(avg(cn.hours_max - cn.hours_left)::numeric, 1)
                            from public.character_night cn join public.night n on n.id = cn.night_id
                           where n.starts_at >= v_since and n.ends_at < 'infinity')),
    'stories', coalesce((select jsonb_agg(x order by x.started desc) from (
       select r.story_id as id, count(*) as started,
              count(*) filter (where r.status = 'done') as done,
              count(*) filter (where r.status = 'abandoned') as abandoned,
              round(avg(jsonb_array_length(r.log)) filter (where r.status = 'done'), 1) as steps
         from public.story_run r where r.started_at >= v_since
        group by r.story_id order by count(*) desc limit 40) x), '[]'),
    'actions', jsonb_build_object(
      'waited', (select count(*) from public.place_event_seen where seen_at >= v_since),
      'phone', coalesce((select jsonb_object_agg(via, n) from (
                  select via, count(*) as n from public.phone_message
                   where created_at >= v_since and from_me group by via) p), '{}'),
      'dossier_facts', (select count(*) from public.npc_dossier_fact where learned_at >= v_since),
      'pressed', (select count(*) from public.npc_dossier_fact where used = 'pressed' and learned_at >= v_since),
      'sold', (select count(*) from public.npc_dossier_fact where used = 'sold' and learned_at >= v_since),
      'retainers', (select count(*) from public.retainer where created_at >= v_since),
      'false_havens', (select count(*) from public.haven where official_area_id is not null)),
    'views', coalesce((select jsonb_object_agg(view, n) from (
                select view, count(*) as n from public.usage_view where at >= v_since group by view) v), '{}'));
end;
$$;
revoke execute on function public.usage_summary(integer) from public, anon;
grant execute on function public.usage_summary(integer) to authenticated, service_role;
