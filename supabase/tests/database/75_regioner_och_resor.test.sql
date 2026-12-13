-- Regioner, rutter och resor (G3). Rollen reser från värdshuset till borgen med en resescen, vänder om, och vaknar
-- på herresätet efter en kidnappning. Spelaren ser bara vägarna från sin egen plats, utan id:n för rollpersoner.
begin;
select plan(24);

create temp table k on commit drop as select public.build_world('karpaterna-1444') as id;
create temp table p on commit drop as
  select slug, id from public.place where chronicle_id = (select id from k);
grant select on k, p to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000075aa', 'a75@example.com'),
  ('00000000-0000-0000-0000-0000000075bb', 'b75@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_generation)
select '00000000-0000-7000-8000-00000000a075', id, '00000000-0000-0000-0000-0000000075aa', 'vampire', 'active', 13 from k;
insert into public.character_sheet (character_id, blood_cur, willpower_perm, willpower_cur)
values ('00000000-0000-7000-8000-00000000a075', 5, 4, 4);
insert into public.persona (id, character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-0000000a0075', '00000000-0000-7000-8000-00000000a075', 'Ilona', 'en ung kvinna', true);
select public.touch_night('00000000-0000-7000-8000-00000000a075');

select is((select count(*)::int from public.region where chronicle_id = (select id from k)), 1, 'landskapet finns');
select is((select count(*)::int from public.route where chronicle_id = (select id from k)), 1, 'och vägen genom passet');

-- Hon börjar på värdshuset.
select public.move_character('00000000-0000-7000-8000-00000000a075', (select id from p where slug = 'roda-lammet'), 'travel');
select is(public.place_of('00000000-0000-7000-8000-00000000a075'), (select id from p where slug = 'roda-lammet'),
          'rollen står på värdshuset');
select is((select params ->> 'reason' from public.observation
            where recipient_character_id = '00000000-0000-7000-8000-00000000a075' and template = 'travel.moved'
            order by observed_at desc limit 1), 'travel', 'Sedan sist får en rad om resan');

-- Vägarna, som spelaren ser dem.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000075aa';
select is(jsonb_array_length(public.my_routes('00000000-0000-7000-8000-00000000a075')), 1, 'en väg härifrån');
select is(public.my_routes('00000000-0000-7000-8000-00000000a075') -> 0 ->> 'to', 'Borgen ovanför passet', 'till borgen');
select is((select array_agg(key order by key) from jsonb_object_keys(public.my_routes('00000000-0000-7000-8000-00000000a075') -> 0) key),
          array['danger', 'hours', 'id', 'nights', 'scene', 'to', 'transport'], 'utan id:n för rollpersoner');
select is((select count(*)::int from public.region where chronicle_id = (select id from k)), 1, 'regionen syns för den som har en roll där');
select throws_ok($$ select count(*) from public.route $$, '42501', null, 'vägarna läses inte direkt');
select throws_ok($$ select count(*) from public.travel_run $$, '42501', null, 'inte resorna heller');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000075bb';
select is(public.my_routes('00000000-0000-7000-8000-00000000a075'), '[]'::jsonb, 'en annan spelare ser inga vägar');
select is((select count(*)::int from public.region where chronicle_id = (select id from k)), 0, 'och ingen region');
reset role;

-- Resan med resescen.
select throws_ok($$ select public.travel('00000000-0000-7000-8000-00000000a075', (select id from public.route where slug = 'passet'
                                          and chronicle_id = (select id from k))) $$,
                 'P0001', 'INVALID', 'en resescen kräver berättelsens uppgifter');
create temp table t on commit drop as
  select public.travel('00000000-0000-7000-8000-00000000a075',
                       (select id from public.route where slug = 'passet' and chronicle_id = (select id from k)),
                       1, 'passet', 2) as r;
select is((select r ->> 'story' from t), 'vagen-till-borgen', 'resescenen börjar');
select is((select status from public.story_run where character_id = '00000000-0000-7000-8000-00000000a075'), 'active',
          'som en pågående berättelse');
select is((select hours_left::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a075'),
          (select hours_max::int - 2 from public.character_night where character_id = '00000000-0000-7000-8000-00000000a075'),
          'och kostar sina två timmar');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a075', '[{"type": "arrive"}]', null, 10, 'Vägen', 'vagen-till-borgen');
select is(public.place_of('00000000-0000-7000-8000-00000000a075'), (select id from p where slug = 'borgen'), 'framme vid borgen');
select is((select outcome from public.travel_run where character_id = '00000000-0000-7000-8000-00000000a075'), 'arrived',
          'resan är slut');

-- Tillbaka samma väg, men hon vänder i passet.
update public.story_run set status = 'done', ended_at = now() where character_id = '00000000-0000-7000-8000-00000000a075';
update public.character_night set hours_left = hours_max where character_id = '00000000-0000-7000-8000-00000000a075';
select public.travel('00000000-0000-7000-8000-00000000a075',
                     (select id from public.route where slug = 'passet' and chronicle_id = (select id from k)), 1, 'passet', 2);
select public.apply_story_effects('00000000-0000-7000-8000-00000000a075', '[{"type": "arrive", "back": true}]', null, 10, 'Vägen', 'vagen-till-borgen');
select is(public.place_of('00000000-0000-7000-8000-00000000a075'), (select id from p where slug = 'borgen'),
          'den som vänder är kvar där resan började');

-- Kidnappningen.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a075',
  '[{"type": "move", "place": "herresatet", "reason": "kidnapped", "note": "Vinet."}]', null, 10, 'Kvällen', 'kvallen-pa-vardshuset');
select is(public.place_of('00000000-0000-7000-8000-00000000a075'), (select id from p where slug = 'herresatet'),
          'hon vaknar på herresätet');
select is((select params ->> 'reason' from public.observation
            where recipient_character_id = '00000000-0000-7000-8000-00000000a075' and template = 'travel.moved'
            order by observed_at desc, id desc limit 1), 'kidnapped', 'och Sedan sist säger att hon fördes dit');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a075', '[{"type": "move", "place": "finns-inte"}]',
           null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged', 'en plats som inte finns ändrar ingenting');
select throws_ok($$ select public.move_character('00000000-0000-7000-8000-00000000a075',
                    (select id from p where slug = 'borgen'), 'flög') $$, 'P0001', 'INVALID', 'okänt skäl');

select throws_ok($$ select public.move_character('00000000-0000-7000-8000-00000000a075', (select id from p where slug = 'borgen'), 'travel') $$,
                 '42501', null, 'bara spelservern flyttar rollen')
  from (select set_config('role', 'authenticated', true)) x;

select * from finish();
rollback;
