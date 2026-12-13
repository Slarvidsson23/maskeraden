-- Mellanspelet och kopian av rollen (G8 i utvecklingsplanen för Giovannikrönikan).
--
-- När en del är slut går rollen vidare till nästa del som en ny rad i en ny krönika. Den gamla raden pensioneras och
-- lämnas annars orörd, så att hennes observationer finns kvar precis som de var. Den nya raden pekar bakåt med
-- previous_character_id och läser arvet därifrån.
--
-- carry_character: kopierar rollen till en ny krönika med det rollformulär mellanspelet räknat fram, flyttar med
--   föremål (slitna av åren) och avkomma, och pensionerar den gamla raden. Bara spelservern anropar den.
-- legacy_for: läser nu i första hand arvet från rollens egna föregångare. Har kontot spelat del I två gånger är det
--   den del I som rollen själv spelade som gäller, inte den senaste.
-- my_part_done: den högsta del rollen har spelat till slut. Startsidan visar då "Fortsätt till del II".

create or replace function public.carry_character(
  p_old uuid, p_chronicle uuid, p_sheet jsonb, p_age_tier text, p_languages text[], p_years integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.character;
  v_sheet public.character_sheet;
  v_persona public.persona;
  v_new uuid;
begin
  select * into v_old from public.character where id = p_old for update;
  if v_old.id is null or v_old.status <> 'active' or v_old.kind <> 'vampire' or v_old.is_npc then
    raise exception 'CARRY_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.character where previous_character_id = p_old) then
    raise exception 'ALREADY_CARRIED' using errcode = 'P0001';
  end if;
  if p_age_tier not in ('fledgling', 'neonate', 'ancilla', 'elder') then
    raise exception 'BAD_AGE_TIER' using errcode = 'P0001';
  end if;
  select * into v_sheet from public.character_sheet where character_id = p_old;
  select * into v_persona from public.persona where character_id = p_old and is_primary order by created_at limit 1;

  -- Den gamla raden pensioneras först, så att den nya ryms inom spelets tre omgångar.
  update public.character set status = 'retired', updated_at = now() where id = p_old;

  v_new := public.create_character(v_old.account_id, p_chronicle, jsonb_build_object(
    'clan', v_old.true_clan,
    'concept', v_old.concept,
    'content_limits', v_old.content_limits,
    'attributes', p_sheet -> 'attributes',
    'abilities', p_sheet -> 'abilities',
    'disciplines', p_sheet -> 'disciplines',
    'backgrounds', p_sheet -> 'backgrounds',
    'virtues', p_sheet -> 'virtues',
    'specialties', v_sheet.specialties,
    'nature', v_sheet.nature,
    'demeanor', v_sheet.demeanor,
    'derived', jsonb_build_object(
      'generation', v_old.true_generation,
      'humanity', (p_sheet ->> 'humanity')::int,
      'willpower', (p_sheet ->> 'willpower')::int,
      'bloodStart', 5
    ),
    'persona', jsonb_build_object('name', v_persona.display_name, 'short_desc', v_persona.short_desc)
  ));

  update public.character
     set true_sect = v_old.true_sect,
         age_tier = p_age_tier,
         consequence_level = v_old.consequence_level,
         gender = v_old.gender,
         languages = p_languages,
         literate = v_old.literate,
         estate = v_old.estate,
         sire_label = v_old.sire_label,
         convictions = v_old.convictions,
         origin = v_old.origin,
         disciplines_locked = false,
         previous_character_id = p_old
   where id = v_new;
  -- Merits och Flaws följer med som de beslutades.
  update public.character_sheet set merits = v_sheet.merits, flaws = v_sheet.flaws, xp_unspent = v_sheet.xp_unspent
   where character_id = v_new;
  update public.persona set epithet = v_persona.epithet where character_id = v_new and is_primary;

  -- Föremålen vilar och slits: en punkt per sekel. Det som redan är förstört följer inte med.
  insert into public.item (chronicle_id, key, name, description, state, wear, holder_character_id)
  select p_chronicle, i.key, i.name, i.description,
         case when least(10, i.wear + p_years / 100) >= 10 then 'destroyed' else 'dormant' end,
         least(10, i.wear + p_years / 100), v_new
    from public.item i
   where i.holder_character_id = p_old and i.state <> 'destroyed'
  on conflict (chronicle_id, key) do nothing;

  insert into public.progeny (character_id, name, clan, fate, note)
  select v_new, p.name, p.clan, p.fate, p.note from public.progeny p where p.character_id = p_old
  on conflict do nothing;

  return v_new;
end;
$$;
revoke execute on function public.carry_character(uuid, uuid, jsonb, text, text[], integer)
  from public, anon, authenticated;
grant execute on function public.carry_character(uuid, uuid, jsonb, text, text[], integer) to service_role;

-- Arvet en rollperson läser. För varje del: i första hand nycklarna från rollens egna föregångare, annars de
-- förseglade nycklarna från kontots senast avslutade försök. Plus rollens egna nycklar.
create or replace function public.legacy_for(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with recursive me as (select id, account_id, previous_character_id from public.character where id = p_character),
  ancestors as (
    select c.id, c.previous_character_id, 1 as depth
      from public.character c join me on c.id = me.previous_character_id
    union all
    select c.id, c.previous_character_id, a.depth + 1
      from public.character c join ancestors a on c.id = a.previous_character_id
     where a.depth < 10
  ),
  own_parts as (
    select distinct on (substring(lk.key from '^giovanni-[1-4]')) substring(lk.key from '^giovanni-[1-4]') as part,
           lk.character_id
      from public.legacy_key lk join ancestors a on a.id = lk.character_id
     where lk.sealed_at is not null
     order by substring(lk.key from '^giovanni-[1-4]'), lk.sealed_at desc, lk.id desc
  ),
  latest as (
    select distinct on (substring(lk.key from '^giovanni-[1-4]')) substring(lk.key from '^giovanni-[1-4]') as part,
           lk.character_id
      from public.legacy_key lk, me
     where lk.account_id = me.account_id and lk.sealed_at is not null and lk.character_id <> me.id
       and substring(lk.key from '^giovanni-[1-4]') not in (select part from own_parts)
     order by substring(lk.key from '^giovanni-[1-4]'), lk.sealed_at desc, lk.id desc
  ),
  chosen as (select * from own_parts union all select * from latest)
  select coalesce(jsonb_agg(distinct k.key), '[]')
    from (select lk.key from public.legacy_key lk join chosen c on c.character_id = lk.character_id
           where lk.sealed_at is not null and substring(lk.key from '^giovanni-[1-4]') = c.part
          union all
          select lk.key from public.legacy_key lk, me where lk.character_id = me.id) k;
$$;
revoke execute on function public.legacy_for(uuid) from public, anon, authenticated;
grant execute on function public.legacy_for(uuid) to service_role;

-- Den högsta del rollen själv har spelat till slut (0 om ingen). Läser bara rollens egna förseglade nycklar.
create or replace function public.my_part_done(p_character uuid)
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then
    coalesce((select max(substring(lk.key from '^giovanni-([1-4]):')::smallint)
                from public.legacy_key lk
               where lk.character_id = p_character and lk.sealed_at is not null
                 and lk.key ~ '^giovanni-[1-4]:del-[iv]+-slut$'), 0)
  else 0 end::smallint;
$$;
revoke execute on function public.my_part_done(uuid) from public, anon;
grant execute on function public.my_part_done(uuid) to authenticated, service_role;
