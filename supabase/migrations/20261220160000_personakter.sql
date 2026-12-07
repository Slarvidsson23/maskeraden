-- Personakterna och relationsmotorn (steg 4) och hemlighetsekonomin mot bifigurerna (steg 5).
--
-- Bifigurernas minne får två nya mått: förtroende (litar hen på rollen, skilt från om hen tycker om henne) och vad hen
-- tror om rollen (korta påståenden: 'ljuger', 'utpressare', 'håller ord'). Berättelserna läser och skriver båda.
--
-- Akten om en bifigur fylls i av rollen själv: fråga runt, skugga, pressa. Det rollen har tagit reda på står i
-- npc_dossier_fact, med texten som spelservern hämtade ur akten (packages/content/src/akter.ts). Resten av akten finns
-- bara i spelserverns kod och når aldrig klienten.

alter table public.npc_memory
  add column trust smallint not null default 0 check (trust between -3 and 3),
  add column beliefs text[] not null default '{}',
  -- Den dag (i rollens tid) hon senast tog reda på något om bifiguren. En gång per bifigur och natt.
  add column looked_into date;

create table public.npc_dossier_fact (
  character_id uuid not null references public.character (id) on delete cascade,
  npc_id uuid not null references public.npc (id) on delete cascade,
  field text not null check (field in ('home', 'routine', 'income', 'hunts', 'secret')),
  -- Hemlighetens nyckel i akten. Tom för de andra fälten.
  secret_key text not null default '',
  body text not null check (length(body) between 1 and 400),
  -- Hur mycket hemligheten väger (1–3), och vad den som pressas helst ger.
  value smallint check (value between 1 and 3),
  gives text check (gives in ('betalar', 'berättar', 'tjänst')),
  used text check (used in ('pressed', 'sold')),
  learned_at timestamptz not null default now(),
  primary key (character_id, npc_id, field, secret_key)
);
alter table public.npc_dossier_fact enable row level security;
-- Läses bara genom my_dossiers, som bara ger rollens egna rader. Skrivs bara av spelservern.
revoke all on public.npc_dossier_fact from anon, authenticated;

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase', 'tend', 'expand', 'challenge', 'salon', 'hunt', 'blackmail', 'secret'));

-- =====================================================================
-- Relationsmotorn
-- =====================================================================

-- En berättelse ändrar förtroendet och vad bifiguren tror om rollen. Ett påstående som börjar med '-' tas bort.
create or replace function public.relate(p_character uuid, p_npc text, p_trust integer, p_belief text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_npc uuid;
begin
  select n.id into v_npc from public.npc n join public.character c on c.chronicle_id = n.chronicle_id
   where c.id = p_character and n.slug = p_npc;
  if v_npc is null then
    return;
  end if;
  if p_note is not null and p_note <> '' then
    perform public.remember(v_npc, p_character, 0, null, p_note);
  else
    insert into public.npc_memory (npc_id, character_id) values (v_npc, p_character) on conflict do nothing;
  end if;
  update public.npc_memory m
     set trust = greatest(-3, least(3, m.trust + coalesce(p_trust, 0))),
         beliefs = case
           when p_belief is null or p_belief = '' then m.beliefs
           when left(p_belief, 1) = '-' then array_remove(m.beliefs, substr(p_belief, 2))
           when p_belief = any (m.beliefs) then m.beliefs
           else m.beliefs || p_belief end,
         updated_at = now()
   where m.npc_id = v_npc and m.character_id = p_character;
end;
$$;
revoke execute on function public.relate(uuid, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.relate(uuid, text, integer, text, text) to service_role;

-- Berättelserna ser förtroendet och vad bifiguren tror, utöver inställningen och minnena.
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
    'npc', coalesce((select jsonb_object_agg(n.slug, jsonb_build_object(
                              'attitude', m.attitude, 'marks', to_jsonb(m.marks),
                              'trust', m.trust, 'beliefs', to_jsonb(m.beliefs),
                              'dossier', coalesce((select jsonb_agg(distinct f.field) from public.npc_dossier_fact f
                                                    where f.character_id = c.id and f.npc_id = n.id), '[]')))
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
                                                 where t.scenario_id = s.id and t.fired_at is not null), '[]'),
                             'outcome', (select o.key from public.scenario_outcome o where o.id = s.outcome_id)))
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
-- Akterna
-- =====================================================================

