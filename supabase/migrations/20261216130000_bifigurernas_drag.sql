-- Bifigurernas nästa drag. En bifigur som har ett mål för veckan gör något själv om ingen söker upp henne:
-- en notis i tidningen, ett rykte, en ingång för den som känner henne. Söker någon upp henne i tid händer det inte.
-- Draget syns i världen innan det blir en uppgift, och ingen får veta vem som hann före.

alter table public.scenario_agenda add column npc_slug text,
                                   -- Hur många nätter före draget som ett möte med bifiguren förhindrar det.
                                   add column quiet_nights smallint,
                                   add column move_key text;
create unique index scenario_agenda_move on public.scenario_agenda (scenario_id, move_key) where move_key is not null;

create or replace function public.run_scenario_agendas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  a record;
  n integer := 0;
begin
  for a in select g.*, s.chronicle_id from public.scenario_agenda g join public.scenario s on s.id = g.scenario_id
            where g.status = 'pending' and g.due_at <= now() and s.status = 'active'
            for update of g skip locked loop
    -- Har någon sökt upp bifiguren under de sista nätterna före draget, behövs det inte.
    if a.npc_slug is not null and a.quiet_nights is not null and exists (
         select 1 from public.npc_memory m join public.npc n on n.id = m.npc_id
          where n.chronicle_id = a.chronicle_id and n.slug = a.npc_slug
            and m.updated_at >= a.due_at - make_interval(days => a.quiet_nights)) then
      update public.scenario_agenda set status = 'prevented', done_at = now() where id = a.id;
      continue;
    end if;
    perform public.apply_world_effects(a.scenario_id, a.effects, a.actor_label);
    update public.scenario_agenda set status = 'done', done_at = now() where id = a.id;
    n := n + 1;
  end loop;
  return n;
end;
$$;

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
      -- En kort notis i tidningen. Vardaglig, och sanningen bakom stannar på servern.
      when 'paper' then
        insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
        values (v_s.chronicle_id, coalesce(e ->> 'medium', 'Vinterhamns Tidning'), e ->> 'headline',
                coalesce(e ->> 'body', ''),
                (select a.id from public.area a join public.district d on d.id = a.district_id
                  where d.chronicle_id = v_s.chronicle_id and a.slug = e ->> 'area'),
                jsonb_build_object('scenario', v_s.slug, 'by', p_label));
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
