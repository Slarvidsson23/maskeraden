-- Säsong II, akt 2 (Tiondet) och säsong III (Sändebudet). En akt kan följa på en annan i samma säsong: den startar
-- när akten före är avgjord, i egen stad när kapitlet tar slut. Säsongen stänger först när alla akter är avgjorda.

alter table public.scenario add column follows text check (follows ~ '^[a-z0-9-]{3,60}$');

comment on column public.scenario.follows is
  'Slug på akten i samma krönika som måste vara avgjord innan den här startar. Null: startar med säsongen.';

-- Akter som väntar på en avgjord föregångare startar. Svarar med hur många som startade.
create or replace function public.scenario_follow_on(p_chronicle uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
  n integer := 0;
begin
  for s in select x.id from public.scenario x
             join public.season se on se.id = x.season_id and se.status = 'active'
             join public.scenario p on p.chronicle_id = x.chronicle_id and p.slug = x.follows
            where x.chronicle_id = p_chronicle and x.status = 'planned' and x.kind = 'main'
              and p.status in ('epilogue', 'archived')
            order by x.created_at loop
    perform public.scenario_set_status(s.id, 'active');
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.scenario_follow_on(uuid) from public, anon, authenticated;
grant execute on function public.scenario_follow_on(uuid) to service_role;

-- Furstens avgörande i egen stad (från 20261231120000_solo_avgor), och sedan nästa akt.
create or replace function public.solo_resolve_scenarios(p_character uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  s public.scenario;
  v_o public.scenario_outcome;
  n integer := 0;
begin
  if (select mode from public.chronicle where id = v_chronicle) is distinct from 'solo' then
    return 0;
  end if;
  for s in select * from public.scenario
            where chronicle_id = v_chronicle and kind = 'main' and status in ('active', 'resolution')
            order by created_at for update loop
    v_o := null;
    if s.end_proposal like 'outcome:%' then
      select * into v_o from public.scenario_outcome
       where scenario_id = s.id and key = substr(s.end_proposal, 9);
    elsif s.end_proposal is not null or s.chapters_run >= s.max_chapters then
      select * into v_o from public.scenario_outcome where scenario_id = s.id and key = s.fallback_outcome;
    end if;
    if v_o.id is not null then
      perform public.scenario_resolve(s.id, v_o.id, coalesce(nullif(v_o.description, ''), v_o.title), 'Fursten');
      update public.scenario set ended_at = now() where id = s.id;
      n := n + 1;
    elsif s.end_proposal is not null or s.chapters_run >= s.max_chapters then
      update public.scenario set status = 'epilogue', ended_at = now(), resolution_text = 'Frågan avgjordes aldrig.',
             end_proposal = null, updated_at = now()
       where id = s.id;
      n := n + 1;
    end if;
  end loop;
  perform public.scenario_follow_on(v_chronicle);
  return n;
end;
$$;
revoke execute on function public.solo_resolve_scenarios(uuid) from public, anon, authenticated;
grant execute on function public.solo_resolve_scenarios(uuid) to service_role;

-- Akterna i en krönika. Id:n följer krönikans prefix, som startdatan, så att mallen och äldre städer får samma.
create or replace function public.seed_later_acts(p_chronicle uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  p text := left(p_chronicle::text, 23) || '-';
  v_ii uuid := (p || '000000000802')::uuid;
  v_iii uuid := (p || '000000000803')::uuid;
  v_tiondet uuid := (p || '000000000742')::uuid;
  v_sandebudet uuid := (p || '000000000743')::uuid;
begin
  if not exists (select 1 from public.season where id = v_ii and chronicle_id = p_chronicle) then
    return false;
  end if;
  insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary,
                               max_chapters, season_id, follows, fallback_outcome)
  values (v_tiondet, p_chronicle, 'tiondet', 'Tiondet',
          'Hamnens nya arrendator betalar ett tionde till hovet, i pengar och i nätter då grinden står öppen. '
          'Seneschalen har alltid tagit upp det i sin bok. Nu vill fler göra det, och tiondet från 2009 fattas.',
          'Vem tar upp tiondet?', 'main', 'planned', true,
          'Arrendet är sålt. Nu ska tiondet tas upp, och fler än seneschalen vill hålla i boken.', 2, v_ii,
          'budgivningen', 'court')
  on conflict (id) do nothing;
  if exists (select 1 from public.season where id = v_iii and chronicle_id = p_chronicle) then
    insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public,
                                 public_summary, max_chapters, season_id, fallback_outcome)
    values (v_sandebudet, p_chronicle, 'sandebudet', 'Sändebudet',
            'Camarillan har skickat en arkont till Vinterhamn för att se om furstinnan håller staden. Filmen från kaj 4, '
            'hamnens arrende och tiondet ligger alla på hennes bord.',
            'Vem talar för Vinterhamn?', 'main', 'planned', true,
            'En arkont från Stockholm har kommit till Vinterhamn. Hon frågar vem som talar för staden.', 3, v_iii,
            'court')
    on conflict (id) do nothing;
  end if;

  insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public)
  select v_tiondet, 'skuld', 'Skulden', 6, 1, 1, true
  where exists (select 1 from public.scenario where id = v_tiondet)
  on conflict do nothing;
  insert into public.scenario_clock (scenario_id, key, label, steps, value, per_chapter, is_public)
  select v_sandebudet, 'talamod', 'Arkontens tålamod', 6, 1, 1, true
  where exists (select 1 from public.scenario where id = v_sandebudet)
  on conflict do nothing;

  insert into public.scenario_outcome (scenario_id, key, title, description, effects)
  select v_tiondet, v.key, v.title, v.description, v.effects::jsonb
    from (values
      ('court', 'Seneschalen behåller boken', 'Carl Holm tar upp tiondet, som han alltid har gjort.',
       '[{"type": "news", "text": "Hamnens arrendator har betalat sitt första tionde. Hovet tackar."}]'),
      ('player', 'En av natten tar upp tiondet', 'En spelare blir tiondets fogde och för boken.',
       '[{"type": "news", "text": "Hovet har en ny fogde för hamnens tionde. Seneschalen har inte kommenterat."}]'),
      ('hamnen', 'Tiondet går tillbaka till hamnen', 'Tiondet betalar ersättningen från 2009 innan hovet får något.',
       '[{"type": "news", "text": "Facket vid kaj 4 meddelar att ersättningen från 2009 ska betalas ut. Ingen vet varifrån pengarna kommer."}]')
    ) v (key, title, description, effects)
   where exists (select 1 from public.scenario where id = v_tiondet)
  on conflict do nothing;
  insert into public.scenario_outcome (scenario_id, key, title, description, effects)
  select v_sandebudet, v.key, v.title, v.description, v.effects::jsonb
    from (values
      ('court', 'Furstinnan talar för staden', 'Agnes Wrede svarar arkonten själv, och arkonten reser.',
       '[{"type": "news", "text": "Arkonten från Stockholm har rest. Furstinnan sitter kvar i trappan."}]'),
      ('player', 'En av natten talar för staden', 'En spelare talar för Vinterhamn inför arkonten.',
       '[{"type": "news", "text": "Arkonten reser med ett namn i sin bok som inte är furstinnans."}]'),
      ('arkonten', 'Arkonten tar staden', 'Camarillan sätter en egen förvaltare över Vinterhamn tills vidare.',
       '[{"type": "news", "text": "Camarillan har satt en förvaltare över Vinterhamn. Furstinnan har inte synts i trapphallen."}]')
    ) v (key, title, description, effects)
   where exists (select 1 from public.scenario where id = v_sandebudet)
  on conflict do nothing;

  insert into public.scenario_hook (id, scenario_id, phase, target_kind, target_value, from_label, body, legacy_when)
  select (p || v.n)::uuid, v.scenario, 1, 'all', '', v.who, v.body, v.legacy
    from (values
      ('000000000756', v_tiondet, 'Carl Holm',
       'Hamnens första tionde ska tas upp före kapitlets slut. Den som har frågor om boken kan ställa dem till mig.', null),
      ('000000000757', v_tiondet, 'Marit Berg',
       'Ersättningen från 2009 är fortfarande inte betald. Nu har hamnen en ny ägare och hovet ett nytt tionde. Räkna själv.',
       null),
      ('000000000758', v_tiondet, 'Tove Svarte',
       'Tiondet är pengar, och pengar är Ventrues sak vem som än gick i borgen. Kom till Elysium före torsdag.', null),
      ('000000000759', v_sandebudet, 'Hovets härold',
       'En arkont från Stockholm har kommit till Vinterhamn på Camarillans uppdrag. Hon tar emot i Elysium.', null),
      ('000000000760', v_sandebudet, 'Ruth',
       'Arkonten har frågat efter filmen från kaj 4. Hon har inte frågat efter mig. Det gör hon nog snart.', null),
      ('000000000761', v_sandebudet, 'Carl Holm',
       'Arkonten har bett att få se boken över tiondet. Jag har visat henne den. Den andra har jag inte visat någon.',
       'tiondet:court'),
      ('000000000762', v_sandebudet, 'Marit Berg',
       'Ersättningen kom. Nu frågar en kvinna från Stockholm vem som betalade den. Jag sa att jag inte vet. Det är sant.',
       'tiondet:hamnen'),
      ('000000000763', v_sandebudet, 'Carl Holm',
       'Arkonten vill tala med fogden över tiondet. Det är du, om jag minns rätt. Jag brukar göra det.', 'tiondet:player')
    ) v (n, scenario, who, body, legacy)
   where exists (select 1 from public.scenario where id = v.scenario)
  on conflict do nothing;
  return true;
