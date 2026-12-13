-- Arvet (G6). Ett avslutat försök i del I skriver arv som en ny rollperson på samma konto kan läsa i nästa del.
-- Oförseglat arv och andra kontons arv syns inte. Föremål slits och förstörs; avkomman har ett öde.
begin;
select plan(22);

create temp table k on commit drop as select public.build_world('karpaterna-1444') as id;
create temp table e on commit drop as select public.build_world('europa-1666') as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000076aa', 'a76@example.com'),
  ('00000000-0000-0000-0000-0000000076bb', 'b76@example.com');
-- A:s första försök i del I, ett oavslutat försök, ett andra avslutat försök, och en ny rollperson för del II.
-- B har en egen rollperson.
insert into public.character (id, chronicle_id, account_id, kind, status, true_generation)
select v.id, (select id from k), v.acc, 'vampire', v.st, 13
  from (values ('00000000-0000-7000-8000-00000000a761'::uuid, '00000000-0000-0000-0000-0000000076aa'::uuid, 'retired'),
               ('00000000-0000-7000-8000-00000000a762'::uuid, '00000000-0000-0000-0000-0000000076aa'::uuid, 'retired'),
               ('00000000-0000-7000-8000-00000000a763'::uuid, '00000000-0000-0000-0000-0000000076aa'::uuid, 'retired'),
               ('00000000-0000-7000-8000-00000000a764'::uuid, '00000000-0000-0000-0000-0000000076aa'::uuid, 'active'),
               ('00000000-0000-7000-8000-00000000b761'::uuid, '00000000-0000-0000-0000-0000000076bb'::uuid, 'active')) v(id, acc, st);
-- Rollpersonen för del II spelar i Europa 1666: arvet från andra försök gäller bara delar före hennes egen.
update public.character set chronicle_id = (select id from e) where id = '00000000-0000-7000-8000-00000000a764';

-- Första försöket: valde Grundarnas sida och bar svepningen. Delen tar slut.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a761',
  '[{"type": "legacy", "key": "giovanni-1:sida:grundarna"}, {"type": "legacy", "key": "giovanni-1:svepningen"},
    {"type": "legacy_seal", "part": 1}]', null, 10, 'Trädgården', 'tradgarden');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:sida:grundarna',
          'den nya rollpersonen läser arvet från del I');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:svepningen', 'hela arvet');

-- Ett försök som inte avslutades lämnar inget arv.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a762',
  '[{"type": "legacy", "key": "giovanni-1:sida:giovanni"}]', null, 10, 'X', 'x');
select ok(not (public.legacy_for('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:sida:giovanni'),
          'oförseglat arv syns inte i nästa del');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a762') ? 'giovanni-1:sida:giovanni',
          'men rollen läser sina egna nycklar');

-- Ett andra avslutat försök ersätter det första för del I.
select pg_sleep(0.01);
select public.apply_story_effects('00000000-0000-7000-8000-00000000a763',
  '[{"type": "legacy", "key": "giovanni-1:sida:cappadocius"}, {"type": "legacy_seal"}]', null, 10, 'Trädgården', 'tradgarden');
select ok(public.legacy_for('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:sida:cappadocius',
          'det senast avslutade försöket gäller');
select ok(not (public.legacy_for('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:sida:grundarna'),
          'och det äldre försöket gäller inte längre');
select ok(not (public.legacy_for('00000000-0000-7000-8000-00000000b761') ? 'giovanni-1:sida:cappadocius'),
          'ett annat konto ärver ingenting');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a764', '[{"type": "legacy", "key": "vinterhamn:x"}]',
           null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged', 'en nyckel utan delens prefix sparas inte');

-- Föremål.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a764',
  '[{"type": "item", "key": "svepningen", "name": "Svepningen", "description": "Linne, gulnat.", "state": "dormant"}]',
  null, 10, 'X', 'x');
select is((select holder_character_id from public.item where key = 'svepningen' and chronicle_id = (select id from e)),
          '00000000-0000-7000-8000-00000000a764'::uuid, 'rollen har svepningen');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a764',
  '[{"type": "item", "key": "svepningen", "state": "active", "wear": 6}]', null, 10, 'X', 'x');
select is((select state || ':' || wear from public.item where key = 'svepningen' and chronicle_id = (select id from e)),
          'active:6', 'den vaknar och slits');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a764',
  '[{"type": "item", "key": "svepningen", "wear": 6}]', null, 10, 'X', 'x');
select is((select state || ':' || wear from public.item where key = 'svepningen' and chronicle_id = (select id from e)),
          'destroyed:10', 'sliten till tio är den förstörd');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a764', '[{"type": "item", "key": "x", "state": "trasig"}]',
           null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged', 'ett okänt tillstånd ändrar ingenting');

-- Avkomma.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a764',
  '[{"type": "progeny", "name": "Lucien", "clan": "toreador"}, {"type": "progeny", "name": "Lucien", "fate": "torpor"}]',
  null, 10, 'X', 'x');
select is((select fate from public.progeny where character_id = '00000000-0000-7000-8000-00000000a764' and name = 'Lucien'),
          'torpor', 'barnet har ett öde');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a764', '[{"type": "progeny", "name": "", "fate": "alive"}]',
           null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged', 'ett barn utan namn sparas inte');

-- Läsvägarna.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000076aa';
select ok(public.my_legacy('00000000-0000-7000-8000-00000000a764') ? 'giovanni-1:sida:cappadocius', 'ägaren läser sitt arv');
select is(public.my_items('00000000-0000-7000-8000-00000000a764') -> 0 ->> 'state', 'destroyed', 'och sina föremål');
select is((select array_agg(key order by key) from jsonb_object_keys(public.my_items('00000000-0000-7000-8000-00000000a764') -> 0) key),
          array['description', 'key', 'name', 'state', 'wear'], 'föremålen utan id:n');
select is(public.my_progeny('00000000-0000-7000-8000-00000000a764') -> 0 ->> 'name', 'Lucien', 'och sin avkomma');
select throws_ok($$ select count(*) from public.legacy_key $$, '42501', null, 'arvsnycklarna läses inte direkt');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000076bb';
select is(public.my_legacy('00000000-0000-7000-8000-00000000a764'), '[]'::jsonb, 'en annan spelare ser inget arv');
select is(public.my_items('00000000-0000-7000-8000-00000000a764'), '[]'::jsonb, 'inga föremål');
select is(public.my_progeny('00000000-0000-7000-8000-00000000a764'), '[]'::jsonb, 'ingen avkomma');
reset role;

select * from finish();
rollback;
