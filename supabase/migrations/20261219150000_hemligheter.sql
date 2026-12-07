-- Hemligheter om andra. Att skugga någon ger det rollen ser med egna ögon: var hen jagar, var hen bor, vad hen
-- äger, vem bland de levande hen håller av och, med tur, klanen. Det rollen vet kan hon pressa någon med.
-- Den som vägrar betala riskerar att hemligheten blir ett rykte och att fler börjar titta på henne.
--
-- Synlighet: källdatan (jaktmark, tillhåll, rörelse, band, klan) läses bara av spelservern med service_role.
-- Bara det en rollperson faktiskt upptäcker blir en kunskapspost för henne. Den som skuggas får veta att
-- någon följde efter henne, och vem bara om skuggaren klantade sig. Ingen spelare ser någon annans rollperson-id.

alter table public.knowledge_entry drop constraint if exists knowledge_entry_field_check;
alter table public.knowledge_entry add constraint knowledge_entry_field_check
  check (field in ('namn', 'klan', 'sekt', 'ämbete', 'tillhåll', 'sire', 'generation', 'väsen', 'alias', 'övrigt',
                   'jaktmark', 'människa', 'rörelse'));

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase', 'tend', 'expand', 'challenge', 'salon', 'hunt', 'blackmail'));

-- En skuggning per mål och natt.
create table public.shadowing (
  observer_character_id uuid not null references public.character (id) on delete cascade,
  persona_id uuid not null references public.persona (id) on delete cascade,
  night_date date not null,
  learned integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (observer_character_id, persona_id, night_date)
);
alter table public.shadowing enable row level security;
revoke all on public.shadowing from anon, authenticated;

-- Vad som går att se om personan just nu. Bara för spelservern: svaret innehåller källdata.
create or replace function public.shadow_setup(p_character uuid, p_persona uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.character;
  v_target public.character;
  v_sheet public.character_sheet;
  v_facts jsonb := '[]';
  v_area text;
  v_biz record;
begin
  select * into v_me from public.character where id = p_character;
  select c.* into v_target from public.persona pe join public.character c on c.id = pe.character_id where pe.id = p_persona;
  if v_target.id is null or v_target.id = p_character or v_target.chronicle_id <> v_me.chronicle_id
     or not exists (select 1 from public.recognition r where r.observer_character_id = p_character and r.persona_id = p_persona) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.shadowing s where s.observer_character_id = p_character and s.persona_id = p_persona
                                                and s.night_date = public.game_date()) then
    raise exception 'ALREADY_SHADOWED' using errcode = 'P0001';
  end if;
  select * into v_sheet from public.character_sheet where character_id = v_target.id;

  -- Var hen jagar: det område hen oftast jagat i de senaste två veckorna.
  select ar.name into v_area
    from public.action a join public.area ar on ar.id = (a.targets ->> 0)::uuid
   where a.actor_character_id = v_target.id and a.card_id like 'hunt.%' and a.created_at > now() - interval '14 days'
   group by ar.name order by count(*) desc, max(a.created_at) desc limit 1;
  if v_area is not null then
    v_facts := v_facts || jsonb_build_object('field', 'jaktmark', 'value', 'Jagar oftast i ' || v_area);
  end if;
  -- Var hen bor: området, inte adressen.
  select ar.name into v_area from public.haven h join public.area ar on ar.id = h.area_id
   where h.character_id = v_target.id order by h.security desc limit 1;
  if v_area is not null then
    v_facts := v_facts || jsonb_build_object('field', 'tillhåll', 'value', 'Har sitt tillhåll någonstans i ' || v_area);
  end if;
  -- Vad hen äger: den största rörelsen.
  select b.slug, b.name into v_biz from public.business b
   where b.owner_character_id = v_target.id order by b.level desc, b.acquired_at limit 1;
  if v_biz.slug is not null then
    v_facts := v_facts || jsonb_build_object('field', 'rörelse', 'value', 'Står bakom ' || v_biz.name, 'business', v_biz.slug);
  end if;
  -- Vem bland de levande hen håller av.
  if v_target.tie_name is not null and coalesce(v_target.tie_state, 'tryggt') <> 'forlorat' then
    v_facts := v_facts || jsonb_build_object('field', 'människa', 'value',
      'Besöker ' || v_target.tie_name || coalesce(' (' || v_target.tie_relation || ')', ''));
  end if;
  if v_target.true_clan is not null then
    v_facts := v_facts || jsonb_build_object('field', 'klan', 'value', initcap(v_target.true_clan));
  end if;

  return jsonb_build_object(
    'perception', coalesce((v_sheet.attributes ->> 'perception')::int, 2),
    'alertness', coalesce((v_sheet.abilities ->> 'alertness')::int, 0),
    'facts', v_facts,
    'known', coalesce((select jsonb_agg(distinct k.field) from public.knowledge_entry k
                        where k.observer_character_id = p_character and k.persona_id = p_persona
                          and k.certainty = 'confirmed'
                          and k.field in ('jaktmark', 'tillhåll', 'rörelse', 'människa', 'klan')), '[]'));
