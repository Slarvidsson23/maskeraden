-- Bifigurernas nästa drag: en bifigur gör något själv om ingen har sökt upp henne, och draget syns som en notis
-- i tidningen och en ingång för den som känner henne. Söker någon upp henne i tid händer det inte.
begin;
select plan(6);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e5', 'test25', 'Test');
insert into public.district (id, chronicle_id, slug, name)
values ('00000000-0000-7000-8000-0000000005d1', '00000000-0000-7000-8000-0000000000e5', 'hamnen', 'Hamnen');
insert into public.area (id, district_id, slug, name, status, hunt_difficulty, hunt_capacity, capacity_left)
values ('00000000-0000-7000-8000-0000000005a9', '00000000-0000-7000-8000-0000000005d1', 'kajerna', 'Kajerna', 'vacant', 6, 10, 10);
insert into public.scenario (id, chronicle_id, slug, title, premise, question, kind, status, is_public, public_summary, max_chapters)
values ('00000000-0000-7000-8000-0000000c5025', '00000000-0000-7000-8000-0000000000e5', 'kaj4', 'Kaj 4', 'p', 'q', 'main',
        'active', true, 's', 4);
insert into public.npc (id, chronicle_id, slug, name, kind) values
  ('00000000-0000-7000-8000-0000000c6025', '00000000-0000-7000-8000-0000000000e5', 'ruth', 'Ruth', 'vampire'),
  ('00000000-0000-7000-8000-0000000c7025', '00000000-0000-7000-8000-0000000000e5', 'annika-salo', 'Annika Salo', 'human');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000025aa', 'a25@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a025', '00000000-0000-7000-8000-0000000000e5', '00000000-0000-0000-0000-0000000025aa',
        'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
-- Ada har mött Ruth för tre nätter sedan, och Annika i natt.
insert into public.npc_memory (npc_id, character_id, attitude, updated_at) values
  ('00000000-0000-7000-8000-0000000c6025', '00000000-0000-7000-8000-00000000a025', 1, now() - interval '3 days'),
  ('00000000-0000-7000-8000-0000000c7025', '00000000-0000-7000-8000-00000000a025', 0, now());

insert into public.scenario_agenda (scenario_id, actor_label, intent, due_at, effects, npc_slug, quiet_nights, move_key) values
  ('00000000-0000-7000-8000-0000000c5025', 'Ruth, sheriff', 'Ruth ber om en tjänst inför vittnen.', now() - interval '1 minute',
   '[{"type": "paper", "headline": "Civilklädd kvinna frågar efter nattskiftet", "area": "kajerna", "body": "b"},
     {"type": "opening", "key": "ruth.tjansten", "from": "Ruth, sheriff", "npc": "ruth", "audience": "knows_npc", "nights": 2,
      "title": "En tjänst inför vittnen", "text": "Ruth ber högt om en tjänst."}]',
   'ruth', 2, 'ruth.tjansten'),
  ('00000000-0000-7000-8000-0000000c5025', 'Annika Salo', 'Annika frågar igen.', now() - interval '1 minute',
   '[{"type": "paper", "headline": "Hamninspektör uteblev", "body": "b"}]',
   'annika-salo', 1, 'annika.samma-fraga');

select is(public.run_scenario_agendas(), 1, 'ett drag blev av');
select is((select status from public.scenario_agenda where move_key = 'ruth.tjansten' and scenario_id = '00000000-0000-7000-8000-0000000c5025'), 'done',
  'ingen har sökt upp Ruth på två nätter, så hon gör sitt drag');
select is((select status from public.scenario_agenda where move_key = 'annika.samma-fraga' and scenario_id = '00000000-0000-7000-8000-0000000c5025'), 'prevented',
  'Ada mötte Annika i natt, så Annika behövde inte fråga igen');
select is((select headline from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000e5'),
  'Civilklädd kvinna frågar efter nattskiftet', 'draget syns i tidningen');
select ok(exists (select 1 from public.opening_recipient r join public.opening o on o.id = r.opening_id
                   where r.character_id = '00000000-0000-7000-8000-00000000a025' and o.key = 'ruth.tjansten' and o.chronicle_id = '00000000-0000-7000-8000-0000000000e5'),
  'och den som känner Ruth får en ingång');
select is((select truth ->> 'by' from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000e5'),
  'Ruth, sheriff', 'vem som låg bakom stannar i källdatan');

select * from finish();
rollback;
