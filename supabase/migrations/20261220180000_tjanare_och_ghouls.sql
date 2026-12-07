-- Tjänare och ghouls (steg 8). Rollens egna människor, med uppdrag som verkställs medan hon vilar. En ghoul har
-- druckit hennes blod och behöver det minst en gång i veckan. En ghoul kan vara godkänd av hovet, eller hemlig.

create table public.retainer (
  id uuid primary key default public.uuid_v7(),
  character_id uuid not null references public.character (id) on delete cascade,
  key text not null,
  name text not null,
  who text not null default '',
  kind text not null check (kind in ('servant', 'ghoul')),
  approved boolean not null default false,
  loyalty smallint not null default 3 check (loyalty between 0 and 5),
  skills jsonb not null default '{}',
  task text check (task in ('spana', 'tjana', 'vakta', 'blod')),
  target text,
  fed_on date,
  status text not null default 'active' check (status in ('active', 'lost')),
  last_report text,
  created_at timestamptz not null default now(),
  unique (character_id, key)
);
alter table public.retainer enable row level security;
-- Läses bara genom my_retainers. Skrivs bara av spelservern.
revoke all on public.retainer from anon, authenticated;

alter table public.economy_ledger drop constraint if exists economy_ledger_kind_check;
alter table public.economy_ledger add constraint economy_ledger_kind_check
  check (kind in ('yield', 'tithe_paid', 'tithe_received', 'income', 'upkeep', 'spoiled', 'gift', 'start', 'business',
                  'purchase', 'tend', 'expand', 'challenge', 'salon', 'hunt', 'blackmail', 'secret', 'retainer'));

create or replace function public.my_retainers(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'key', r.key, 'name', r.name, 'who', r.who, 'kind', r.kind, 'approved', r.approved,
           'loyalty', r.loyalty, 'skills', r.skills, 'task', r.task, 'target', r.target, 'status', r.status,
           'unfed_nights', case when r.kind = 'ghoul' and r.fed_on is not null
                                then public.character_date(p_character) - r.fed_on end,
           'last_report', r.last_report) order by r.created_at), '[]')
    from public.retainer r
   where r.character_id = p_character and public.owns_character(p_character);
$$;
revoke execute on function public.my_retainers(uuid) from public, anon;
grant execute on function public.my_retainers(uuid) to authenticated, service_role;

-- Ta in en tjänare (mot lön i kapital) eller gör någon till ghoul (mot en blodpoäng). En godkänd ghoul kostar en
-- tjänst hos seneschalen; en hemlig kostar ingenting, så länge ingen märker den.
create or replace function public.retainer_recruit(
  p_character uuid, p_key text, p_name text, p_who text, p_kind text, p_approved boolean, p_skills jsonb,
  p_wage_k integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_carl_persona uuid;
  v_carl_character uuid;
begin
  if (select count(*) from public.retainer where character_id = p_character and status = 'active') >= 3 then
    raise exception 'TOO_MANY_RETAINERS' using errcode = 'P0001';
  end if;
  if p_kind = 'servant' then
    if coalesce((select capital from public.purse where character_id = p_character), 0) < p_wage_k * 100 then
      raise exception 'INSUFFICIENT_CAPITAL' using errcode = 'P0001';
    end if;
    perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'retainer', -p_wage_k * 100, 0, null,
                             0, p_name || ' började arbeta för dig');
  else
    update public.character_sheet set blood_cur = blood_cur - 1 where character_id = p_character and blood_cur >= 1;
    if not found then
      raise exception 'INSUFFICIENT_BLOOD' using errcode = 'P0001';
    end if;
  end if;
  perform public.spend_hours(p_character, 1);
  insert into public.retainer (character_id, key, name, who, kind, approved, skills, fed_on)
  values (p_character, p_key, p_name, p_who, p_kind, p_kind = 'ghoul' and p_approved, p_skills,
          case when p_kind = 'ghoul' then public.character_date(p_character) end)
  on conflict (character_id, key) do update
     set kind = excluded.kind, approved = excluded.approved, status = 'active', loyalty = 3, fed_on = excluded.fed_on,
         task = null, target = null
  returning id into v_id;
  if p_kind = 'ghoul' and p_approved then
    select pe.id, pe.character_id into v_carl_persona, v_carl_character
      from public.npc n join public.persona pe on pe.id = n.persona_id
     where n.chronicle_id = v_chronicle and n.slug = 'carl-holm';
    if v_carl_character is not null then
      insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id,
                               debtor_persona_id, level, terms, proposed_by, status, secret, history)
      values (v_chronicle, v_carl_character, v_carl_persona, p_character, public.active_persona(p_character), 'trivial',
              'Seneschalen skrev in ' || p_name || ' som din ghoul', 'creditor', 'active', true,
              jsonb_build_array(jsonb_build_object('at', now(), 'what', 'Ghoul godkänd av hovet')));
    end if;
  end if;
  return v_id;
