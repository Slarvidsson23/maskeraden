-- Stödets marknad (efter New York by Night): ett ledigt ämbete blir ett lopp. Bifigurerna stöder den som betalar,
-- och stödet går att köpa över till ett högre pris. Varje stöd är en tjänst rollen blir skyldig. Alva Hed är
-- kandidat från början, med seneschalens stöd. Den som vill bli härold, eller bara vill bestämma vem som blir det,
-- köper sig fram. Att söka stöd syns: Uppmärksamheten stiger.
--
-- Synlighet: loppet läses bara genom race_view. Kandidaterna visas med det namn betraktaren känner dem under, och
-- bara stödet från bifigurer betraktaren har mött. Vilka tjänster andra har betalat syns aldrig, bara nivån.

alter table public.office drop constraint if exists office_kind_check;
alter table public.office add constraint office_kind_check
  check (kind in ('prince', 'seneschal', 'primogen', 'harpy', 'sheriff', 'keeper', 'herald'));

create table public.office_race (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  slug text not null,
  office_kind text not null,
  title text not null,
  -- En bifigur som är kandidat, och hennes egen tyngd.
  npc_candidate text,
  npc_weight smallint not null default 1,
  closes_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'decided')),
  winner_character_id uuid references public.character (id),
  winner_label text,
  decided_at timestamptz,
  unique (chronicle_id, slug)
);

create table public.race_candidate (
  race_id uuid not null references public.office_race (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id),
  declared_at timestamptz not null default now(),
  primary key (race_id, character_id)
);

-- En bifigurs stöd i ett lopp. Null som kandidat betyder bifigurkandidaten.
create table public.race_pledge (
  race_id uuid not null references public.office_race (id) on delete cascade,
  npc text not null,
  candidate_character_id uuid references public.character (id) on delete set null,
  level smallint not null check (level between 1 and 3),
  pledged_at timestamptz not null default now(),
  primary key (race_id, npc)
);

alter table public.office_race enable row level security;
alter table public.race_candidate enable row level security;
alter table public.race_pledge enable row level security;
revoke all on public.office_race, public.race_candidate, public.race_pledge from anon, authenticated;

-- =====================================================================
-- Bifigurernas pris
-- =====================================================================

