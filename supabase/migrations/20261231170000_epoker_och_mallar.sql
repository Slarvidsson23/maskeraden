-- Epoker, regelprofiler och mallar med namn (G2 i utvecklingsplanen för Giovannikrönikan).
--
-- En krönika får en epok. Epoken bestämmer vilka moduler som finns (telefonen, tidningen, valutan, rörelserna, hovet,
-- jakten, kalendern) och vilka förmågor rollformuläret har (förmågekatalogen står i regelmotorn, epok.ts). Varje
-- krönika får en regelprofil som börjar som epokens moduler; profilen bär bara krönikans egna ändringar ovanpå.
--
-- Mallarna får namn i stället för id = 1. Vinterhamn är startdatan som förut; nya mallar (karpaterna-1444) står i
-- supabase/templates och sparas av driftflödet. Varje mall har ett eget id-prefix, så att två mallar aldrig delar id.
--
-- Vinterhamn ändras inte: alla befintliga krönikor får epoken nutid, och nutid har alla moduler på.

-- Epokerna. Modulerna ska vara desamma som ERAS i packages/rules-engine/src/epok.ts (testet epok.test.ts läser
-- den här filen och jämför).
create table public.era (
  slug text primary key,
  name text not null,
  year integer not null,
  default_modules jsonb not null check (jsonb_typeof(default_modules) = 'object')
);
alter table public.era enable row level security;
revoke all on public.era from anon, authenticated;

insert into public.era (slug, name, year, default_modules) values
  ('nutid', 'Nutid', 2026,
   '{"phone": true, "news": "tidning", "currency": "K", "businesses": true, "court": true, "hunting": true, "calendar": "veckor"}'),
  ('1444', 'Senmedeltid', 1444,
   '{"phone": false, "news": "skvaller", "currency": "dukater", "businesses": false, "court": false, "hunting": true, "calendar": "akter"}'),
  ('1666', 'Tidigmodern tid', 1666,
   '{"phone": false, "news": "pamfletter", "currency": "pund", "businesses": false, "court": true, "hunting": true, "calendar": "akter"}')
on conflict (slug) do nothing;

alter table public.chronicle add column era text not null default 'nutid' references public.era (slug);

-- Regelprofilen: en per krönika. modules bär bara det som skiljer krönikan från epoken.
create table public.rule_profile (
  chronicle_id uuid primary key references public.chronicle (id) on delete cascade,
  modules jsonb not null default '{}' check (jsonb_typeof(modules) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.rule_profile enable row level security;
revoke all on public.rule_profile from anon, authenticated;

insert into public.rule_profile (chronicle_id) select id from public.chronicle on conflict do nothing;

-- Varje ny krönika får en profil, vare sig startdatan eller build_world skapar den.
create or replace function public.chronicle_rule_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.rule_profile (chronicle_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.chronicle_rule_profile() from public, anon, authenticated;
create trigger chronicle_rule_profile after insert on public.chronicle
  for each row execute function public.chronicle_rule_profile();

-- Krönikans moduler: epokens med profilens ändringar ovanpå. För spelservern.
create or replace function public.chronicle_modules(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select e.default_modules || coalesce(rp.modules, '{}')
    from public.chronicle ch
    join public.era e on e.slug = ch.era
    left join public.rule_profile rp on rp.chronicle_id = ch.id
   where ch.id = p_chronicle;
$$;
revoke execute on function public.chronicle_modules(uuid) from public, anon, authenticated;
grant execute on function public.chronicle_modules(uuid) to service_role;

-- Läsväg för spelaren: epoken och modulerna i den egna rollpersonens krönika. Inga id:n lämnar funktionen.
create or replace function public.my_rule_profile(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('era', ch.era, 'eraName', e.name, 'year', e.year,
                            'modules', e.default_modules || coalesce(rp.modules, '{}'))
    from public.character c
    join public.chronicle ch on ch.id = c.chronicle_id
    join public.era e on e.slug = ch.era
    left join public.rule_profile rp on rp.chronicle_id = ch.id
   where c.id = p_character and public.owns_character(p_character);
$$;
revoke execute on function public.my_rule_profile(uuid) from public, anon;
grant execute on function public.my_rule_profile(uuid) to authenticated, service_role;

-- Mallar med namn. Den gamla raden (id = 1) är Vinterhamn.
alter table public.world_template
  add column slug text,
  add column era text references public.era (slug),
  add column id_prefix text;
update public.world_template set slug = 'vinterhamn', era = 'nutid', id_prefix = '01938000-0000-7000-8000-';
alter table public.world_template drop column id;
alter table public.world_template
  alter column slug set not null,
  alter column era set not null,
  alter column id_prefix set not null,
  add primary key (slug),
  add constraint world_template_slug_form check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint world_template_prefix_form
    check (id_prefix ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-$'),
  add constraint world_template_prefix_unique unique (id_prefix);

-- Bygg en ny krönika ur en mall. Mallens id-prefix byts mot ett nytt, och mallens namn (krönikans slug i mallen)
-- mot ett nytt slug. Krönikans id är alltid prefixet följt av 000000000001.
drop function public.build_world();
create or replace function public.build_world(p_template text default 'vinterhamn')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tpl public.world_template;
  v_new uuid := public.uuid_v7();
  v_prefix text := left(v_new::text, 23);
  v_slug text;
  v_sql text;
  v_chronicle uuid;
begin
  select * into v_tpl from public.world_template where slug = p_template;
  if v_tpl.script is null then
    raise exception 'NO_TEMPLATE' using errcode = 'P0001';
  end if;
  v_slug := v_tpl.slug || '-' || left(md5(v_new::text), 10);
  v_sql := replace(v_tpl.script, v_tpl.id_prefix, v_prefix || '-');
  v_sql := replace(v_sql, quote_literal(v_tpl.slug), quote_literal(v_slug));
  execute v_sql;
  v_chronicle := (v_prefix || '-000000000001')::uuid;
  if not exists (select 1 from public.chronicle where id = v_chronicle and slug = v_slug) then
    raise exception 'WORLD_FAILED' using errcode = 'P0001';
  end if;
  -- Mallens epok gäller, också om mallens skript inte sätter den.
  -- Den nya krönikan har sin egen tid: nätterna tar slut när spelaren går till vila, och kapitlen när
  -- berättelsen eller nätterna säger det.
  update public.chronicle set mode = 'solo', solo_date = public.game_date(), era = v_tpl.era where id = v_chronicle;
  update public.chapter set starts_at = now(), ends_at = 'infinity'
   where chronicle_id = v_chronicle and number = 1;
  return v_chronicle;
end;
$$;
revoke execute on function public.build_world(text) from public, anon, authenticated;
grant execute on function public.build_world(text) to service_role;

-- Var en ny rollperson hamnar: en egen krönika ur mallen i enspelarläget, annars den delade staden. Utan angiven
-- mall: Vinterhamn, som förut.
drop function public.chronicle_for_new_character();
create or replace function public.chronicle_for_new_character(p_template text default 'vinterhamn')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shared public.chronicle;
begin
  select * into v_shared from public.chronicle where slug = 'vinterhamn';
  if v_shared.mode = 'solo' and exists (select 1 from public.world_template where slug = p_template) then
    return public.build_world(p_template);
  end if;
  return v_shared.id;
end;
$$;
revoke execute on function public.chronicle_for_new_character(text) from public, anon, authenticated;
grant execute on function public.chronicle_for_new_character(text) to service_role;
