-- Startsidan (granskningen 13 december): en spelomgång i Giovannikrönikan som har spelat den senaste spelbara
-- delen till slut är färdig. Den visas kvar på startsidan men räknas inte mot gränsen på tre pågående omgångar.
-- Den senaste spelbara delen är del III. När del IV kommer höjs siffran här, och omgångar som slutade med del III
-- blir pågående igen, med mellanspelet som nästa steg.

create or replace function public.round_open(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.legacy_key lk
     where lk.character_id = p_character and lk.sealed_at is not null
       and lk.key ~ '^giovanni-[1-4]:del-[iv]+-slut$'
       and substring(lk.key from '^giovanni-([1-4]):')::int >= 3
  );
$$;
revoke execute on function public.round_open(uuid) from public, anon, authenticated;
grant execute on function public.round_open(uuid) to service_role;

create or replace function public.create_character(p_account uuid, p_chronicle uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char uuid;
  v_app uuid;
  v_persona uuid;
  v_event bigint;
  v_acc public.account;
begin
  select * into v_acc from public.account where id = p_account for update;
  if v_acc.id is null or v_acc.adult_confirmed_at is null or v_acc.signum is null then
    raise exception 'ONBOARDING_REQUIRED' using errcode = 'P0001';
  end if;
  -- Högst tre pågående spelomgångar per spel (Vinterhamn eller Giovannikrönikan), räknat på krönikornas epok.
  -- En spelomgång som har spelat den senaste delen till slut räknas inte (provspelet 13 december).
  if (select count(*) from public.character c
       where c.account_id = p_account and c.status in ('draft', 'pending', 'active', 'torpor')
         and public.game_of(c.chronicle_id) = public.game_of(p_chronicle)
         and public.round_open(c.id)) >= 3 then
    raise exception 'CHARACTER_LIMIT' using errcode = 'P0001';
  end if;

  insert into public.character (chronicle_id, account_id, kind, status, true_clan, true_sect, true_generation,
                                age_tier, consequence_level, content_limits, concept)
  values (p_chronicle, p_account, 'vampire', 'active', p_data ->> 'clan', 'camarilla',
          (p_data -> 'derived' ->> 'generation')::smallint, 'fledgling',
          1, -- nykomlingsskydd: konsekvensnivå 1 de två första kapitlen
          coalesce(p_data -> 'content_limits', '{}'), p_data ->> 'concept')
  returning id into v_char;

  insert into public.character_sheet (character_id, attributes, abilities, specialties, disciplines, backgrounds,
                                      virtues, humanity, willpower_perm, willpower_cur, blood_cur, nature, demeanor,
                                      merits, flaws)
  values (v_char, p_data -> 'attributes', coalesce(p_data -> 'abilities', '{}'), coalesce(p_data -> 'specialties', '{}'),
          coalesce(p_data -> 'disciplines', '{}'), coalesce(p_data -> 'backgrounds', '{}'), p_data -> 'virtues',
          (p_data -> 'derived' ->> 'humanity')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'willpower')::smallint,
          (p_data -> 'derived' ->> 'bloodStart')::smallint,
          p_data ->> 'nature', p_data ->> 'demeanor',
          -- Varje Merit och Flaw sparas med spelledarens beslut: null = väntar, true = godkänd.
          coalesce((select jsonb_agg(jsonb_build_object('id', x, 'approved',
                      case when p_data -> 'st_required' ? x then null else true end))
                    from jsonb_array_elements_text(coalesce(p_data -> 'merits', '[]')) x), '[]'),
          coalesce((select jsonb_agg(jsonb_build_object('id', x, 'approved',
                      case when p_data -> 'st_required' ? x then null else true end))
                    from jsonb_array_elements_text(coalesce(p_data -> 'flaws', '[]')) x), '[]'));

  insert into public.appearance (character_id, description, kind)
  values (v_char, coalesce(p_data -> 'persona' ->> 'appearance', ''), 'base')
  returning id into v_app;

  insert into public.persona (character_id, display_name, short_desc, appearance_id, is_primary, claimed_clan)
  values (v_char, p_data -> 'persona' ->> 'name', coalesce(p_data -> 'persona' ->> 'short_desc', ''), v_app, true,
          p_data ->> 'clan')
  returning id into v_persona;

  v_event := public.new_event(p_chronicle, 'character.created', 'character', v_char,
                              jsonb_build_object('clan', p_data ->> 'clan'), jsonb_build_object('accountId', p_account));
  perform public.emit(v_event, v_char, null, 'character.created',
                      jsonb_build_object('name', p_data -> 'persona' ->> 'name'), array[v_persona], 'feed');
  return v_char;
end;
$$;
revoke execute on function public.create_character(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.create_character(uuid, uuid, jsonb) to service_role;
