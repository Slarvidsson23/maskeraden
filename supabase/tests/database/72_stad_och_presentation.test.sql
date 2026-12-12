-- Björns speltest: en avslutad rollperson ger ingen läsrätt i sin gamla stad, och en öppen audiens döljer inte
-- presentationen.
begin;
select plan(6);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000f2', 'gamla-72', 'Gamla staden');
insert into public.edict (chronicle_id, issuer_label, title, body)
values ('00000000-0000-7000-8000-0000000000f2', 'Fursten', 'Gammalt påbud', 'Från förra staden.');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000072aa', 'a72@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a072', '00000000-0000-7000-8000-0000000000f2', '00000000-0000-0000-0000-0000000072aa',
        'vampire', 'retired', 'brujah', 13, 'newcomer', false, 'fledgling'),
       ('00000000-0000-7000-8000-00000000b072', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000072aa',
        'vampire', 'active', 'brujah', 13, 'newcomer', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000b0072', '00000000-0000-7000-8000-00000000b072', 'Sanna', 'en kvinna', true);
select public.request_audience('00000000-0000-7000-8000-00000000b072', 'Jag vill tala med furstinnan.');

-- Ett svagt byte är ingen sjukhusnyhet; ett som behövde vård är det.
insert into game_private.trace (chronicle_id, kind, severity, area_id)
select '01938000-0000-7000-8000-000000000001', 'vessel_harmed', v.sev, (select a.id from public.area a
  join public.district d on d.id = a.district_id where d.chronicle_id = '01938000-0000-7000-8000-000000000001' limit 1)
  from (values (1), (2)) v (sev);
select public.generate_news();
select ok(exists (select 1 from public.news_item n join game_private.trace t on t.id = n.trace_id
                   where t.severity = 1 and n.body not like '%sjukhus%'), 'svag och yr blir ingen sjukhusnyhet');
select ok(exists (select 1 from public.news_item n join game_private.trace t on t.id = n.trace_id
                   where t.severity = 2 and n.body like '%sjukhus%'), 'den som behövde vård blir det');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000072aa';
select is((select count(*)::int from public.edict where title = 'Gammalt påbud'), 0,
          'påbud från en stad där rollpersonen är avslutad syns inte');
select ok('01938000-0000-7000-8000-000000000001'::uuid in (select public.my_chronicles()), 'den levande stadens syns');
select ok(not ('00000000-0000-7000-8000-0000000000f2'::uuid in (select public.my_chronicles())), 'den gamla gör det inte');
select is(public.my_court('00000000-0000-7000-8000-00000000b072') -> 'case', 'null'::jsonb,
          'en öppen audiens är inte en presentation');

select * from finish();
rollback;
