-- Staden svarar: steg 4–6 av Vinterhamnstrilogin, anpassad för Maskeraden.
--
--  4. Ringar på vattnet. Det spelare gör var för sig syns i staden först när tillräckligt många har gjort något
--     liknande: en nyhet, ett rykte och en följd i scenariot. Det sker vid nattbytet, inte i samma ögonblick,
--     så att ingen kan se på tidpunkten vem som låg bakom. De som bidrog får ett kvitto utan andras namn.
--  5. Vändpunkter. När en klocka passerar ett värde händer något i staden: en ny fas, en öppning, ett rykte eller
--     ett förslag till spelledningen. En vändpunkt avgör aldrig själv en persons skuld; ett mandat dras bara in
--     av den som har makt att göra det.
--  6. Säsonger. En säsong avslutas av spelledningen. Frågor som ingen avgjorde får sitt förberedda utfall, stadens
--     läge sparas som arv, alla får en epilog, och nästa säsong börjar med krokar som beror på arvet.

-- =====================================================================
-- Tabeller
-- =====================================================================

create table public.season (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  number smallint not null check (number between 1 and 9),
  title text not null check (length(title) between 3 and 80),
  public_summary text not null default '' check (length(public_summary) <= 1000),
  status text not null default 'planned' check (status in ('planned', 'active', 'closed')),
  started_at timestamptz,
  ended_at timestamptz,
  epilogue text check (length(epilogue) <= 2000),
  -- Stadens sparade läge när säsongen slutade. Källdata: läses aldrig av klienten.
  legacy jsonb not null default '{}',
  unique (chronicle_id, number)
);
create unique index season_one_active on public.season (chronicle_id) where status = 'active';

alter table public.scenario
  add column season_id uuid references public.season (id),
  -- Utfallet om säsongen tar slut utan att någon avgjort frågan.
  add column fallback_outcome text;
alter table public.scenario_hook
  -- Skickas bara om arvet från en avslutad säsong innehåller nyckeln, till exempel 'vittnet-fran-kaj-4:revoke'.
  add column legacy_when text;

create table public.scenario_turn (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_-]{2,40}$'),
  clock_key text not null,
  at smallint not null check (at between 0 and 8),
  direction text not null default 'up' check (direction in ('up', 'down')),
  title text not null check (length(title) between 2 and 120),
  -- Text till alla spelare när vändpunkten inträffar. Tom för en dold vändpunkt.
  public_text text not null default '' check (length(public_text) <= 600),
  effects jsonb not null default '[]',
  fired_at timestamptz,
  unique (scenario_id, key),
  -- En vändpunkt lägger en åtgärd hos den som har makt. Den drar aldrig själv in ett mandat.
  check (not jsonb_path_exists(effects, '$[*] ? (@.type == "revoke_mandate")'))
);

create table public.scenario_ripple (
  id uuid primary key default public.uuid_v7(),
  scenario_id uuid not null references public.scenario (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_.-]{2,60}$'),
  -- Hur många olika rollpersoner som måste ha gjort det innan staden märker det.
  threshold smallint not null default 2 check (threshold between 1 and 20),
  medium text not null default 'Vinterhamns Tidning',
  headline text check (length(headline) between 3 and 160),
  body text not null default '',
  area_slug text,
  rumor_claim text check (length(rumor_claim) between 5 and 600),
  rumor_teller text,
  rumor_reach smallint not null default 3 check (rumor_reach between 0 and 20),
  effects jsonb not null default '[]',
  -- Det som de som bidrog får veta när ringen når staden. Utan andras namn.
  receipt text not null check (length(receipt) between 3 and 400),
  fired_at timestamptz,
  unique (scenario_id, key),
  check (rumor_claim is null or rumor_teller is not null),
  check (not jsonb_path_exists(effects, '$[*] ? (@.type == "revoke_mandate")'))
);

create table public.ripple_mark (
  ripple_id uuid not null references public.scenario_ripple (id) on delete cascade,
  character_id uuid not null references public.character (id) on delete cascade,
  note text not null default '',
  marked_at timestamptz not null default now(),
  primary key (ripple_id, character_id)
);

