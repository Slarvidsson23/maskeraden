-- Mellanspelet (G8). En rollperson som spelat del I till slut kopieras till del II med det nya rollformuläret, en
-- ny rad som pekar bakåt. Den gamla raden pensioneras och lämnas annars orörd. Föremålen följer med och slits.
-- Arvet läses från rollens egna föregångare, inte från kontots senaste försök. my_part_done svarar bara för egna
-- rollpersoner.
begin;
select plan(17);

create temp table g on commit drop as select public.build_world('karpaterna-1444') as id;
create temp table e on commit drop as select public.build_world('europa-1666') as id;
grant select on g, e to authenticated;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000081aa', 'a81@example.com'),
  ('00000000-0000-0000-0000-0000000081bb', 'b81@example.com');
select public.complete_onboarding('00000000-0000-0000-0000-0000000081aa', 'spelare81');
select public.complete_onboarding('00000000-0000-0000-0000-0000000081bb', 'spelare81b');

-- A har två försök i del I: det första (a811) spelades till slut och går vidare; det andra (a812) avslutades senare
-- med en annan sida. B har en egen rollperson.
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, is_npc,
                              age_tier, languages, estate, gender, sire_label)
values
  ('00000000-0000-7000-8000-00000000a811', (select id from g), '00000000-0000-0000-0000-0000000081aa', 'vampire',
   'active', 'brujah', 7, false, 'fledgling', '{italienska}', 'borgare', 'kvinna', 'Marchettus'),
  ('00000000-0000-7000-8000-00000000a812', (select id from g), '00000000-0000-0000-0000-0000000081aa', 'vampire',
   'retired', 'ventrue', 7, false, 'fledgling', '{italienska}', 'adel', 'man', null),
  ('00000000-0000-7000-8000-00000000b811', (select id from g), '00000000-0000-0000-0000-0000000081bb', 'vampire',
   'active', 'gangrel', 7, false, 'fledgling', '{italienska}', 'bonde', 'man', null);
insert into public.character_sheet (character_id, attributes, abilities, disciplines, backgrounds, virtues, humanity,
                                    willpower_perm, willpower_cur, blood_cur, nature, demeanor)
values ('00000000-0000-7000-8000-00000000a811', '{"strength": 2, "dexterity": 3}', '{"brawl": 3}',
        '{"potence": 2}', '{"contacts": 1}', '{"conscience": 3, "self_control": 3, "courage": 4}', 6, 5, 2, 3,
        'Överlevaren', 'Översittaren');
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a811', 'Elisabeta', 'en ung kvinna', true);

select public.apply_story_effects('00000000-0000-7000-8000-00000000a811',
  '[{"type": "legacy", "key": "giovanni-1:sida:grundarna"},
    {"type": "item", "key": "svepningen", "name": "Svepningen", "description": "Linne.", "state": "active", "wear": 3},
    {"type": "legacy", "key": "giovanni-1:del-i-slut"}, {"type": "legacy_seal", "part": 1}]',
  null, 10, 'Trädgården', 'tradgarden');
select pg_sleep(0.01);
select public.apply_story_effects('00000000-0000-7000-8000-00000000a812',
  '[{"type": "legacy", "key": "giovanni-1:sida:konspiratorerna"}, {"type": "legacy", "key": "giovanni-1:del-i-slut"},
    {"type": "legacy_seal", "part": 1}]', null, 10, 'Trädgården', 'tradgarden');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000081aa';
select is(public.my_part_done('00000000-0000-7000-8000-00000000a811'), 1::smallint, 'del I är spelad till slut');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000081bb';
select is(public.my_part_done('00000000-0000-7000-8000-00000000a811'), 0::smallint,
          'ett annat konto får inte veta hur långt rollen har kommit');
select is(public.my_part_done('00000000-0000-7000-8000-00000000b811'), 0::smallint, 'B har inte spelat del I till slut');
reset role;

create temp table n on commit drop as
select public.carry_character('00000000-0000-7000-8000-00000000a811', (select id from e),
  '{"attributes": {"strength": 3, "dexterity": 3}, "abilities": {"brawl": 3, "etiquette": 1},
    "disciplines": {"potence": 3}, "backgrounds": {"contacts": 1},
    "virtues": {"conscience": 3, "self_control": 3, "courage": 4}, "humanity": 6, "willpower": 6}',
  'ancilla', '{italienska,franska}', 222) as id;
grant select on n to authenticated;

select is((select status from public.character where id = '00000000-0000-7000-8000-00000000a811'), 'retired',
          'den gamla raden pensioneras');
select is((select chronicle_id from public.character where id = '00000000-0000-7000-8000-00000000a811'),
          (select id from g), 'och ligger kvar i sin krönika');
select is((select previous_character_id from public.character where id = (select id from n)),
          '00000000-0000-7000-8000-00000000a811'::uuid, 'den nya raden pekar bakåt');
select is((select chronicle_id || ':' || status || ':' || age_tier || ':' || true_clan || ':' || true_generation
             from public.character where id = (select id from n)),
          (select id from e) || ':active:ancilla:brujah:7', 'i del II, äldre, samma klan och generation');
select is((select languages from public.character where id = (select id from n)), '{italienska,franska}'::text[],
          'med de språk åren gav');
select is((select disciplines ->> 'potence' from public.character_sheet where character_id = (select id from n)), '3',
          'med rollformuläret mellanspelet räknade fram');
select is((select willpower_perm from public.character_sheet where character_id = (select id from n)), 6::smallint,
          'och Viljan');
select is((select display_name from public.persona where character_id = (select id from n) and is_primary),
          'Elisabeta', 'hon heter samma sak');
select is((select state || ':' || wear from public.item where holder_character_id = (select id from n)),
          'dormant:' || ((select wear from public.item where holder_character_id = '00000000-0000-7000-8000-00000000a811') + 2),
          'svepningen följer med, vilande och sliten av två sekler');
select ok(public.legacy_for((select id from n)) ? 'giovanni-1:sida:grundarna',
          'arvet läses från rollens egen del I');
select ok(not (public.legacy_for((select id from n)) ? 'giovanni-1:sida:konspiratorerna'),
          'inte från kontots senare försök');
select throws_ok(
  format('select public.carry_character(%L, %L, %L, %L, %L, 222)', '00000000-0000-7000-8000-00000000a811',
         (select id from e), '{}', 'ancilla', '{italienska}'),
  'P0001', 'CARRY_NOT_ALLOWED', 'en pensionerad roll kan inte föras vidare igen');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000081bb';
select is(jsonb_array_length(public.my_items((select id from n))), 0, 'ett annat konto ser inte hennes föremål');
reset role;
select throws_ok(
  $$select public.carry_character('00000000-0000-7000-8000-00000000b811', '00000000-0000-0000-0000-000000000000',
                                   '{}', 'ancilla', '{italienska}', 222)$$,
  '42501', null, 'bara spelservern får föra en roll vidare')
  from (select set_config('role', 'authenticated', true)) x;

select * from finish();
rollback;
