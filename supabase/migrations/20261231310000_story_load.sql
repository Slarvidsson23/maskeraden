-- Svarstiderna (granskningen 13 december): spelservern läste rollens läge med sjutton anrop åt gången inför varje
-- val, och en gång till efter. Mätningen i drift visade att läsningen och omläsningen står för det mesta av svanen
-- (90 % av valen under 3,4 s, de långsammaste 20–40 s). Här läses allt i ett enda anrop.
--
-- Samma källor och samma urval som förut. Bara spelservern får anropa funktionen; inget når klienten.
create or replace function public.story_load(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'character', (
      select to_jsonb(x) from (
        select c.id, c.kind, c.chronicle_id, c.true_clan, c.true_generation, c.temp_generation,
               c.disciplines_locked, c.domitor_character_id, c.content_limits, c.ambition, c.tie_name,
               c.tie_relation, c.tie_state, c.tie_threat, c.concept, c.convictions, c.languages, c.literate,
               c.estate, jsonb_build_object('era', ch.era) as chronicle
        from public.character c
        left join public.chronicle ch on ch.id = c.chronicle_id
        where c.id = p_character
      ) x
    ),
    'sheet', (select to_jsonb(s) from public.character_sheet s where s.character_id = p_character),
    'flags', public.my_flags(p_character),
    'world', public.story_world(p_character),
    'insights', coalesce((select jsonb_agg(jsonb_build_object('key', i.key)) from public.insight i
                          where i.character_id = p_character), '[]'::jsonb),
    'owned', coalesce((select jsonb_agg(jsonb_build_object('slug', b.slug, 'level', b.level,
                         'keeper_loyalty', b.keeper_loyalty, 'extraction', b.extraction))
                       from public.business b where b.owner_character_id = p_character), '[]'::jsonb),
    'open_clans', to_jsonb(public.open_clans(p_character)),
    'vows', coalesce((select jsonb_agg(jsonb_build_object('key', v.key)) from public.vow v
                      where v.character_id = p_character and v.broken_at is null), '[]'::jsonb),
    'broken', coalesce((select jsonb_agg(jsonb_build_object('key', v.key)) from public.vow v
                        where v.character_id = p_character and v.broken_at is not null), '[]'::jsonb),
    'legacy', public.legacy_for(p_character),
    'items', coalesce((select jsonb_agg(jsonb_build_object('key', it.key, 'state', it.state, 'wear', it.wear))
                       from public.item it where it.holder_character_id = p_character), '[]'::jsonb),
    'conditions', coalesce((select jsonb_agg(jsonb_build_object('kind', cc.kind, 'by_label', cc.by_label))
                            from public.character_condition cc
                            where cc.character_id = p_character and cc.ended_at is null), '[]'::jsonb),
    'ensemble', public.ensemble_for(p_character)
  );
$$;

revoke execute on function public.story_load(uuid) from public, anon, authenticated;
grant execute on function public.story_load(uuid) to service_role;
