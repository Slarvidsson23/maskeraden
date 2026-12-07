-- Personakten fördjupad (steg 15). Relationen får fyra sidor, som kontaktkortet i Förvaltningen: inställning
-- (sympati), förtroende (tilltro), respekt och lojalitet. Berättelserna läser och skriver alla fyra.

alter table public.npc_memory
  add column respect smallint not null default 0 check (respect between -3 and 3),
  add column loyalty smallint not null default 0 check (loyalty between -3 and 3);

drop function public.relate(uuid, text, integer, text, text);
create or replace function public.relate(
  p_character uuid, p_npc text, p_trust integer, p_belief text, p_note text, p_respect integer default 0,
  p_loyalty integer default 0
)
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
         respect = greatest(-3, least(3, m.respect + coalesce(p_respect, 0))),
         loyalty = greatest(-3, least(3, m.loyalty + coalesce(p_loyalty, 0))),
         beliefs = case
           when p_belief is null or p_belief = '' then m.beliefs
           when left(p_belief, 1) = '-' then array_remove(m.beliefs, substr(p_belief, 2))
           when p_belief = any (m.beliefs) then m.beliefs
           else m.beliefs || p_belief end,
         updated_at = now()
   where m.npc_id = v_npc and m.character_id = p_character;
end;
$$;
revoke execute on function public.relate(uuid, text, integer, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.relate(uuid, text, integer, text, text, integer, integer) to service_role;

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
                              'respect', m.respect, 'loyalty', m.loyalty,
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
           'respect', m.respect, 'loyalty', m.loyalty, 'marks', to_jsonb(m.marks),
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