end;
$$;
revoke execute on function public.shadow_setup(uuid, uuid) from public, anon, authenticated;
grant execute on function public.shadow_setup(uuid, uuid) to service_role;

-- Verkställ en skuggning som spelservern har slagit för. p_learned är det rollen såg; p_noticed om målet märkte.
create or replace function public.shadow_apply(p_character uuid, p_persona uuid, p_learned jsonb, p_noticed text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target uuid;
  v_chronicle uuid;
  v_event bigint;
  v_me uuid := public.active_persona(p_character);
  f jsonb;
begin
  select pe.character_id, c.chronicle_id into v_target, v_chronicle
    from public.persona pe join public.character c on c.id = pe.character_id where pe.id = p_persona;
  if v_target is null or v_target = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.shadowing (observer_character_id, persona_id, night_date, learned)
  values (p_character, p_persona, public.game_date(), jsonb_array_length(p_learned));
  perform public.spend_hours(p_character, 2);
  for f in select * from jsonb_array_elements(p_learned) loop
    perform public.add_knowledge(p_character, p_persona, f ->> 'field', f ->> 'value', 'Du skuggade hen',
                                 case when f ->> 'field' = 'klan' then 'suspicion' else 'confirmed' end);
    if f ? 'business' then
      perform public.business_learn(p_character, b.id, 3, p_persona, 'Du skuggade ägaren')
         from public.business b where b.chronicle_id = v_chronicle and b.slug = f ->> 'business';
    end if;
  end loop;
  if p_noticed in ('felt', 'seen') then
    v_event := public.new_event(v_chronicle, 'shadow.noticed', 'persona', p_persona, '{}',
                                jsonb_build_object('system', 'shadow'));
    if p_noticed = 'seen' then
      perform public.emit(v_event, v_target, null, 'shadow.seen', jsonb_build_object('who', v_me), array[v_me], 'notice');
    else
      perform public.emit(v_event, v_target, null, 'shadow.felt', '{}', '{}', 'notice');
    end if;
  end if;
end;
$$;
revoke execute on function public.shadow_apply(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.shadow_apply(uuid, uuid, jsonb, text) to service_role;

-- =====================================================================
-- Påtryckning
-- =====================================================================

create table public.blackmail (
  id uuid primary key default public.uuid_v7(),
  chronicle_id uuid not null references public.chronicle (id),
  from_character_id uuid not null references public.character (id) on delete cascade,
  from_persona_id uuid not null references public.persona (id),
  to_character_id uuid not null references public.character (id) on delete cascade,
  to_persona_id uuid not null references public.persona (id),
  field text not null,
  secret text not null check (length(secret) between 1 and 200),
  amount integer not null check (amount between 100 and 2000),
  words text not null check (length(words) between 10 and 600),
  status text not null default 'open' check (status in ('open', 'paid', 'refused', 'revealed')),
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index blackmail_to on public.blackmail (to_character_id, status);
create unique index blackmail_one_open on public.blackmail (from_character_id, to_persona_id) where status = 'open';
alter table public.blackmail enable row level security;
-- Läses bara genom my_blackmail, som aldrig lämnar ut den andra sidans rollperson-id. Skrivs bara av spelservern.
revoke all on public.blackmail from anon, authenticated;

create or replace function public.blackmail_send(p_character uuid, p_entry uuid, p_amount_k integer, p_words text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.knowledge_entry;
  v_target uuid;
  v_chronicle uuid;
  v_me uuid := public.active_persona(p_character);
  v_id uuid;
  v_event bigint;
begin
  select * into k from public.knowledge_entry where id = p_entry and observer_character_id = p_character;
  if k.id is null or k.field not in ('jaktmark', 'tillhåll', 'rörelse', 'människa', 'klan', 'alias', 'sire') then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select pe.character_id, c.chronicle_id into v_target, v_chronicle
    from public.persona pe join public.character c on c.id = pe.character_id
   where pe.id = k.persona_id and not c.is_npc;
  if v_target is null or v_target = p_character then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_amount_k not between 1 and 20 or length(trim(p_words)) not between 10 and 600 then
    raise exception 'INVALID' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.blackmail where from_character_id = p_character and to_persona_id = k.persona_id
                                             and status = 'open') then
    raise exception 'ALREADY_PRESSING' using errcode = 'P0001';
  end if;
  insert into public.blackmail (chronicle_id, from_character_id, from_persona_id, to_character_id, to_persona_id, field,
                                secret, amount, words, due_at)
  values (v_chronicle, p_character, v_me, v_target, k.persona_id, k.field, k.value, p_amount_k * 100, trim(p_words),
          now() + interval '48 hours')
  returning id into v_id;
  v_event := public.new_event(v_chronicle, 'blackmail.sent', 'blackmail', v_id, '{}', jsonb_build_object('personaId', v_me));
  perform public.emit(v_event, v_target, null, 'blackmail.received',
                      jsonb_build_object('from', v_me, 'amount', p_amount_k, 'secret', k.value), array[v_me], 'inbox');
  return v_id;
end;
$$;
revoke execute on function public.blackmail_send(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.blackmail_send(uuid, uuid, integer, text) to service_role;

create or replace function public.blackmail_answer(p_character uuid, p_id uuid, p_pay boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.blackmail;
  v_event bigint;
  v_chapter uuid;
begin
  select * into b from public.blackmail where id = p_id and to_character_id = p_character for update;
  if b.id is null or b.status <> 'open' then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  v_chapter := public.current_chapter(b.chronicle_id);
  if p_pay then
    if coalesce((select capital from public.purse where character_id = p_character), 0) < b.amount then
      raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
    end if;
    perform public.purse_add(p_character, v_chapter, 'blackmail', -b.amount, 0, null, 0, 'Betalt för tystnad');
    perform public.purse_add(b.from_character_id, v_chapter, 'blackmail', b.amount, 0, null, 0, 'Betalt för tystnad');
  end if;
  update public.blackmail set status = case when p_pay then 'paid' else 'refused' end, answered_at = now()
   where id = b.id;
  v_event := public.new_event(b.chronicle_id, 'blackmail.answered', 'blackmail', b.id, '{}',
                              jsonb_build_object('personaId', b.to_persona_id));
  perform public.emit(v_event, b.from_character_id, null, 'blackmail.answered',
                      jsonb_build_object('from', b.to_persona_id, 'paid', p_pay, 'amount', b.amount / 100),
                      array[b.to_persona_id], 'inbox');
  return case when p_pay then 'paid' else 'refused' end;
end;
$$;
revoke execute on function public.blackmail_answer(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.blackmail_answer(uuid, uuid, boolean) to service_role;

-- Sprid hemligheten: när målet har vägrat, eller när tiden har gått ut. Hemligheten blir ett rykte och målet syns mer.
create or replace function public.blackmail_reveal(p_character uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.blackmail;
  v_label text;
  v_event bigint;
begin
  select * into b from public.blackmail where id = p_id and from_character_id = p_character for update;
  if b.id is null or not (b.status = 'refused' or (b.status = 'open' and b.due_at < now())) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  update public.blackmail set status = 'revealed', answered_at = coalesce(answered_at, now()) where id = b.id;
  -- Ryktet bär det namn staden känner målet under, och hemligheten. Inte vem som spred det.
  select coalesce(pe.display_name, pe.short_desc) into v_label from public.persona pe where pe.id = b.to_persona_id;
  perform public.seed_rumor(b.chronicle_id, 'någon i staden', v_label || ': ' || lower(b.secret) || '.', 6, null);
  perform public.empire_bump(b.to_character_id, 2);
  v_event := public.new_event(b.chronicle_id, 'blackmail.revealed', 'blackmail', b.id, '{}',
                              jsonb_build_object('system', 'blackmail'));
  perform public.emit(v_event, b.to_character_id, null, 'blackmail.revealed', jsonb_build_object('secret', b.secret),
                      '{}', 'notice');
end;
$$;
revoke execute on function public.blackmail_reveal(uuid, uuid) from public, anon, authenticated;
grant execute on function public.blackmail_reveal(uuid, uuid) to service_role;

-- Påtryckningarna rollen har skickat och fått. Den andra sidan visas så som rollen känner den.
create or replace function public.my_blackmail(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id,
      'mine', b.from_character_id = p_character,
      'other', public.persona_label(p_character, case when b.from_character_id = p_character then b.to_persona_id
                                                     else b.from_persona_id end),
      'secret', b.secret, 'amount', b.amount / 100, 'words', b.words, 'status', b.status, 'due_at', b.due_at,
      'can_reveal', b.from_character_id = p_character and (b.status = 'refused' or (b.status = 'open' and b.due_at < now()))
    ) order by b.created_at desc)
      from public.blackmail b
     where (b.from_character_id = p_character or b.to_character_id = p_character)
       and (b.status = 'open' or b.created_at > now() - interval '14 days')
  ), '[]'::jsonb) end;
$$;
revoke execute on function public.my_blackmail(uuid) from public, anon;
grant execute on function public.my_blackmail(uuid) to authenticated, service_role;

-- Kunskapsposterna får sitt id, så att spelaren kan välja vilken uppgift hon pressar med.
create or replace function public.my_knowledge(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.owns_character(p_character) then null else jsonb_build_object(
    'entries', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'persona_id', k.persona_id, 'field', k.field,
                                                            'value', k.value, 'source', k.source,
                                                            'certainty', k.certainty, 'learned_at', k.learned_at)
                                          order by k.learned_at desc)
                           from public.knowledge_entry k where k.observer_character_id = p_character), '[]'),
    'links', coalesce((select jsonb_agg(jsonb_build_object('a', l.persona_a, 'b', l.persona_b,
                                                          'a_label', public.persona_label(p_character, l.persona_a),
                                                          'b_label', public.persona_label(p_character, l.persona_b),
                                                          'certainty', l.certainty, 'source', l.source)
                                        order by l.created_at desc)
                         from public.persona_link l where l.observer_character_id = p_character), '[]'))
  end;
$$;
