-- Epoker, regelprofiler och mallar med namn (G2). Vinterhamn är oförändrat, en tom Karpaterna-mall kan byggas, och
-- spelaren ser bara sin egen krönikas epok och moduler, utan id:n.
begin;
select plan(22);

select is((select count(*)::int from public.era), 5, 'fem epoker');
select ok(not exists (select 1 from public.chronicle ch where not exists
            (select 1 from public.rule_profile rp where rp.chronicle_id = ch.id)), 'varje krönika har en regelprofil');
select is((select era from public.chronicle where slug = 'vinterhamn'), 'nutid', 'Vinterhamn är nutid');
select is(public.chronicle_modules('01938000-0000-7000-8000-000000000001'),
          '{"phone": true, "news": "tidning", "currency": "K", "businesses": true, "court": true, "hunting": true, "calendar": "veckor"}'::jsonb,
          'och har alla moduler på');
select is((select array_agg(slug order by slug) from public.world_template), array['boston-1929', 'europa-1666', 'karpaterna-1444', 'viktoriansk-1848', 'vinterhamn'],
          'tre mallar med namn');

-- Den tomma Karpaterna-mallen.
create temp table k on commit drop as select public.build_world('karpaterna-1444') as id;
select is((select era from public.chronicle where id = (select id from k)), '1444', 'Karpaterna-krönikan är 1444');
select ok((select slug from public.chronicle where id = (select id from k)) like 'karpaterna-1444-%', 'med ett eget slug');
select is((select mode from public.chronicle where id = (select id from k)), 'solo', 'i enspelarläget');
select is((select title from public.chapter where chronicle_id = (select id from k) and number = 1), 'Inbjudan',
          'första akten finns');
select ok(exists (select 1 from public.rule_profile where chronicle_id = (select id from k)), 'den fick en regelprofil');
select is(public.chronicle_modules((select id from k)) ->> 'phone', 'false', 'utan telefon');
select is(public.chronicle_modules((select id from k)) ->> 'currency', 'dukater', 'med dukater');
select is((select count(*)::int from public.place where chronicle_id = (select id from k)), 5,
          'med landskapets fem platser och inga av Vinterhamns');
select isnt(public.build_world('karpaterna-1444'), (select id from k), 'två byggen ger två krönikor');
select throws_ok($$ select public.build_world('finns-inte') $$, 'P0001', 'NO_TEMPLATE', 'okänd mall');
select is(public.chronicle_for_new_character('finns-inte'), (select id from public.chronicle where slug = 'vinterhamn'),
          'okänd mall vid rollskapandet ger den delade staden, ingen ny krönika');

-- Krönikans egna ändringar gäller ovanpå epoken.
update public.rule_profile set modules = '{"phone": true}' where chronicle_id = (select id from k);
select is(public.chronicle_modules((select id from k)) ->> 'phone', 'true', 'profilen kan slå på en modul för en krönika');

-- Läsvägen för spelaren.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000073aa', 'a73@example.com'),
  ('00000000-0000-0000-0000-0000000073bb', 'b73@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a073', id, '00000000-0000-0000-0000-0000000073aa', 'vampire', 'active', 'brujah', 12,
       'guest', false, 'fledgling' from k;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000073aa';
select is(public.my_rule_profile('00000000-0000-7000-8000-00000000a073') ->> 'era', '1444', 'ägaren ser sin epok');
select is((select array_agg(k order by k) from jsonb_object_keys(public.my_rule_profile('00000000-0000-7000-8000-00000000a073')) k),
          array['era', 'eraName', 'modules', 'year'], 'och inga id:n');
select throws_ok($$ select count(*) from public.rule_profile $$, '42501', null, 'regelprofilerna läses inte direkt');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000073bb';
select is(public.my_rule_profile('00000000-0000-7000-8000-00000000a073'), null, 'en annan spelare ser ingenting');
reset role;

select throws_ok($$ select public.build_world('karpaterna-1444') $$, '42501', null, 'bara spelservern bygger krönikor')
  from (select set_config('role', 'authenticated', true)) x;

select * from finish();
rollback;
