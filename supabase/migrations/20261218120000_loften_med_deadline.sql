-- Löften med deadline. Ett löfte är en fördröjd följd vars första effekt är ett villkor: är flaggan satt när
-- följden förfaller har löftet hållits, och ingenting händer utom att rollen får veta det. Annars bryts det, och
-- resten av effekterna verkställs. Till dess står löftet bland rollens egna löften.

create or replace function public.run_delayed_consequences()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  n integer := 0;
  v_event bigint;
  v_chronicle uuid;
  v_kept boolean;
  v_promise boolean;
begin
  for d in select * from public.delayed_consequence where done_at is null and run_at <= now()
            for update skip locked loop
    v_promise := d.effects -> 0 ->> 'type' = 'unless';
    v_kept := v_promise and coalesce((select value from public.character_flag
                                       where character_id = d.character_id and key = d.effects -> 0 ->> 'flag'), false);
    if not v_kept then
      perform public.apply_story_effects(d.character_id, case when v_promise then d.effects - 0 else d.effects end,
                                         d.area_slug, d.blood_max, d.title, d.source);
    end if;
    update public.delayed_consequence set done_at = now() where id = d.id;
    select chronicle_id into v_chronicle from public.character where id = d.character_id;
    if v_kept then
      v_event := public.new_event(v_chronicle, 'story.promise_kept', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.promise_kept',
                          jsonb_build_object('title', d.title, 'text', d.effects -> 0 ->> 'promise'), '{}', 'notice');
    elsif d.note <> '' then
      v_event := public.new_event(v_chronicle, 'story.later', 'character', d.character_id, '{}',
                                  jsonb_build_object('system', 'story'));
      perform public.emit(v_event, d.character_id, null, 'story.later', jsonb_build_object('title', d.title, 'text', d.note),
                          '{}', 'notice');
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Rollens löften som ännu inte har förfallit. Bara de egna.
create or replace function public.my_promises(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'text', d.effects -> 0 ->> 'promise', 'due_at', d.run_at, 'title', d.title,
    'kept', coalesce((select f.value from public.character_flag f
                       where f.character_id = p_character and f.key = d.effects -> 0 ->> 'flag'), false))
    order by d.run_at), '[]'::jsonb)
  from public.delayed_consequence d
  where d.character_id = p_character and d.done_at is null and d.effects -> 0 ->> 'type' = 'unless'
    and public.owns_character(p_character);
$$;
revoke execute on function public.my_promises(uuid) from public, anon;
grant execute on function public.my_promises(uuid) to authenticated, service_role;
