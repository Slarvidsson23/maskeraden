-- Startsidan (två spel på samma konto). En spelare med en rollperson i Vinterhamn och en i Giovannikrönikan ser
-- bara rätt krönikas data genom varje rolls läsvägar, och gränsen gäller per spel.
begin;
select plan(12);

create temp table v on commit drop as select public.build_world() as id;
create temp table g on commit drop as select public.build_world('karpaterna-1444') as id;
grant select on v, g to authenticated;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000078aa', 'a78@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000078aa', 'spelare78');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values
  ('00000000-0000-7000-8000-00000000a781', (select id from v), '00000000-0000-0000-0000-0000000078aa', 'vampire', 'active', 'brujah', 12, 'guest', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000a782', (select id from g), '00000000-0000-0000-0000-0000000078aa', 'mortal_pc', 'active', 'ventrue', 13, 'newcomer', false, 'fledgling');

select is(public.game_of((select id from v)), 'vinterhamn', 'Vinterhamn är ett spel');
select is(public.game_of((select id from g)), 'giovanni', 'Giovannikrönikan ett annat');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000078aa';
select is((select count(*)::int from public.chronicle), 2, 'spelaren ser sina två krönikor');
select is(public.my_rule_profile('00000000-0000-7000-8000-00000000a781') ->> 'era', 'nutid', 'Vinterhamnsrollen läser nutid');
select is(public.my_rule_profile('00000000-0000-7000-8000-00000000a782') ->> 'era', '1444', 'Giovannirollen läser 1444');
select is((select count(*)::int from public.place where chronicle_id = (select id from g)), 2,
          'Karpaternas offentliga platser syns för den som spelar där');
select ok(not exists (select 1 from public.place p where p.chronicle_id = (select id from v) and p.slug = 'roda-lammet'),
          'och Röda lammet finns inte i Vinterhamn');
select is(jsonb_array_length(public.my_routes('00000000-0000-7000-8000-00000000a781')), 0,
          'Vinterhamnsrollen har inga vägar från Karpaterna');
reset role;

-- Gränsen gäller per spel: två till i Vinterhamn går, en fjärde nekas, men Giovannikrönikan har egen gräns.
create function pg_temp.d() returns jsonb language sql as $$
  select jsonb_build_object(
    'clan', 'ventrue', 'concept', 'polisen', 'nature', 'Judge', 'demeanor', 'Curmudgeon',
    'attributes', '{"strength":2,"dexterity":3,"stamina":2,"charisma":2,"manipulation":3,"appearance":2,"perception":3,"intelligence":2,"wits":3}'::jsonb,
    'abilities', '{"intimidation":2,"empathy":2,"performance":1}'::jsonb,
    'disciplines', '{"dominate":2,"presence":1}'::jsonb,
    'backgrounds', '{"contacts":5}'::jsonb,
    'virtues', '{"conscience":3,"self_control":3,"courage":4}'::jsonb,
    'derived', '{"generation":12,"humanity":6,"willpower":4,"bloodStart":6}'::jsonb,
    'persona', jsonb_build_object('name', 'Prov', 'short_desc', 'en prövning', 'appearance', 'x'));
$$;
select lives_ok($$ select public.create_character('00000000-0000-0000-0000-0000000078aa', (select id from v), pg_temp.d()) $$,
                'en andra omgång i Vinterhamn');
select lives_ok($$ select public.create_character('00000000-0000-0000-0000-0000000078aa', (select id from v), pg_temp.d()) $$,
                'en tredje');
select throws_ok($$ select public.create_character('00000000-0000-0000-0000-0000000078aa', (select id from v), pg_temp.d()) $$,
                 'P0001', 'CHARACTER_LIMIT', 'en fjärde i Vinterhamn nekas');
select lives_ok($$ select public.create_character('00000000-0000-0000-0000-0000000078aa', (select id from g), pg_temp.d()) $$,
                'men Giovannikrönikan har sin egen gräns');

select * from finish();
rollback;