end;
$$;
revoke execute on function public.retainer_recruit(uuid, text, text, text, text, boolean, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.retainer_recruit(uuid, text, text, text, text, boolean, jsonb, integer) to service_role;

create or replace function public.retainer_assign(p_character uuid, p_id uuid, p_task text, p_target text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.retainer set task = p_task, target = case when p_task = 'spana' then p_target end
   where id = p_id and character_id = p_character and status = 'active'
     and (p_task is distinct from 'blod' or kind = 'ghoul');
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.retainer_assign(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.retainer_assign(uuid, uuid, text, text) to service_role;

-- Ge en ghoul blod: en blodpoäng, och hen är mätt en vecka till och litar lite mer på dig.
create or replace function public.retainer_feed(p_character uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.retainer where id = p_id and character_id = p_character and kind = 'ghoul'
                  and status = 'active') then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  update public.character_sheet set blood_cur = blood_cur - 1 where character_id = p_character and blood_cur >= 1;
  if not found then
    raise exception 'INSUFFICIENT_BLOOD' using errcode = 'P0001';
  end if;
  update public.retainer set fed_on = public.character_date(p_character), loyalty = least(5, loyalty + 1)
   where id = p_id;
end;
$$;
revoke execute on function public.retainer_feed(uuid, uuid) from public, anon, authenticated;
grant execute on function public.retainer_feed(uuid, uuid) to service_role;

-- Spelservern har slagit för natten: här bokförs vad tjänaren gjorde. p_dossier är en rad till en akt
-- ({npc, field, secret_key, body, value, gives}) när hen har spanat.
create or replace function public.retainer_report(
  p_character uuid, p_id uuid, p_text text, p_capital_k integer, p_blood integer, p_blood_max integer,
  p_loyalty integer, p_lost boolean, p_noticed boolean, p_dossier jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.retainer;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_npc uuid;
  v_event bigint;
begin
  select * into r from public.retainer where id = p_id and character_id = p_character for update;
  if r.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  update public.retainer
     set last_report = p_text, loyalty = greatest(0, least(5, loyalty + coalesce(p_loyalty, 0))),
         status = case when p_lost then 'lost' else status end,
         task = case when p_lost then null else task end
   where id = p_id;
  if coalesce(p_capital_k, 0) > 0 then
    perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'retainer', p_capital_k * 100, 0, null,
                             0, r.name || ' tjänade pengar åt dig');
  end if;
  if coalesce(p_blood, 0) > 0 then
    update public.character_sheet set blood_cur = least(p_blood_max, blood_cur + p_blood)
     where character_id = p_character;
  end if;
  if p_dossier is not null then
    select n.id into v_npc from public.npc n
     where n.chronicle_id = v_chronicle and n.slug = p_dossier ->> 'npc';
    if v_npc is not null then
      insert into public.npc_dossier_fact (character_id, npc_id, field, secret_key, body, value, gives)
      values (p_character, v_npc, p_dossier ->> 'field', coalesce(p_dossier ->> 'secret_key', ''), p_dossier ->> 'body',
              (p_dossier ->> 'value')::smallint, p_dossier ->> 'gives')
      on conflict do nothing;
    end if;
  end if;
  if p_noticed then
    perform public.relate(p_character, 'ruth', -1, 'håller ghouls i smyg', 'Fick veta att du har en ghoul som hovet inte känner till.');
  end if;
  v_event := public.new_event(v_chronicle, 'retainer.report', 'character', p_character, '{}',
                              jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'retainer.report',
                      jsonb_build_object('text', p_text, 'lost', p_lost, 'name', r.name, 'noticed', p_noticed), '{}',
                      'feed');
end;
$$;
revoke execute on function public.retainer_report(uuid, uuid, text, integer, integer, integer, integer, boolean, boolean, jsonb)
  from public, anon, authenticated;
grant execute on function public.retainer_report(uuid, uuid, text, integer, integer, integer, integer, boolean, boolean, jsonb)
  to service_role;

-- En tjänare som vaktar håller undan den som vill slå tillbaka medan rollen sover.
create or replace function public.npc_strike_back(p_character uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
  v_guard text := (select name from public.retainer
                    where character_id = p_character and status = 'active' and task = 'vakta' limit 1);
  v_cost integer;
  v_event bigint;
  v_count integer := 0;
begin
  for r in select m.npc_id, n.name from public.npc_memory m join public.npc n on n.id = m.npc_id
            where m.character_id = p_character and 'hämnas' = any (m.marks) loop
    v_cost := case when v_guard is not null then 0
                   else least(200, greatest(0, coalesce((select capital from public.purse
                                                          where character_id = p_character), 0))) end;
    if v_cost > 0 then
      perform public.purse_add(p_character, public.current_chapter(v_chronicle), 'secret', -v_cost, 0, null, 0,
                               r.name || ' slog tillbaka');
    end if;
    update public.npc_memory set marks = array_replace(marks, 'hämnas', 'har hämnats'), updated_at = now()
     where npc_id = r.npc_id and character_id = p_character;
    v_event := public.new_event(v_chronicle, 'npc.struck_back', 'character', p_character, '{}',
                                jsonb_build_object('characterId', p_character));
    perform public.emit(v_event, p_character, null, 'npc.struck_back',
                        jsonb_build_object('npc', r.name, 'cost', v_cost / 100, 'guard', v_guard), '{}', 'feed');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