-- Akterna rollen har börjat fylla i: bara bifigurer hon har mött, och bara det hon själv har tagit reda på.
create or replace function public.my_dossiers(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', n.slug, 'name', n.name, 'short_desc', n.short_desc, 'kind', n.kind,
           'attitude', m.attitude, 'trust', m.trust, 'beliefs', to_jsonb(m.beliefs),
           'looked_into_tonight', m.looked_into is not distinct from public.character_date(p_character),
           'facts', coalesce((select jsonb_agg(jsonb_build_object(
                                'field', f.field, 'key', nullif(f.secret_key, ''), 'body', f.body,
                                'value', f.value, 'gives', f.gives, 'used', f.used) order by f.learned_at)
                                from public.npc_dossier_fact f
                               where f.character_id = m.character_id and f.npc_id = n.id), '[]'))
           order by m.updated_at desc), '[]')
    from public.npc_memory m join public.npc n on n.id = m.npc_id
   where m.character_id = p_character and public.owns_character(p_character);
$$;
revoke execute on function public.my_dossiers(uuid) from public, anon;
grant execute on function public.my_dossiers(uuid) to authenticated, service_role;

-- Vad rollen redan vet om en bifigur, för spelservern som slår för nästa rad. Kräver att de har mötts.
create or replace function public.dossier_known(p_character uuid, p_npc text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'met', m.npc_id is not null,
           'tonight', m.looked_into is not distinct from public.character_date(p_character),
           'fields', coalesce((select jsonb_agg(f.field) from public.npc_dossier_fact f
                                where f.character_id = p_character and f.npc_id = n.id and f.field <> 'secret'), '[]'),
           'secrets', coalesce((select jsonb_object_agg(f.secret_key, coalesce(f.used, '')) from public.npc_dossier_fact f
                                 where f.character_id = p_character and f.npc_id = n.id and f.field = 'secret'), '{}'))
    from public.character c
    join public.npc n on n.chronicle_id = c.chronicle_id and n.slug = p_npc
    left join public.npc_memory m on m.npc_id = n.id and m.character_id = c.id
   where c.id = p_character;
$$;
revoke execute on function public.dossier_known(uuid, text) from public, anon, authenticated;
grant execute on function public.dossier_known(uuid, text) to service_role;

