-- Berättelserna kan läsa hur ett scenario avgjordes, inte bara att det är avgjort. Epilogen till kaj 4 väljer då
-- det som faktiskt hände i stället för att gissa från vem som har ämbetet. Utfallet är offentligt: det har redan
-- gått ut som nyhet när scenariot avgjordes.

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