end;
$$;
revoke execute on function public.seed_later_acts(uuid) from public, anon, authenticated;

-- En ny säsong startar bara sina första akter (från 20261209100000_staden_svarar).
create or replace function public.close_season(p_chronicle uuid, p_epilogue text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_season public.season;
  v_next public.season;
  v_o public.scenario_outcome;
  s record;
  r record;
  v_event bigint;
  v_fallback integer := 0;
  v_started integer := 0;
begin
  select * into v_season from public.season where chronicle_id = p_chronicle and status = 'active' for update;
  if v_season.id is null or length(trim(coalesce(p_epilogue, ''))) < 3 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  for s in select * from public.scenario where season_id = v_season.id and status in ('active', 'resolution')
            order by created_at loop
    select * into v_o from public.scenario_outcome where scenario_id = s.id and key = s.fallback_outcome;
    if v_o.id is not null then
      perform public.scenario_resolve(s.id, v_o.id, coalesce(nullif(v_o.description, ''), v_o.title), 'Staden');
      v_fallback := v_fallback + 1;
    else
      update public.scenario set status = 'epilogue', resolution_text = 'Frågan avgjordes aldrig.', end_proposal = null,
             updated_at = now()
       where id = s.id;
    end if;
  end loop;

  update public.season set status = 'closed', ended_at = now(), epilogue = trim(p_epilogue),
         legacy = public.season_legacy(v_season.id)
   where id = v_season.id;

  v_event := public.new_event(p_chronicle, 'season.closed', 'season', v_season.id,
                              jsonb_build_object('number', v_season.number), jsonb_build_object('system', 'season'));
  for r in select c.id from public.character c
            where c.chronicle_id = p_chronicle and c.status = 'active' and not c.is_npc loop
    perform public.emit(v_event, r.id, null, 'season.closed',
                        jsonb_build_object('number', v_season.number, 'title', v_season.title, 'epilogue', trim(p_epilogue),
                                           'mine', coalesce((select jsonb_agg(distinct sc2.title)
                                                               from public.scenario_contribution sc
                                                               join public.scenario sc2 on sc2.id = sc.scenario_id
                                                              where sc.character_id = r.id and sc2.season_id = v_season.id),
                                                            '[]')),
                        '{}', 'notice');
  end loop;

  select * into v_next from public.season
   where chronicle_id = p_chronicle and status = 'planned' and number = v_season.number + 1 for update;
  if v_next.id is not null then
    update public.season set status = 'active', started_at = now() where id = v_next.id;
    v_event := public.new_event(p_chronicle, 'season.opened', 'season', v_next.id,
                                jsonb_build_object('number', v_next.number), jsonb_build_object('system', 'season'));
    for r in select c.id from public.character c
              where c.chronicle_id = p_chronicle and c.status = 'active' and not c.is_npc loop
      perform public.emit(v_event, r.id, null, 'season.opened',
                          jsonb_build_object('number', v_next.number, 'title', v_next.title, 'summary', v_next.public_summary),
                          '{}', 'feed');
    end loop;
    for s in select id from public.scenario where season_id = v_next.id and status = 'planned' and kind = 'main'
                                            and follows is null
              order by created_at loop
      perform public.scenario_set_status(s.id, 'active');
      v_started := v_started + 1;
    end loop;
  end if;
  return jsonb_build_object('closed', v_season.number, 'opened', v_next.number, 'fallback', v_fallback,
                            'started', v_started);
end;
$$;

-- Alla städer som redan finns.
select public.seed_later_acts(c.id) from public.chronicle c;

-- En stad som redan har avgjort budgivningen startar tiondet direkt.
select public.scenario_follow_on(c.id) from public.chronicle c where c.mode = 'solo';