-- Verkställ ett försök att ta reda på något. Timmarna dras även när inget hittades.
create or replace function public.dossier_learn(
  p_character uuid, p_npc text, p_hours integer, p_field text, p_secret_key text, p_body text, p_value integer,
  p_gives text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_npc uuid;
  v_date date := public.character_date(p_character);
begin
  select n.id into v_npc from public.npc n join public.character c on c.chronicle_id = n.chronicle_id
   join public.npc_memory m on m.npc_id = n.id and m.character_id = c.id
   where c.id = p_character and n.slug = p_npc;
  if v_npc is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if (select looked_into from public.npc_memory where npc_id = v_npc and character_id = p_character)
     is not distinct from v_date then
    raise exception 'ALREADY_TONIGHT' using errcode = 'P0001';
  end if;
  perform public.spend_hours(p_character, p_hours);
  update public.npc_memory set looked_into = v_date where npc_id = v_npc and character_id = p_character;
  if p_field is not null then
    insert into public.npc_dossier_fact (character_id, npc_id, field, secret_key, body, value, gives)
    values (p_character, v_npc, p_field, coalesce(p_secret_key, ''), p_body, p_value, p_gives)
    on conflict do nothing;
  end if;
end;
$$;
revoke execute on function public.dossier_learn(uuid, text, integer, text, text, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.dossier_learn(uuid, text, integer, text, text, text, integer, text) to service_role;

-- =====================================================================
-- Hemlighetsekonomin
-- =====================================================================

-- Pressa en bifigur med en hemlighet rollen har tagit reda på. Spelservern har slagit; här bokförs utfallet.
-- p_tells är det hen berättar ({key, title, text}) när hen ger efter och hemligheten ger ett svar.
create or replace function public.npc_press(
  p_character uuid, p_npc text, p_secret text, p_yields boolean, p_retaliates boolean, p_pays_k integer, p_tells jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.npc_dossier_fact;
  v_chronicle uuid;
  v_npc_persona uuid;
  v_npc_character uuid;
begin
  select fa.* into f from public.npc_dossier_fact fa join public.npc n on n.id = fa.npc_id
   where fa.character_id = p_character and n.slug = p_npc and fa.field = 'secret' and fa.secret_key = p_secret
   for update of fa;
  if f.npc_id is null or f.used is not null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select n.chronicle_id, n.persona_id into v_chronicle, v_npc_persona from public.npc n where n.id = f.npc_id;
  perform public.spend_hours(p_character, 1);
  update public.npc_dossier_fact set used = 'pressed'
   where character_id = p_character and npc_id = f.npc_id and field = 'secret' and secret_key = p_secret;
  perform public.remember(f.npc_id, p_character, case when p_yields then -1 else -2 end,
                          case when p_retaliates then 'hämnas' else 'pressad' end,
                          case when p_yields then 'Du pressade hen med något hen helst ville glömma. Hen gav efter.'
                               else 'Du pressade hen. Hen vägrade.' end);
  perform public.relate(p_character, p_npc, -2, 'utpressare', null);
  if p_yields then
    if f.gives = 'betalar' and coalesce(p_pays_k, 0) > 0 then
      perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'secret', p_pays_k * 100, 0, null, 0,
                               'Betalt för tystnad');
    elsif f.gives = 'berättar' and p_tells is not null then
      insert into public.knowledge_item (character_id, key, title, body, certainty, source_label)
      values (p_character, p_tells ->> 'key', p_tells ->> 'title', p_tells ->> 'text', 'trolig', 'Det hen sa när du pressade')
      on conflict (character_id, key) do nothing;
    elsif f.gives = 'tjänst' and v_npc_persona is not null then
      select pe.character_id into v_npc_character from public.persona pe where pe.id = v_npc_persona;
      insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                               debtor_persona_id, level, terms, proposed_by, status, secret, history)
      values (v_chronicle, p_character, public.active_persona(p_character), v_npc_character, v_npc_persona,
              case when f.value = 3 then 'minor' else 'trivial' end, 'En tjänst för din tystnad', 'creditor', 'active',
              true, jsonb_build_array(jsonb_build_object('at', now(), 'what', 'Avpressad')));
    end if;
  end if;
end;
$$;
revoke execute on function public.npc_press(uuid, text, text, boolean, boolean, integer, jsonb)
  from public, anon, authenticated;
grant execute on function public.npc_press(uuid, text, text, boolean, boolean, integer, jsonb) to service_role;

-- Sälj en hemlighet vidare. Det ger pengar, men den som väger tyngst kommer tillbaka till den den handlar om.
create or replace function public.npc_sell_secret(p_character uuid, p_npc text, p_secret text, p_price_k integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.npc_dossier_fact;
  v_chronicle uuid;
  v_found boolean;
begin
  select fa.* into f from public.npc_dossier_fact fa join public.npc n on n.id = fa.npc_id
   where fa.character_id = p_character and n.slug = p_npc and fa.field = 'secret' and fa.secret_key = p_secret
   for update of fa;
  if f.npc_id is null or f.used is not null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select n.chronicle_id into v_chronicle from public.npc n where n.id = f.npc_id;
  perform public.spend_hours(p_character, 1);
  update public.npc_dossier_fact set used = 'sold'
   where character_id = p_character and npc_id = f.npc_id and field = 'secret' and secret_key = p_secret;
  perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'secret', greatest(0, p_price_k) * 100,
                           0, null, 0, 'Sålde en hemlighet');
  v_found := f.value = 3;
  if v_found then
    perform public.remember(f.npc_id, p_character, -2, 'hämnas', 'Hen fick veta vem som sålde hemligheten.');
    perform public.relate(p_character, p_npc, -3, 'förrädare', null);
  end if;
  return v_found;
end;
$$;
revoke execute on function public.npc_sell_secret(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.npc_sell_secret(uuid, text, text, integer) to service_role;

-- Den som har ett hämndminne slår tillbaka när rollen vilar: hen kostar henne pengar, och glömmer sedan inte men
-- slutar hämnas. Anropas av rest().
create or replace function public.npc_strike_back(p_character uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_cost integer;
  v_event bigint;
  v_count integer := 0;
begin
  for r in select m.npc_id, n.name from public.npc_memory m join public.npc n on n.id = m.npc_id
            where m.character_id = p_character and 'hämnas' = any (m.marks) loop
    v_cost := least(200, greatest(0, coalesce((select capital from public.purse where character_id = p_character), 0)));
    if v_cost > 0 then
      perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'secret', -v_cost, 0, null, 0,
                               r.name || ' slog tillbaka');
    end if;
    update public.npc_memory set marks = array_replace(marks, 'hämnas', 'har hämnats'), updated_at = now()
     where npc_id = r.npc_id and character_id = p_character;
    v_event := public.new_event(v_chronicle, 'npc.struck_back', 'character', p_character, '{}',
                                jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'npc.struck_back',
                        jsonb_build_object('npc', r.name, 'cost', v_cost / 100), '{}', 'feed');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke execute on function public.npc_strike_back(uuid) from public, anon, authenticated;
grant execute on function public.npc_strike_back(uuid) to service_role;

create or replace function public.rest(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_ch public.chronicle;
  v_night public.night;
  v_chapter_done boolean := false;
  v_event bigint;
begin
  select * into v_char from public.character where id = p_character and status = 'active';
  select * into v_ch from public.chronicle where id = v_char.chronicle_id for update;
  if v_char.id is null or v_ch.mode <> 'solo' or v_ch.solo_date is null then
    raise exception 'SOLO' using errcode = 'P0001';
  end if;
  select * into v_night from public.night where id = public.current_night(v_ch.id);

  -- Natten tar slut nu. Är det den sjunde i kapitlet tar kapitlet också slut.
  update public.night set ends_at = now() where id = v_night.id;
  -- Kapitlet tar slut efter sju nätter, eller när huvudplottens fråga har avgjorts under det.
  if (select count(*) from public.night where chapter_id = v_night.chapter_id) >= 7
     or exists (select 1 from public.scenario s join public.chapter k on k.id = v_night.chapter_id
                 where s.chronicle_id = v_ch.id and s.kind = 'main' and s.ended_at >= k.starts_at) then
    update public.chapter set starts_at = least(starts_at, now() - interval '1 second'), ends_at = now()
     where id = v_night.chapter_id;
    v_chapter_done := true;
  end if;
  update public.chronicle set solo_date = solo_date + 1 where id = v_ch.id;

  -- Det som väntar en natt kommer en natt närmare.
  update public.delayed_consequence d set run_at = least(d.run_at, now()) - interval '1 second'
   where d.done_at is null and d.run_at <= now() + interval '1 day'
     and d.character_id in (select id from public.character where chronicle_id = v_ch.id);
  update public.delayed_consequence d set run_at = d.run_at - interval '1 day'
   where d.done_at is null and d.run_at > now()
     and d.character_id in (select id from public.character where chronicle_id = v_ch.id);
  update public.scenario_agenda g set due_at = g.due_at - interval '1 day'
    from public.scenario s
   where s.id = g.scenario_id and s.chronicle_id = v_ch.id and g.due_at > now();

  -- Staden räknar: natten stängs, följder faller ut, kapitlet avräknas.
  perform public.advance_time_all();
  -- Den som rollen har pressat eller förrått slår tillbaka medan hon sover.
  perform public.npc_strike_back(p_character);

  v_event := public.new_event(v_ch.id, 'night.rested', 'character', p_character, '{}',
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.rested',
                      jsonb_build_object('chapter_done', v_chapter_done), '{}', 'feed');
  return jsonb_build_object('date', v_ch.solo_date + 1, 'chapter_done', v_chapter_done);
end;
$$;