alter table public.season enable row level security;
alter table public.scenario_turn enable row level security;
alter table public.scenario_ripple enable row level security;
alter table public.ripple_mark enable row level security;
-- Säsongen läses via current_season(). Vändpunkter, ringar och vem som bidragit är källdata.
revoke all on public.season, public.scenario_turn, public.scenario_ripple, public.ripple_mark from anon, authenticated;

-- =====================================================================
-- Arv och rykten
-- =====================================================================

-- Allt arv från avslutade säsonger: utfall ('slug:nyckel'), vändpunkter ('slug:turn:nyckel') och ringar
-- ('slug:ripple:nyckel').
create or replace function public.legacy_keys(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(distinct k), '[]')
    from public.season se,
         lateral (select jsonb_array_elements_text(coalesce(se.legacy -> 'outcomes', '[]')) k
                  union all select jsonb_array_elements_text(coalesce(se.legacy -> 'turns', '[]'))
                  union all select jsonb_array_elements_text(coalesce(se.legacy -> 'ripples', '[]'))) x
   where se.chronicle_id = p_chronicle and se.status = 'closed';
$$;

-- Ett rykte som når några spelare från en berättare utan persona. Samma version för alla som hör det.
create or replace function public.seed_rumor(p_chronicle uuid, p_teller text, p_claim text, p_reach integer,
                                             p_skip uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rumor uuid;
  v_version uuid;
  v_event bigint;
  r record;
  n integer := 0;
begin
  if p_reach <= 0 or p_claim is null then
    return 0;
  end if;
  insert into public.rumor (chronicle_id) values (p_chronicle) returning id into v_rumor;
  insert into public.rumor_version (rumor_id, teller_label, claim, source_claim)
  values (v_rumor, coalesce(p_teller, 'någon i staden'), p_claim, '') returning id into v_version;
  v_event := public.new_event(p_chronicle, 'rumor.heard', 'rumor', v_rumor, '{}', jsonb_build_object('system', 'city'));
  for r in select c.id from public.character c
            where c.chronicle_id = p_chronicle and c.status = 'active' and not c.is_npc
              and (p_skip is null or not exists (select 1 from public.ripple_mark m
                                                  where m.ripple_id = p_skip and m.character_id = c.id))
            order by random() limit p_reach loop
    insert into public.rumor_hearing (version_id, character_id) values (v_version, r.id);
    perform public.emit(v_event, r.id, null, 'rumor.heard',
                        jsonb_build_object('teller_label', coalesce(p_teller, 'någon i staden'), 'claim', p_claim,
                                           'source', '', 'version_id', v_version), '{}', 'inbox');
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Följder i världen, krokar och stories (utökade)
-- =====================================================================

create or replace function public.apply_world_effects(p_scenario uuid, p_effects jsonb, p_label text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  e jsonb;
  r record;
  v_event bigint;
  v_done jsonb := '[]';
begin
  select * into v_s from public.scenario where id = p_scenario;
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'clock' then
        update public.scenario_clock
           set value = greatest(0, least(steps, value + (e ->> 'by')::int))
         where scenario_id = p_scenario and key = e ->> 'key';
      when 'exposure' then
        update public.area a set exposure = greatest(0, least(10, a.exposure + (e ->> 'amount')::int)),
                                 last_exposure_at = now()
          from public.district d
         where d.id = a.district_id and d.chronicle_id = v_s.chronicle_id and a.slug = e ->> 'area';
      when 'revoke_mandate' then
        update public.mandate m set revoked_at = now()
          from public.office o
         where o.id = m.office_id and o.chronicle_id = v_s.chronicle_id and o.kind = e ->> 'office'
           and m.revoked_at is null;
      when 'edict' then
        perform public.publish_edict(v_s.chronicle_id, coalesce(e ->> 'by', p_label), e ->> 'title', e ->> 'body');
      when 'news' then
        v_event := public.new_event(v_s.chronicle_id, 'scenario.news', 'scenario', p_scenario,
                                    jsonb_build_object('text', e ->> 'text'), jsonb_build_object('label', p_label));
        for r in select id from public.character where chronicle_id = v_s.chronicle_id and status = 'active'
                                                     and not is_npc loop
          perform public.emit(v_event, r.id, null, 'scenario.news',
                              jsonb_build_object('title', v_s.title, 'text', e ->> 'text'), '{}', 'feed');
        end loop;
      -- Steg 5: vändpunkter och agendor kan föra scenariot framåt, öppna möjligheter och sprida rykten.
      when 'phase' then
        update public.scenario set phase = greatest(phase, (e ->> 'phase')::smallint), updated_at = now()
         where id = p_scenario and status = 'active';
        perform public.deliver_scenario_hooks(p_scenario, (select phase from public.scenario where id = p_scenario));
      when 'propose' then
        -- Lägger ett förslag hos spelledningen. Avgör aldrig själv.
        update public.scenario set end_proposal = 'outcome:' || (e ->> 'outcome'), updated_at = now()
         where id = p_scenario and end_proposal is null and status in ('active', 'resolution')
           and exists (select 1 from public.scenario_outcome o where o.scenario_id = p_scenario and o.key = e ->> 'outcome');
      when 'opening' then
        perform public.create_opening(v_s.chronicle_id, e ->> 'key', 'scenario', e ->> 'from', e ->> 'title', e ->> 'text',
                                      e ->> 'npc', v_s.slug, null,
                                      now() + make_interval(days => greatest(1, least(14, coalesce((e ->> 'nights')::int, 3)))),
                                      null, coalesce(e ->> 'thanks', ''), coalesce(e ->> 'audience', 'everyone'));
      when 'rumor' then
        perform public.seed_rumor(v_s.chronicle_id, e ->> 'teller', e ->> 'claim',
                                  greatest(0, least(20, coalesce((e ->> 'reach')::int, 3))), null);
      else
        raise exception 'INVALID' using errcode = 'P0001';
    end case;
    v_done := v_done || jsonb_build_array(e ->> 'type');
  end loop;
  -- Ett fullt ur ger ett förslag om avslut, som spelledaren bekräftar.
  update public.scenario s set end_proposal = 'clock:' || c.key, updated_at = now()
    from public.scenario_clock c
   where s.id = p_scenario and c.scenario_id = s.id and c.value >= c.steps and s.end_proposal is null
     and s.status = 'active';
  return v_done;
end;
$$;

create or replace function public.deliver_scenario_hooks(p_scenario uuid, p_phase smallint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.scenario;
  h public.scenario_hook;
  r record;
  v_event bigint;
  n integer := 0;
begin
  select * into v_s from public.scenario where id = p_scenario;
  for h in select * from public.scenario_hook where scenario_id = p_scenario and phase <= p_phase and sent_at is null
              -- Krokar som hör till ett visst arv skickas bara om det arvet finns från en avslutad säsong.
              and (legacy_when is null or public.legacy_keys(v_s.chronicle_id) ? legacy_when)
            order by phase, id for update skip locked loop
    v_event := public.new_event(v_s.chronicle_id, 'scenario.hook', 'scenario', p_scenario,
                                jsonb_build_object('hook', h.id), jsonb_build_object('label', h.from_label));
    for r in
      select c.id from public.character c
       where c.chronicle_id = v_s.chronicle_id and c.status = 'active' and not c.is_npc
         and case h.target_kind
               when 'all' then true
               when 'clan' then c.true_clan = h.target_value
               when 'standing' then c.court_standing = h.target_value
               when 'age' then c.age_tier = h.target_value
               when 'character' then c.id::text = h.target_value
               when 'office' then exists (
                 select 1 from public.mandate m join public.office o on o.id = m.office_id
                  where m.holder_character_id = c.id and m.revoked_at is null and o.kind = h.target_value)
               else false end
    loop
      perform public.emit(v_event, r.id, null, 'scenario.hook',
                          jsonb_build_object('from', h.from_label, 'body', h.body), '{}', 'inbox');
      n := n + 1;
    end loop;
    update public.scenario_hook set sent_at = now() where id = h.id;
  end loop;
  return n;
end;
$$;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
  v_area uuid;
  v_action uuid;
  e jsonb;
  v_applied jsonb := '[]';
begin
  select chronicle_id into v_chronicle from public.character where id = p_character;
  select a.id into v_area from public.area a join public.district d on d.id = a.district_id
   where a.slug = p_area_slug and d.chronicle_id = v_chronicle;
  perform 1 from public.character_sheet where character_id = p_character for update;
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'blood' then
        update public.character_sheet set blood_cur = greatest(0, least(p_blood_max, blood_cur + (e ->> 'amount')::int))
         where character_id = p_character;
      when 'willpower' then
        update public.character_sheet set willpower_cur = greatest(0, least(willpower_perm, willpower_cur + (e ->> 'amount')::int))
         where character_id = p_character;
      when 'exposure' then
        update public.area set exposure = greatest(0, least(10, exposure + (e ->> 'amount')::int)),
                               last_exposure_at = case when (e ->> 'amount')::int > 0 then now() else last_exposure_at end
         where id = v_area;
      when 'trace' then
        insert into game_private.trace (chronicle_id, kind, severity, payload)
        values (v_chronicle, e ->> 'kind', (e ->> 'severity')::smallint,
                jsonb_build_object('area_id', v_area, 'story', p_source, 'character_id', p_character));
      when 'flag' then
        insert into public.character_flag (character_id, key, value) values (p_character, e ->> 'key', (e ->> 'value')::boolean)
        on conflict (character_id, key) do update set value = excluded.value, set_at = now();
      when 'lore' then
        insert into public.lore_fragment (character_id, lore_id, title, body)
        values (p_character, e ->> 'id', e ->> 'title', e ->> 'text') on conflict do nothing;
      when 'rumor' then
        perform public.hear_rumor(p_character, e ->> 'teller', e ->> 'claim', e ->> 'source');
      when 'humanity_check' then
        insert into public.action (idempotency_key, card_id, actor_character_id, actor_persona_id, status, result_view,
                                   profile_version, engine_version, resolved_at)
        values (public.uuid_v7(), 'story.' || p_source, p_character,
                (select id from public.persona where character_id = p_character and is_primary), 'st_review',
                jsonb_build_object('area', p_title, 'reason', e ->> 'reason', 'humanity_check', true), 'story', 'story', now())
        returning id into v_action;
        insert into game_private.action_outcome (action_id, outcome)
        values (v_action, jsonb_build_object('humanityCheck', true, 'reason', e ->> 'reason'));
      when 'news' then
        insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
        values (v_chronicle, coalesce(e ->> 'medium', 'Vinterhamns Tidning'), e ->> 'headline', e ->> 'body', v_area,
                jsonb_build_object('story', p_source, 'character_id', p_character));
      when 'later' then
        insert into public.delayed_consequence (character_id, run_at, effects, note, area_slug, blood_max, title, source)
        values (p_character, now() + make_interval(days => (e ->> 'nights')::int), e -> 'effects', coalesce(e ->> 'note', ''),
                p_area_slug, p_blood_max, p_title, p_source);
      when 'knowledge' then
        insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
        values (p_character, e ->> 'key', e ->> 'title', e ->> 'text', coalesce(e ->> 'certainty', 'säker'), p_title)
        on conflict (character_id, key) do nothing;
      when 'evidence' then
        -- Originalet finns en gång i staden. Den som kommer efter får kopians kunskap.
        insert into public.evidence (chronicle_id, holder_character_id, summary, body, points_to_persona_id, source,
                                     story_key, found_by_character_id)
        values (v_chronicle, p_character, e ->> 'title', e ->> 'text',
                (select n.persona_id from public.npc n where n.chronicle_id = v_chronicle and n.slug = e ->> 'pointsTo'),
                'Funnet: ' || p_title, e ->> 'key', p_character)
        on conflict (chronicle_id, story_key) where story_key is not null do nothing;
        if not found then
          insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
          values (p_character, (e ->> 'key') || '.kopia', e -> 'copy' ->> 'title', e -> 'copy' ->> 'text', 'säker', p_title)
          on conflict (character_id, key) do nothing;
        end if;
      when 'npc' then
        perform public.remember((select n.id from public.npc n where n.chronicle_id = v_chronicle and n.slug = e ->> 'npc'),
                                p_character, coalesce((e ->> 'delta')::int, 0), e ->> 'mark', e ->> 'note');
      when 'contribution' then
        insert into public.scenario_contribution (scenario_id, character_id, kind, note)
        select s.id, p_character, 'story', coalesce(e ->> 'note', '')
          from public.scenario s where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario'
        on conflict do nothing;
      when 'clock' then
        update public.scenario_clock k
           set value = greatest(0, least(k.steps, k.value + greatest(-1, least(1, (e ->> 'by')::int))))
          from public.scenario s
         where s.id = k.scenario_id and s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and k.key = e ->> 'key';
      when 'opening' then
        perform public.create_opening(v_chronicle, e ->> 'key', 'story', e ->> 'from', e ->> 'title', e ->> 'text',
                                      e ->> 'npc', e ->> 'scenario', null,
                                      now() + make_interval(days => greatest(1, least(14, (e ->> 'nights')::int))),
                                      p_character, e ->> 'thanks', coalesce(e ->> 'audience', 'everyone'));
      when 'ripple' then
        -- En ring på vattnet: syns i staden först när tillräckligt många har gjort något liknande.
        insert into public.ripple_mark (ripple_id, character_id, note)
        select p.id, p_character, coalesce(e ->> 'note', '')
          from public.scenario_ripple p join public.scenario s on s.id = p.scenario_id
         where s.chronicle_id = v_chronicle and s.slug = e ->> 'scenario' and p.key = e ->> 'key' and p.fired_at is null
        on conflict do nothing;
      else
        null;
    end case;
    v_applied := v_applied || jsonb_build_array(e ->> 'type');
  end loop;
  return v_applied;
end;
$$;

create or replace function public.story_world(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'knowledge', coalesce((select jsonb_agg(k.key) from public.knowledge_item k where k.character_id = c.id), '[]'),
    'evidence', coalesce((select jsonb_agg(e.story_key) from public.evidence e
                           where e.holder_character_id = c.id and e.story_key is not null), '[]'),
    'npc', coalesce((select jsonb_object_agg(n.slug, jsonb_build_object('attitude', m.attitude, 'marks', to_jsonb(m.marks)))
                       from public.npc_memory m join public.npc n on n.id = m.npc_id where m.character_id = c.id), '{}'),
    'vouched', coalesce((select jsonb_agg(distinct n.slug)
                           from public.npc_memory m
                           join public.npc n on n.id = m.npc_id
                           join public.persona pe on pe.character_id = m.character_id and pe.is_primary
                           join public.recognition r on r.persona_id = pe.id and r.observer_character_id = c.id and r.name_known
                          where m.attitude >= 2 and m.character_id <> c.id), '[]'),
    'scenarios', coalesce((select jsonb_object_agg(s.slug, jsonb_build_object('status', s.status, 'clocks',
                             coalesce((select jsonb_object_agg(k.key, k.value) from public.scenario_clock k
                                        where k.scenario_id = s.id), '{}'),
                             'turns', coalesce((select jsonb_agg(t.key) from public.scenario_turn t
                                                 where t.scenario_id = s.id and t.fired_at is not null), '[]')))
                             from public.scenario s where s.chronicle_id = c.chronicle_id), '{}'),
    'areas', coalesce((select jsonb_object_agg(a.slug, jsonb_build_object('status', a.status, 'exposure', a.exposure))
                         from public.area a join public.district d on d.id = a.district_id
                        where d.chronicle_id = c.chronicle_id), '{}'),
    'offices', coalesce((select jsonb_object_agg(x.kind, x.holder) from (
                           select distinct on (o.kind) o.kind,
                                  case when m.id is null then 'vacant' when m.holder_character_id = c.id then 'me'
                                       when hc.is_npc then 'npc' else 'player' end as holder
                             from public.office o
                             left join public.mandate m on m.office_id = o.id and m.revoked_at is null
                             left join public.character hc on hc.id = m.holder_character_id
                            where o.chronicle_id = c.chronicle_id
                            order by o.kind, (m.holder_character_id = c.id) desc nulls last) x), '{}'))
    || jsonb_build_object('season', jsonb_build_object(
         'number', coalesce((select se.number from public.season se
                              where se.chronicle_id = c.chronicle_id and se.status = 'active'), 0),
         'legacy', public.legacy_keys(c.chronicle_id)))
    from public.character c where c.id = p_character;
$$;

-- =====================================================================
-- Steg 4: ringar på vattnet
-- =====================================================================

-- Vid nattbytet: ringar som nått sin tröskel blir en nyhet, ett rykte och en följd i scenariot.
create or replace function public.run_ripples()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  rp public.scenario_ripple;
  v_s public.scenario;
  r record;
  n integer := 0;
begin
  for rp in select p.* from public.scenario_ripple p join public.scenario s on s.id = p.scenario_id
             where p.fired_at is null and s.status in ('active', 'resolution')
               and (select count(*) from public.ripple_mark m where m.ripple_id = p.id) >= p.threshold
             order by p.key
             for update of p skip locked loop
    select * into v_s from public.scenario where id = rp.scenario_id;
    update public.scenario_ripple set fired_at = now() where id = rp.id;
    if rp.headline is not null then
      insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
      values (v_s.chronicle_id, rp.medium, rp.headline, rp.body,
              (select a.id from public.area a join public.district d on d.id = a.district_id
                where d.chronicle_id = v_s.chronicle_id and a.slug = rp.area_slug),
              jsonb_build_object('scenario', v_s.slug, 'ripple', rp.key));
    end if;
    -- Ryktet når några av dem som inte var med.
    perform public.seed_rumor(v_s.chronicle_id, rp.rumor_teller, rp.rumor_claim, rp.rumor_reach, rp.id);
    perform public.apply_world_effects(rp.scenario_id, rp.effects, coalesce(rp.headline, rp.key));
    for r in select character_id from public.ripple_mark where ripple_id = rp.id order by marked_at loop
      perform public.give_receipt(r.character_id, rp.receipt, v_s.chronicle_id);
    end loop;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Steg 5: vändpunkter
-- =====================================================================

-- När en klocka passerar en vändpunkt. Gäller alla sätt en klocka flyttas på: stories, agendor, ringar,
-- kapitelskiftet och spelledningen.
create or replace function public.fire_scenario_turns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.scenario_turn;
  v_s public.scenario;
  v_event bigint;
  r record;
begin
  select * into v_s from public.scenario where id = new.scenario_id;
  if v_s.status not in ('active', 'resolution') then
    return null;
  end if;
  for t in select * from public.scenario_turn
            where scenario_id = new.scenario_id and clock_key = new.key and fired_at is null
              and ((direction = 'up' and old.value < at and new.value >= at)
                or (direction = 'down' and old.value > at and new.value <= at))
            order by at, key
            for update loop
    update public.scenario_turn set fired_at = now() where id = t.id;
    v_event := public.new_event(v_s.chronicle_id, 'scenario.turn', 'scenario', v_s.id, jsonb_build_object('turn', t.key),
                                jsonb_build_object('system', 'scenario'));
    if t.public_text <> '' then
      for r in select c.id from public.character c
                where c.chronicle_id = v_s.chronicle_id and c.status = 'active' and not c.is_npc loop
        perform public.emit(v_event, r.id, null, 'scenario.turn',
                            jsonb_build_object('title', v_s.title, 'text', t.public_text), '{}', 'feed');
      end loop;
    end if;
    perform public.apply_world_effects(v_s.id, t.effects, t.title);
  end loop;
  return null;
end;
$$;

create trigger scenario_clock_turns
  after update of value on public.scenario_clock
  for each row when (old.value is distinct from new.value)
  execute function public.fire_scenario_turns();

-- =====================================================================
-- Steg 6: säsonger
-- =====================================================================

-- Stadens läge när en säsong slutar.
create or replace function public.season_legacy(p_season uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'outcomes', coalesce((select jsonb_agg(s.slug || ':' || o.key order by s.slug)
                            from public.scenario s join public.scenario_outcome o on o.id = s.outcome_id
                           where s.season_id = se.id), '[]'),
    'turns', coalesce((select jsonb_agg(s.slug || ':turn:' || t.key order by s.slug, t.key)
                         from public.scenario s join public.scenario_turn t on t.scenario_id = s.id
                        where s.season_id = se.id and t.fired_at is not null), '[]'),
    'ripples', coalesce((select jsonb_agg(s.slug || ':ripple:' || p.key order by s.slug, p.key)
                           from public.scenario s join public.scenario_ripple p on p.scenario_id = s.id
                          where s.season_id = se.id and p.fired_at is not null), '[]'),
    'offices', coalesce((select jsonb_object_agg(x.kind, x.holder) from (
                           select distinct on (o.kind) o.kind,
                                  case when m.id is null then 'vacant' when hc.is_npc then 'npc' else 'player' end holder
                             from public.office o
                             left join public.mandate m on m.office_id = o.id and m.revoked_at is null
                             left join public.character hc on hc.id = m.holder_character_id
                            where o.chronicle_id = se.chronicle_id
                            order by o.kind, m.id nulls last) x), '{}'),
    'trust', coalesce((select jsonb_object_agg(n.slug, x.trusted) from (
                         select m.npc_id, count(*) filter (where m.attitude >= 2) trusted
                           from public.npc_memory m group by m.npc_id) x
                         join public.npc n on n.id = x.npc_id
                        where n.chronicle_id = se.chronicle_id), '{}'),
    'clocks', coalesce((select jsonb_object_agg(s.slug || ':' || k.key, k.value)
                          from public.scenario s join public.scenario_clock k on k.scenario_id = s.id
                         where s.season_id = se.id), '{}'))
    from public.season se where se.id = p_season;
$$;

-- Spelledningen avslutar säsongen. Obesvarade frågor får sitt förberedda utfall, arvet sparas, alla får en
-- epilog, och nästa säsong börjar med sina huvudscenarier.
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
              order by created_at loop
      perform public.scenario_set_status(s.id, 'active');
      v_started := v_started + 1;
    end loop;
  end if;
  return jsonb_build_object('closed', v_season.number, 'opened', v_next.number, 'fallback', v_fallback,
                            'started', v_started);
end;
$$;

-- Spelarens säsong: nummer, titel, sammanfattning och vilket kapitel i säsongen det är.
create or replace function public.current_season(p_character uuid)
returns table (number smallint, title text, summary text, chapter integer)
language sql
stable
security definer
set search_path = ''
as $$
  select se.number, se.title, se.public_summary,
         greatest(1, (select count(*)::int from public.chapter ch
                       where ch.chronicle_id = se.chronicle_id and ch.ends_at > se.started_at and ch.starts_at <= now()))
    from public.season se
    join public.character c on c.id = p_character and c.chronicle_id = se.chronicle_id
   where public.owns_character(p_character) and se.status = 'active';
$$;

-- =====================================================================
-- Nattbytet
-- =====================================================================

create or replace function public.advance_time_all()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  v := public.advance_time();
  update public.character set consequence_level = consequence_pending, consequence_pending = null, consequence_from = null
   where consequence_pending is not null and consequence_from <= now();
  return v || jsonb_build_object(
    'meetings', public.close_meetings(),
    'summons', public.expire_summons(),
    'delayed', public.run_delayed_consequences(),
    'news', public.generate_news(),
    'night_work', public.enqueue_night_work(),
    'openings', public.expire_openings(),
    'ripples', public.run_ripples());
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.legacy_keys(uuid)', 'public.seed_rumor(uuid, text, text, integer, uuid)',
    'public.apply_world_effects(uuid, jsonb, text)', 'public.deliver_scenario_hooks(uuid, smallint)',
    'public.apply_story_effects(uuid, jsonb, text, integer, text, text)', 'public.story_world(uuid)',
    'public.run_ripples()', 'public.fire_scenario_turns()', 'public.season_legacy(uuid)',
    'public.close_season(uuid, text)', 'public.advance_time_all()'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  revoke execute on function public.current_season(uuid) from public, anon;
  grant execute on function public.current_season(uuid) to authenticated, service_role;
end;
$$;