-- Får rollen alls be den här bifiguren om stöd? Svarar med null om ja, annars med skälet.
create or replace function public.pledge_blocked(p_character uuid, p_race uuid, p_npc text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_npc uuid;
  v_attitude integer;
  v_marks text[];
begin
  select chronicle_id into v_chronicle from public.office_race where id = p_race;
  select n.id into v_npc from public.npc n where n.chronicle_id = v_chronicle and n.slug = p_npc;
  select m.attitude, m.marks into v_attitude, v_marks from public.npc_memory m
   where m.npc_id = v_npc and m.character_id = p_character;
  if v_attitude is null then
    return 'Du har inte mött hen.';
  end if;
  case p_npc
    when 'tove-svarte' then
      if not ('står i boken' = any (v_marks)) then
        return 'Tove stöder bara den som står i hennes bok.';
      end if;
    when 'ruth' then
      if not exists (select 1 from public.knowledge_item k where k.character_id = p_character
                       and k.key in ('kap.gra-rocken-holm', 'kaj4.ruth-erkanner', 'fe.gra-rocken-samtalet')) then
        return 'Ruth stöder den som vet något om mannen i grå rock.';
      end if;
    when 'carl-holm' then
      if v_attitude < 0 then
        return 'Seneschalen har inte glömt hur du bemötte honom.';
      end if;
    when 'nadja' then
      if exists (select 1 from public.race_pledge p where p.race_id = p_race and p.npc = 'ruth'
                   and p.candidate_character_id = p_character) then
        return 'Nadja stöder inte sheriffens kandidat.';
      end if;
    else
      return 'Hen tar inte ställning.';
  end case;
  return null;
end;
$$;

-- =====================================================================
-- Kandidatur och stöd
-- =====================================================================

create or replace function public.race_declare(p_character uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.office_race;
  v_ch public.character;
begin
  select * into v_ch from public.character where id = p_character;
  select * into r from public.office_race where chronicle_id = v_ch.chronicle_id and slug = p_slug;
  if r.id is null or r.status <> 'open' or r.closes_at < now() then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_ch.court_standing <> 'recognized' then
    raise exception 'NOT_RECOGNIZED' using errcode = 'P0001';
  end if;
  insert into public.race_candidate (race_id, character_id, persona_id)
  values (r.id, p_character, (select id from public.persona where character_id = p_character and is_primary))
  on conflict do nothing;
  if found then
    perform public.empire_bump(p_character, 1);
  end if;
  return jsonb_build_object('result', 'declared');
end;
$$;

-- Köp en bifigurs stöd åt en kandidat (dig själv eller en annan). Priset är en tjänst, en nivå över den förra.
create or replace function public.race_pledge(p_character uuid, p_slug text, p_npc text, p_candidate_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.office_race;
  v_ch public.character;
  p public.race_pledge;
  v_level integer;
  v_blocked text;
  v_npc_persona uuid;
  v_npc_character uuid;
  v_event bigint;
  p_candidate uuid;
begin
  select * into v_ch from public.character where id = p_character;
  select * into r from public.office_race where chronicle_id = v_ch.chronicle_id and slug = p_slug for update;
  if r.id is null or r.status <> 'open' or r.closes_at < now() then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  -- Kandidaten anges med nyckeln ur race_view: 'npc' för bifigurkandidaten, annars en nyckel som inte avslöjar
  -- vilken rollperson som står bakom kandidaten.
  if p_candidate_key <> 'npc' then
    select c.character_id into p_candidate from public.race_candidate c
     where c.race_id = r.id and md5(r.id::text || c.character_id::text) = p_candidate_key;
    if p_candidate is null then
      raise exception 'NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;
  v_blocked := public.pledge_blocked(p_character, r.id, p_npc);
  if v_blocked is not null then
    raise exception 'PLEDGE_BLOCKED' using errcode = 'P0001', detail = v_blocked;
  end if;
  select * into p from public.race_pledge where race_id = r.id and npc = p_npc for update;
  if p.npc is not null and p.candidate_character_id is not distinct from p_candidate then
    raise exception 'ALREADY_PLEDGED' using errcode = 'P0001';
  end if;
  v_level := coalesce(p.level, 0) + 1;
  if v_level > 3 then
    raise exception 'PLEDGE_MAXED' using errcode = 'P0001';
  end if;
  select pe.id, pe.character_id into v_npc_persona, v_npc_character
    from public.npc n join public.persona pe on pe.id = n.persona_id
   where n.chronicle_id = r.chronicle_id and n.slug = p_npc;
  if v_npc_character is not null then
    insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                             debtor_persona_id, level, terms, proposed_by, status, secret, history)
    values (r.chronicle_id, v_npc_character, v_npc_persona, p_character, public.active_persona(p_character),
            (array['trivial', 'minor', 'major'])[v_level],
            'Stöd i valet till ' || lower(r.title) || '.', 'creditor', 'active', true,
            jsonb_build_array(jsonb_build_object('at', now(), 'what', 'Priset för stöd i ' || r.title)));
  end if;
  insert into public.race_pledge (race_id, npc, candidate_character_id, level)
  values (r.id, p_npc, p_candidate, v_level)
  on conflict (race_id, npc) do update
    set candidate_character_id = excluded.candidate_character_id, level = excluded.level, pledged_at = now();
  perform public.empire_bump(p_character, 1);
  -- Den som tappade stödet får veta det, inte av vem.
  if p.npc is not null and p.candidate_character_id is not null then
    v_event := public.new_event(r.chronicle_id, 'race.pledge_lost', 'office_race', r.id, '{}',
                                jsonb_build_object('system', 'court'));
    perform public.emit(v_event, p.candidate_character_id, null, 'race.pledge_lost',
                        jsonb_build_object('npc', p_npc, 'title', r.title), '{}', 'notice');
  end if;
  return jsonb_build_object('result', 'pledged', 'level', v_level);
end;
$$;

-- =====================================================================
-- Avgörandet
-- =====================================================================

-- Räknar rösterna när loppet har stängt. Varje bifigur är en röst, bifigurkandidaten har sin egen tyngd.
-- Fursten litar inte på en kandidat som både seneschalen och sheriffen stöder: den förlorar en röst.
-- Lika går till bifigurkandidaten.
create or replace function public.resolve_office_races(p_chronicle uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.office_race;
  v_best uuid;
  v_best_votes integer;
  v_npc_votes integer;
  c record;
  v_votes integer;
  v_office uuid;
  v_winner_char uuid;
  v_winner_persona uuid;
  v_event bigint;
  v_n integer := 0;
begin
  for r in select * from public.office_race
            where chronicle_id = p_chronicle and status = 'open' and closes_at <= now() for update loop
    v_npc_votes := r.npc_weight
      + (select count(*) from public.race_pledge p where p.race_id = r.id and p.candidate_character_id is null)
      - case when (select count(*) from public.race_pledge p where p.race_id = r.id
                     and p.npc in ('carl-holm', 'ruth') and p.candidate_character_id is null) = 2 then 1 else 0 end;
    v_best := null;
    v_best_votes := v_npc_votes;
    for c in select rc.character_id, rc.persona_id from public.race_candidate rc where rc.race_id = r.id
              order by rc.declared_at loop
      v_votes := (select count(*) from public.race_pledge p where p.race_id = r.id
                    and p.candidate_character_id = c.character_id)
        - case when (select count(*) from public.race_pledge p where p.race_id = r.id
                       and p.npc in ('carl-holm', 'ruth') and p.candidate_character_id = c.character_id) = 2
               then 1 else 0 end;
      if v_votes > v_best_votes then
        v_best := c.character_id;
        v_best_votes := v_votes;
      end if;
    end loop;

    if v_best is not null then
      v_winner_char := v_best;
      select persona_id into v_winner_persona from public.race_candidate where race_id = r.id and character_id = v_best;
    else
      select pe.character_id, pe.id into v_winner_char, v_winner_persona
        from public.npc n join public.persona pe on pe.id = n.persona_id
       where n.chronicle_id = r.chronicle_id and n.slug = r.npc_candidate;
    end if;
    update public.office_race
       set status = 'decided', decided_at = now(), winner_character_id = v_winner_char,
           winner_label = case when v_best is null then (select name from public.npc n
                                                          where n.chronicle_id = r.chronicle_id
                                                            and n.slug = r.npc_candidate) end
     where id = r.id;

    select id into v_office from public.office where chronicle_id = r.chronicle_id and kind = r.office_kind;
    if v_office is not null and v_winner_char is not null then
      update public.mandate set revoked_at = now() where office_id = v_office and revoked_at is null;
      insert into public.mandate (office_id, holder_character_id, holder_persona_id)
      values (v_office, v_winner_char, v_winner_persona);
    end if;

    v_event := public.new_event(r.chronicle_id, 'race.decided', 'office_race', r.id, '{}',
                                jsonb_build_object('system', 'court'));
    for c in select rc.character_id from public.race_candidate rc where rc.race_id = r.id loop
      perform public.emit(v_event, c.character_id, null,
                          case when c.character_id = v_best then 'race.won' else 'race.lost' end,
                          jsonb_build_object('title', r.title, 'winner', v_winner_persona), array[v_winner_persona],
                          'notice');
    end loop;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

create or replace function public.races_on_settlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.resolve_office_races((select chronicle_id from public.chapter where id = new.chapter_id));
  return new;
end;
$$;
create trigger economy_settlement_races after insert on public.economy_settlement
  for each row execute function public.races_on_settlement();

-- =====================================================================
-- Läsning
-- =====================================================================

create or replace function public.race_view(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', r.slug, 'title', r.title, 'status', r.status, 'closes_at', r.closes_at,
    'npc_candidate', (select n.name from public.npc n where n.chronicle_id = r.chronicle_id and n.slug = r.npc_candidate),
    'winner', case when r.status = 'decided' then
                coalesce(r.winner_label, (select public.persona_label(p_character, rc.persona_id)
                                            from public.race_candidate rc
                                           where rc.race_id = r.id and rc.character_id = r.winner_character_id))
              end,
    'mine', exists (select 1 from public.race_candidate rc where rc.race_id = r.id and rc.character_id = p_character),
    'candidates', coalesce((select jsonb_agg(jsonb_build_object(
                     'id', case when rc.character_id = p_character then rc.character_id end,
                     'key', md5(r.id::text || rc.character_id::text),
                     'label', public.persona_label(p_character, rc.persona_id),
                     'me', rc.character_id = p_character) order by rc.declared_at)
                     from public.race_candidate rc where rc.race_id = r.id), '[]'::jsonb),
    -- Bara bifigurer rollen har mött. Kandidaten visas med det namn rollen känner hen under.
    'pledges', coalesce((select jsonb_agg(jsonb_build_object(
                  'npc', n.slug, 'name', n.name,
                  'level', p.level,
                  'candidate', case when p.npc is null then null
                                    when p.candidate_character_id is null then (select n2.name from public.npc n2
                                                                                 where n2.chronicle_id = r.chronicle_id
                                                                                   and n2.slug = r.npc_candidate)
                                    else (select public.persona_label(p_character, rc.persona_id)
                                            from public.race_candidate rc
                                           where rc.race_id = r.id and rc.character_id = p.candidate_character_id)
                               end,
                  'to_me', p.candidate_character_id = p_character,
                  'blocked', public.pledge_blocked(p_character, r.id, n.slug)) order by n.name)
                  from public.npc n
                  join public.npc_memory m on m.npc_id = n.id and m.character_id = p_character
                  left join public.race_pledge p on p.race_id = r.id and p.npc = n.slug
                 where n.chronicle_id = r.chronicle_id
                   and n.slug in ('carl-holm', 'ruth', 'tove-svarte', 'nadja')), '[]'::jsonb)
  ) order by r.closes_at), '[]'::jsonb)
  from public.office_race r
  join public.character me on me.id = p_character and me.chronicle_id = r.chronicle_id
  where public.owns_character(p_character)
    and (r.status = 'open' or r.decided_at > now() - interval '14 days');
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.pledge_blocked(uuid, uuid, text)',
    'public.race_declare(uuid, text)',
    'public.race_pledge(uuid, text, text, text)',
    'public.resolve_office_races(uuid)',
    'public.races_on_settlement()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.race_view(uuid) from public, anon;
grant execute on function public.race_view(uuid) to authenticated, service_role;
