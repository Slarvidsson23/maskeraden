-- Spelledningens kö: ärendets slag, och tips när sheriffen är en bifigur eller ämbetet är ledigt.

create or replace function public.staff_queue(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'presentations', coalesce((
      select jsonb_agg(jsonb_build_object('id', cc.id, 'kind', cc.kind, 'name', p.display_name, 'short_desc', p.short_desc,
                                          'claim', cc.claim, 'opened_by', cc.opened_by_label,
                                          'created_at', cc.created_at) order by cc.created_at)
      from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
      where cc.chronicle_id = p_chronicle and cc.status = 'open' and cc.kind <> 'summons'
        -- Ärenden som en spelare med mandat själv kan avgöra syns ändå, så att spelledningen kan hjälpa till.
      ), '[]'),
    'tips', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'body', t.body,
                                          'from', case when t.anonymous then null else fp.display_name end,
                                          'created_at', t.created_at) order by t.created_at)
      from public.tip t left join public.persona fp on fp.id = t.from_persona_id
      where t.chronicle_id = p_chronicle and t.handled_at is null
        and coalesce((select c.is_npc from public.character c where c.id = public.sheriff_of(p_chronicle)), true)), '[]'),
    'humanity', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'name', p.display_name, 'card', a.card_id,
                                          'view', a.result_view, 'created_at', a.created_at) order by a.created_at)
      from public.action a
      join game_private.action_outcome ao on ao.action_id = a.id
      join public.persona p on p.id = a.actor_persona_id
      join public.character c on c.id = a.actor_character_id
      where c.chronicle_id = p_chronicle and (ao.outcome ->> 'humanityCheck')::boolean
        and not exists (select 1 from public.staff_resolution r where r.kind = 'humanity' and r.ref_id = a.id)), '[]'),
    'traces', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'severity', t.severity, 'payload', t.payload,
                                          'created_at', t.created_at) order by t.created_at)
      from game_private.trace t
      where t.chronicle_id = p_chronicle
        and not exists (select 1 from public.staff_resolution r where r.kind = 'trace' and r.ref_id = t.id)), '[]'),
    'scenarios', coalesce((
      select jsonb_agg(jsonb_build_object('id', sc.id, 'title', sc.title, 'proposal', sc.end_proposal))
      from public.scenario sc where sc.chronicle_id = p_chronicle and sc.end_proposal is not null
                                and sc.status = 'active'), '[]'),
    'contests', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'subject', ps.display_name, 'issuer', m.issuer_label,
                                          'label', m.label, 'event', m.event_text, 'reason', m.contest_reason))
      from public.status_marker m join public.persona ps on ps.id = m.subject_persona_id
      where m.chronicle_id = p_chronicle and m.status = 'contested'), '[]'),
    'boons', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'creditor', pc.display_name, 'debtor', pd.display_name,
                                          'level', b.level, 'terms', b.terms, 'request', b.request,
                                          'response', b.response))
      from public.boon b join public.persona pc on pc.id = b.creditor_persona_id
      join public.persona pd on pd.id = b.debtor_persona_id
      where b.chronicle_id = p_chronicle and b.status = 'disputed'), '[]'),
    'merits', coalesce((
      select jsonb_agg(jsonb_build_object('character_id', s.character_id, 'name', p.display_name,
                                          'id', m ->> 'id', 'kind', k.kind) order by p.display_name)
      from public.character_sheet s
      join public.character c on c.id = s.character_id and c.chronicle_id = p_chronicle
      join public.persona p on p.character_id = c.id and p.is_primary
      cross join lateral (select 'merit' as kind, x as m from jsonb_array_elements(s.merits) x
                          union all select 'flaw', y from jsonb_array_elements(s.flaws) y) k(kind, m)
      where (m ->> 'approved') is null), '[]'),
    'reports', coalesce((
      select jsonb_agg(jsonb_build_object('id', rp.id, 'reason', rp.reason, 'template', o.template, 'params', o.params,
                                          'reporter', a.signum, 'created_at', rp.created_at) order by rp.created_at)
      from public.report rp
      join public.observation o on o.id = rp.observation_id
      join public.account a on a.id = rp.reporter_account_id
      where rp.status = 'open'), '[]')
  );
$$;

revoke execute on function public.staff_queue(uuid) from public, anon, authenticated;
grant execute on function public.staff_queue(uuid) to service_role;
