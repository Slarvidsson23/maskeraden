-- Spelledningens kö får scenarier som föreslås avslutas, bestridda statusmarkörer och utestående tjänsteskulder.

create or replace function public.staff_queue(p_chronicle uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'presentations', coalesce((
      select jsonb_agg(jsonb_build_object('id', cc.id, 'name', p.display_name, 'short_desc', p.short_desc,
                                          'claim', cc.claim, 'created_at', cc.created_at) order by cc.created_at)
      from public.court_case cc join public.persona p on p.id = cc.subject_persona_id
      where cc.chronicle_id = p_chronicle and cc.status = 'open'), '[]'),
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

-- Sanktioner gäller i spelet: ett avstängt konto kan inte göra något som kostar nattens tid.
create or replace function public.touch_night(p_character uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.character;
  v_night uuid;
  v_row public.character_night;
  v_blood smallint;
  v_event bigint;
  v_paused boolean;
  v_prev public.character_night;
begin
  select * into v_char from public.character where id = p_character;
  if v_char.id is null or v_char.status <> 'active' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Ett avstängt konto spelar inte. Spelaren får besked om hur länge.
  if v_char.account_id is not null and public.account_blocked(v_char.account_id) is not null then
    raise exception 'SUSPENDED' using errcode = 'P0001';
  end if;
  v_night := public.current_night(v_char.chronicle_id);
  insert into public.character_night (character_id, night_id) values (p_character, v_night)
  on conflict do nothing
  returning * into v_row;
  if v_row.character_id is null then
    select * into v_row from public.character_night where character_id = p_character and night_id = v_night;
    select blood_cur into v_blood from public.character_sheet where character_id = p_character;
    return jsonb_build_object('night_id', v_night, 'hours_left', v_row.hours_left, 'charged', false, 'blood', v_blood);
  end if;

  -- Förra natten rollpersonen var aktiv: överblivna timmar går till rutiner.
  select * into v_prev from public.character_night
   where character_id = p_character and night_id <> v_night
   order by first_active_at desc limit 1;

  -- Ny natt för rollpersonen. Under ett pauskapitel dras ingen nattkostnad.
  select c.kind = 'pause' into v_paused from public.night n join public.chapter c on c.id = n.chapter_id
   where n.id = v_night;
  update public.character_sheet
     set blood_cur = greatest(0, blood_cur - case when coalesce(v_paused, false) then 0 else 1 end)
   where character_id = p_character
  returning blood_cur into v_blood;
  update public.character_night set blood_paid = not coalesce(v_paused, false)
   where character_id = p_character and night_id = v_night;

  v_event := public.new_event(v_char.chronicle_id, 'night.awake', 'character', p_character,
                              jsonb_build_object('night', v_night), jsonb_build_object('characterId', p_character));
  perform public.emit(v_event, p_character, null, 'night.awake',
                      jsonb_build_object('blood', v_blood, 'cost', case when coalesce(v_paused, false) then 0 else 1 end,
                                         'hours', 6),
                      '{}', 'feed');
  if v_blood <= 2 then
    perform public.emit(v_event, p_character, null, 'night.hungry', jsonb_build_object('blood', v_blood), '{}', 'notice');
  end if;
  return jsonb_build_object('night_id', v_night, 'hours_left', 6, 'charged', true, 'blood', v_blood,
                            'prev_night_id', v_prev.night_id, 'prev_hours_left', v_prev.hours_left);
end;
$$;

-- Utanför roll gäller avstängningen också.
create or replace function public.post_ooc(p_account uuid, p_channel text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if public.account_blocked(p_account) is not null then
    raise exception 'SUSPENDED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.ooc_post where account_id = p_account and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into public.ooc_post (account_id, channel, body) values (p_account, p_channel, p_body) returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.post_ooc(uuid, text, text) from public, anon, authenticated;
grant execute on function public.post_ooc(uuid, text, text) to service_role;
revoke execute on function public.touch_night(uuid) from public, anon, authenticated;
grant execute on function public.touch_night(uuid) to service_role;
