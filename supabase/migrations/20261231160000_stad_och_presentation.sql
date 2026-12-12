-- Björns speltest 12 december.
--
-- 1. En spelare som har börjat om läste påbud, kapitel och platser från sina gamla städer: my_chronicles räknade med
--    städer där kontot bara har en avslutad rollperson. Nu räknas bara städer med en rollperson som inte är avslutad.
-- 2. En öppen audiens dolde presentationsformuläret: my_court gav det senaste ärendet oavsett sort. Nu ger den
--    presentationen, som är det sidan och stegen handlar om.
-- 3. Ett byte som bara blev svagt och yr blev en nyhet om sjukhus. Nyheten följer nu spårets allvar: ett svagt byte
--    (allvar 1) är en småsak som grannen ser, ett som behöver vård (allvar 2) är den gamla nyheten.

create or replace function public.my_chronicles()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct chronicle_id from public.character where account_id = auth.uid() and status <> 'retired';
$$;

create or replace function public.my_court(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then jsonb_build_object(
    'standing', c.court_standing,
    'guest_until', c.guest_until,
    'offices', coalesce((select jsonb_agg(o.kind) from public.mandate m join public.office o on o.id = m.office_id
                          where m.holder_character_id = c.id and m.revoked_at is null), '[]'),
    'case', (select jsonb_build_object('id', cc.id, 'status', cc.status, 'decision', cc.decision,
                                       'decided_by', cc.decided_by_label, 'created_at', cc.created_at)
               from public.court_case cc where cc.subject_character_id = c.id and cc.kind = 'presentation'
              order by cc.created_at desc limit 1)
  ) end
  from public.character c where c.id = p_character;
$$;

-- Nyhetsgeneratorn (från 20261207120000_ensamspel) med allvaret.
create or replace function public.generate_news()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  n integer := 0;
  v_area text;
begin
  for t in select tr.* from game_private.trace tr
            where tr.kind in ('witness', 'recording', 'vessel_harmed', 'vessel_dead') and tr.area_id is not null
              and tr.created_at > now() - interval '2 days'
              and not exists (select 1 from public.news_item ni where ni.trace_id = tr.id) loop
    select name into v_area from public.area where id = t.area_id;
    insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth, trace_id)
    values (t.chronicle_id,
            case t.kind when 'recording' then 'Vinterhamns Tidning, webb' else 'Vinterhamns Tidning' end,
            case t.kind
              when 'witness' then 'Boende i ' || v_area || ' larmar om bråk nattetid'
              when 'recording' then 'Märklig film från ' || v_area || ' sprids i sociala medier'
              when 'vessel_harmed' then case when t.severity >= 2 then 'Ung person hittad medvetslös i ' || v_area
                                             else 'Person tog sig hem ostadig efter natt i ' || v_area end
              else 'Dödsfall i ' || v_area || ': polisen utreder' end,
            case t.kind
              when 'witness' then 'Polisen har inte fått in någon anmälan. Det rör sig troligen om berusade ungdomar.'
              when 'recording' then 'Enligt polisen är filmen tagen i dåligt ljus och visar sannolikt ett slagsmål.'
              when 'vessel_harmed' then case when t.severity >= 2
                then 'Personen fördes till sjukhus med kraftig blodbrist. Läkarna misstänker en okänd drog.'
                else 'En granne såg personen stödja sig mot en husvägg, blek och yr. Hon sa att hon bara hade glömt att äta.' end
              else 'Polisen utesluter inte brott men vill inte spekulera i dödsorsaken.' end,
            t.area_id, jsonb_build_object('trace', t.id, 'kind', t.kind), t.id)
    on conflict (trace_id) do nothing;
    n := n + 1;
  end loop;
  return n;
end;
$$;
