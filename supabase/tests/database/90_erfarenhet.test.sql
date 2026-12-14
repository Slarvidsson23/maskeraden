-- Erfarenheten i Giovannikrönikan (planen 14 december): spelservern ger erfarenhet genom effekten xp, med tak per
-- del och en gång per källa. Spelaren läser bara sin egen erfarenhet och kan inte ge sig själv någon.
begin;
select plan(10);

create temp table v on commit drop as select public.build_world('karpaterna-1444') as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000090aa', 'a90@example.com'),
  ('00000000-0000-0000-0000-0000000090bb', 'b90@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000090aa', 'spelare90');
select public.complete_onboarding('00000000-0000-0000-0000-0000000090bb', 'annan90');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc, age_tier)
values
  ('00000000-0000-7000-8000-00000000a901', (select id from v), '00000000-0000-0000-0000-0000000090aa',
   'vampire', 'active', 'brujah', 7, false, 'neonate'),
  ('00000000-0000-7000-8000-00000000a902', (select id from v), '00000000-0000-0000-0000-0000000090bb',
   'vampire', 'active', 'ventrue', 7, false, 'neonate');
insert into public.character_sheet (character_id, attributes, abilities, virtues, willpower_perm, willpower_cur, blood_cur,
                                    humanity, xp_unspent) values
  ('00000000-0000-7000-8000-00000000a901', '{"wits": 2}', '{}', '{"conscience": 3, "self_control": 3, "courage": 3}',
   4, 4, 5, 7, 0);

create temp table e on commit drop as select public.apply_story_effects(
  '00000000-0000-7000-8000-00000000a901',
  '[{"type": "xp", "reason": "story", "source": "middagen", "part": 1, "note": "Middagen"},
    {"type": "xp", "reason": "story", "source": "middagen", "part": 1, "note": "Middagen"},
    {"type": "xp", "reason": "insight", "source": "a", "part": 1},
    {"type": "xp", "reason": "insight", "source": "b", "part": 1},
    {"type": "xp", "reason": "insight", "source": "c", "part": 1},
    {"type": "xp", "reason": "insight", "source": "d", "part": 1},
    {"type": "xp", "reason": "insight", "source": "e", "part": 2},
    {"type": "xp", "reason": "part", "source": "del-1", "part": 1}]'::jsonb,
  null, 10, 'Prov', 'prov') as applied;

select is((select xp_unspent from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a901'),
  1 + 3 + 1 + 3, 'en berättelse en gång, tre insikter i del I, en i del II och tre för delen');
select is((select count(*)::integer from public.xp_ledger
            where character_id = '00000000-0000-7000-8000-00000000a901' and type = 'chronicle_story'), 1,
  'samma berättelse ger bara en gång');
select is((select count(*)::integer from public.xp_ledger
            where character_id = '00000000-0000-7000-8000-00000000a901' and type = 'chronicle_insight' and part = 1), 3,
  'taket för insikter är tre per del');
select is((select (x ->> 'applied')::integer from e, jsonb_array_elements(e.applied) x
            where x ->> 'source' = 'd'), 0, 'den fjärde insikten ger ingenting, och svaret säger det');
select is(public.award_chronicle_xp('00000000-0000-7000-8000-00000000a901', 'nonsens', 'x', 1, ''), 0,
  'ett okänt slag ger ingenting');

-- Spelaren
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000090aa';
select throws_ok($$select public.award_chronicle_xp('00000000-0000-7000-8000-00000000a901', 'story', 'fusk', 1, '')$$,
  '42501', null, 'spelaren kan inte ge sig själv erfarenhet');
select throws_ok($$select public.apply_story_effects('00000000-0000-7000-8000-00000000a901',
  '[{"type": "xp", "reason": "story", "source": "fusk", "part": 1}]', null, 10, '', '')$$,
  '42501', null, 'inte heller genom berättelsens effekter');
select is(jsonb_array_length(public.my_chronicle_xp('00000000-0000-7000-8000-00000000a901')), 6,
  'spelaren ser sin egen erfarenhet i krönikan');
select is(public.my_chronicle_xp('00000000-0000-7000-8000-00000000a902'), '[]'::jsonb,
  'men aldrig någon annans');
select ok(position('00000000' in public.my_chronicle_xp('00000000-0000-7000-8000-00000000a901')::text) = 0,
  'utan id:n');

select * from finish();
rollback;
