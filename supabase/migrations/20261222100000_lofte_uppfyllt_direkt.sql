-- Omtestet 7 december (R1): ett uppfyllt löfte låg kvar som kommande i kompassen tills fristen gick ut, eftersom
-- löftet bara avgjordes när den fördröjda följden kördes. Nu avgörs det i samma ögonblick som flaggan sätts: följden
-- markeras som klar, rollen får veta att hon höll löftet, och kompassen, telefonen och löfteslistan läser samma status.
-- Ett löfte som inte hålls avgörs som förut när fristen går ut.

create or replace function public.promise_kept_now()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  v_event bigint;
  v_chronicle uuid;
begin
  if not new.value then
    return new;
  end if;
  select chronicle_id into v_chronicle from public.character where id = new.character_id;
  for d in select * from public.delayed_consequence
            where character_id = new.character_id and done_at is null
              and effects -> 0 ->> 'type' = 'unless' and effects -> 0 ->> 'flag' = new.key
            for update loop
    update public.delayed_consequence set done_at = now() where id = d.id;
    v_event := public.new_event(v_chronicle, 'story.promise_kept', 'character', d.character_id, '{}',
                                jsonb_build_object('system', 'story'));
    perform public.emit(v_event, d.character_id, null, 'story.promise_kept',
                        jsonb_build_object('title', d.title, 'text', d.effects -> 0 ->> 'promise'), '{}', 'notice');
  end loop;
  return new;
end;
$$;
revoke execute on function public.promise_kept_now() from public, anon, authenticated;

drop trigger if exists promise_kept_now on public.character_flag;
create trigger promise_kept_now
  after insert or update of value on public.character_flag
  for each row execute function public.promise_kept_now();

-- Löften som redan är hållna men ännu står kvar avgörs nu.
update public.character_flag f set value = true
 where f.value
   and exists (select 1 from public.delayed_consequence d
                where d.character_id = f.character_id and d.done_at is null
                  and d.effects -> 0 ->> 'type' = 'unless' and d.effects -> 0 ->> 'flag' = f.key);
