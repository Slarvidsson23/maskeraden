-- Skattjakten: ledtrådar i ordning när man kommer till platserna, att lämna fram fyndet, priset och att ingen ser
-- någon annans framsteg.
begin;
select plan(13);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e9', 'test29', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000009c1', '00000000-0000-7000-8000-0000000000e9', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.place (id, chronicle_id, slug, name, kind) values
  ('00000000-0000-7000-8000-0000000009b1', '00000000-0000-7000-8000-0000000000e9', 'baren29', 'Baren', 'club'),
  ('00000000-0000-7000-8000-0000000009b2', '00000000-0000-7000-8000-0000000000e9', 'kajen29', 'Kajen', 'permanent');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000029aa', 'a29@example.com'),
  ('00000000-0000-0000-0000-0000000029bb', 'b29@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a029', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-0000-0000-0000000029aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b029', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-0000-0000-0000000029bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0029', '00000000-0000-7000-8000-00000000a029', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0029', '00000000-0000-7000-8000-00000000b029', 'Bo', 'en man', true);
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a029'), ('00000000-0000-7000-8000-00000000b029');

insert into public.hunt (id, chronicle_id, slug, title, giver_label, announcement, prize_text, prize_capital,
                         reveal_key, reveal_title, reveal_text, closes_at)
values ('00000000-0000-7000-8000-0000000009f1', '00000000-0000-7000-8000-0000000000e9', 'bladet29', 'Bladet',
        'Tove', 'Leta.', '5 K', 500, 'jakt.bladet29', 'Bladet', 'Det som stod på bladet.', now() + interval '7 days');
insert into public.hunt_clue (hunt_id, n, place_id, title, text) values
  ('00000000-0000-7000-8000-0000000009f1', 1, '00000000-0000-7000-8000-0000000009b1', 'Ett', 'Gå till kajen.'),
  ('00000000-0000-7000-8000-0000000009f1', 2, '00000000-0000-7000-8000-0000000009b2', 'Två', 'Här är det.');
insert into public.scene (id, chronicle_id, place_id) values
  ('00000000-0000-7000-8000-0000000009d1', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-7000-8000-0000000009b1'),
  ('00000000-0000-7000-8000-0000000009d2', '00000000-0000-7000-8000-0000000000e9', '00000000-0000-7000-8000-0000000009b2');

-- Bo går till kajen först: utan den första ledtråden hittar han ingenting där.
insert into public.scene_participant (scene_id, character_id, persona_id)
values ('00000000-0000-7000-8000-0000000009d2', '00000000-0000-7000-8000-00000000b029', '00000000-0000-7000-8000-0000000b0029');
select is((select count(*)::int from public.hunt_find where character_id = '00000000-0000-7000-8000-00000000b029'), 0,
  'ledtrådarna hittas i ordning');
insert into public.scene_participant (scene_id, character_id, persona_id)
values ('00000000-0000-7000-8000-0000000009d1', '00000000-0000-7000-8000-00000000a029', '00000000-0000-7000-8000-0000000a0029');
select is((select count(*)::int from public.hunt_find where character_id = '00000000-0000-7000-8000-00000000a029'), 1,
  'Ada hittar den första på baren');
select throws_ok($$ select public.hunt_claim('00000000-0000-7000-8000-00000000a029', 'bladet29') $$,
  'P0001', 'HUNT_INCOMPLETE', 'inte förrän hon har alla');
insert into public.scene_participant (scene_id, character_id, persona_id)
values ('00000000-0000-7000-8000-0000000009d2', '00000000-0000-7000-8000-00000000a029', '00000000-0000-7000-8000-0000000a0029');
select is((select count(*)::int from public.hunt_find where character_id = '00000000-0000-7000-8000-00000000a029'), 2,
  'och den andra på kajen');
insert into public.scene_participant (scene_id, character_id, persona_id)
values ('00000000-0000-7000-8000-0000000009d1', '00000000-0000-7000-8000-00000000b029', '00000000-0000-7000-8000-0000000b0029');

-- Läckage.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000029bb';
select throws_ok($$ select * from public.hunt_find $$, '42501', null, 'framstegen läses aldrig direkt');
select throws_ok($$ select * from public.hunt_clue $$, '42501', null, 'ledtrådarna läses aldrig direkt');
select is(jsonb_array_length(public.hunt_view('00000000-0000-7000-8000-00000000b029') -> 0 -> 'found'), 1,
  'Bo ser bara sin egen ledtråd');
select is(public.hunt_view('00000000-0000-7000-8000-00000000a029'), '[]'::jsonb, 'och inte Adas');
reset role;

select is(public.hunt_claim('00000000-0000-7000-8000-00000000a029', 'bladet29') ->> 'result', 'won', 'Ada lämnar fram bladet');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a029'), 500, 'och får priset');
select is((select body from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000a029'
            and key = 'jakt.bladet29'), 'Det som stod på bladet.', 'och vet vad som stod på det');
select throws_ok($$ select public.hunt_claim('00000000-0000-7000-8000-00000000b029', 'bladet29') $$,
  'P0001', 'HUNT_OVER', 'det finns bara ett blad');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000b029'
            and template = 'hunt.over' and not (params ? 'winner')), 1, 'Bo får veta att det är över, inte vem');

select * from finish();
rollback;
