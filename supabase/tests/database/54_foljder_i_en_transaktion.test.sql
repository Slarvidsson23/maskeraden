-- M2: relationer och rörelser verkställs med resten av stegets följder, och hotet mot bandet är ett eget fält som
-- en varm middag inte tar bort.
begin;
select plan(8);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000054aa', 'a54@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc,
                              age_tier, tie_name, tie_relation, tie_state)
select '00000000-0000-7000-8000-00000000a054', id, '00000000-0000-0000-0000-0000000054aa', 'vampire', 'active', 'toreador', 13,
       'recognized', false, 'fledgling', 'Elin', 'syster', 'tryggt' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a054', 'Mira Lind', 'en kvinna i svart', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a054', 6, 3, 5);

select lives_ok($$ select public.apply_story_effects('00000000-0000-7000-8000-00000000a054',
  '[{"type": "relation", "npc": "nadja", "trust": 1, "respect": 1, "note": "Höll sitt ord."},
    {"type": "flag", "key": "m2.prov", "value": true}]', null, 10, 'Prov', 'prov') $$,
  'relationen och flaggan verkställs i samma anrop');
select is((select trust::int from public.npc_memory m join public.npc n on n.id = m.npc_id
            where m.character_id = '00000000-0000-7000-8000-00000000a054' and n.slug = 'nadja'), 1, 'relationen sparades');
select ok((select value from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a054'
            and key = 'm2.prov'), 'och flaggan');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a054',
  '[{"type": "tie", "state": "hotat", "note": "Någon har frågat efter Elin."}]', null, 10, 'Prov', 'prov');
select is((select tie_state || '/' || tie_threat from public.character where id = '00000000-0000-7000-8000-00000000a054'),
          'tryggt/true', 'ett hot blir ett eget fält; relationen står kvar');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a054',
  '[{"type": "tie", "state": "tryggt", "note": "En varm middag."}]', null, 10, 'Prov', 'prov');
select ok((select tie_threat from public.character where id = '00000000-0000-7000-8000-00000000a054'),
          'en varm middag tar inte bort hotet');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a054',
  '[{"type": "tie_threat", "active": false, "note": "Du tog hand om det."}]', null, 10, 'Prov', 'prov');
select ok(not (select tie_threat from public.character where id = '00000000-0000-7000-8000-00000000a054'),
          'hotet försvinner när det hanteras');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000054aa';
select throws_ok($$ select public.apply_story_effects('00000000-0000-7000-8000-00000000a054', '[]', null, 10, 'x', 'x') $$,
                 '42501', null, 'bara spelservern verkställer följder');
select throws_ok($$ select public.apply_story_effects_base('00000000-0000-7000-8000-00000000a054', '[]', null, 10, 'x', 'x') $$,
                 '42501', null, 'också den gamla vägen är stängd');
reset role;

select * from finish();
rollback;
