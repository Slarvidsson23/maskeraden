-- Säsong noll och övertygelserna (Björn, 12 december). Rollen bär det hon fortfarande tror på, med läget det har
-- (håller, sviktar, brusten) och natten det prövades senast; spelservern prövar det mot handlingsloggen vid vilan.
-- Ursprunget från Säsong noll (skaparen, skälet till att hon kom till hovet och valen) står på rollen. Bara rollens
-- egen spelare läser rollens rad (character_read_own).

alter table public.character
  add column convictions jsonb not null default '[]'::jsonb,
  add column origin jsonb;

-- Rollerna som redan finns får två övertygelser ur sitt koncept.
update public.character c
   set convictions = jsonb_build_array(
         jsonb_build_object('key', x.a, 'state', 'lever', 'checked', current_date),
         jsonb_build_object('key', x.b, 'state', 'lever', 'checked', current_date))
  from (values
    ('hamnarbetaren', 'inte-de-svaga', 'staden-ar-min'),
    ('konststaderskan', 'fortfarande-jag', 'sanningen'),
    ('lakarstudenten', 'ingen-ska-do', 'aldrig-mot-bandet'),
    ('polisen', 'halla-ord', 'inte-de-svaga'),
    ('influencern', 'fortfarande-jag', 'ingen-ager-mig'),
    ('arvtagaren', 'halla-ord', 'staden-ar-min'),
    ('sjukskoterskan', 'ingen-ska-do', 'fortfarande-jag'),
    ('journalisten', 'sanningen', 'ingen-ager-mig')
  ) as x(concept, a, b)
 where c.concept = x.concept and c.is_npc = false and c.convictions = '[]'::jsonb;

-- Övertygelsernas nya läge, notiserna om det som hände, och Vilja tillbaka när en hel övertygelse hölls.
create or replace function public.convictions_save(
  p_character uuid, p_convictions jsonb, p_events jsonb, p_willpower integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb;
  v_event bigint;
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  update public.character set convictions = coalesce(p_convictions, '[]'::jsonb) where id = p_character;
  if coalesce(p_willpower, 0) > 0 then
    update public.character_sheet
       set willpower_cur = least(willpower_perm, willpower_cur + p_willpower)
     where character_id = p_character;
  end if;
  for r in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) loop
    v_event := public.new_event(v_chronicle, 'inner.conviction', 'character', p_character, '{}',
                                jsonb_build_object('system', 'inner'));
    perform public.emit(v_event, p_character, null, 'inner.conviction', r, '{}', 'notice');
  end loop;
end;
$$;
revoke execute on function public.convictions_save(uuid, jsonb, jsonb, integer) from public, anon, authenticated;
grant execute on function public.convictions_save(uuid, jsonb, jsonb, integer) to service_role;
