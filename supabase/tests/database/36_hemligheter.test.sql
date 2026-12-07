-- Hemligheter om andra: skuggning och påtryckning. Med läckagetester.
begin;
select plan(20);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e6', 'test36', 'Test');
insert into public.district (id, chronicle_id, slug, name) values
  ('00000000-0000-7000-8000-0000000d0036', '00000000-0000-7000-8000-0000000000e6', 'd36', 'Distrikt');
insert into public.area (id, district_id, slug, name) values
  ('00000000-0000-7000-8000-0000000e0036', '00000000-0000-7000-8000-0000000d0036', 'a36', 'Hamnkvarteren');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000036aa', 'a36@example.com'),
  ('00000000-0000-0000-0000-0000000036bb', 'b36@example.com'),
  ('00000000-0000-0000-0000-0000000036cc', 'c36@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc,
                              age_tier, tie_name, tie_relation) values
  ('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000036aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling', null, null),
  ('00000000-0000-7000-8000-00000000b036', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000036bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling', 'Karin', 'syster'),
  ('00000000-0000-7000-8000-00000000c036', '00000000-0000-7000-8000-0000000000e6', '00000000-0000-0000-0000-0000000036cc', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling', null, null);
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0036', '00000000-0000-7000-8000-00000000a036', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0036', '00000000-0000-7000-8000-00000000b036', 'Bo', 'en man i rock', true),
  ('00000000-0000-7000-8000-0000000c0036', '00000000-0000-7000-8000-00000000c036', 'Cia', 'en kvinna i grått', true);
insert into public.character_sheet (character_id, attributes, abilities) values
  ('00000000-0000-7000-8000-00000000a036', '{"dexterity":3,"perception":2}', '{"stealth":3}'),
  ('00000000-0000-7000-8000-00000000b036', '{"dexterity":2,"perception":3}', '{"alertness":2}'),
  ('00000000-0000-7000-8000-00000000c036', '{"dexterity":2,"perception":2}', '{}');
insert into public.haven (character_id, area_id, name) values
  ('00000000-0000-7000-8000-00000000b036', '00000000-0000-7000-8000-0000000e0036', 'Vinden');
insert into public.recognition (observer_character_id, persona_id, level, name_known) values
  ('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036', 2, true);
insert into public.character_night (character_id, night_id, hours_left)
select '00000000-0000-7000-8000-00000000a036', public.current_night('00000000-0000-7000-8000-0000000000e6'), 6
on conflict do nothing;

-- Skuggning: bara den man känner igen, och källdatan bara för spelservern.
select throws_ok($$ select public.shadow_setup('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000c0036') $$,
  'P0001', 'NOT_FOUND', 'bara den man känner igen');
select is((public.shadow_setup('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036') -> 'facts' -> 0 ->> 'field'),
  'tillhåll', 'tillhållet syns');
select ok(public.shadow_setup('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036')::text like '%Karin%',
  'och människan hen håller av');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000036aa';
select throws_ok($$ select public.shadow_setup('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036') $$,
  '42501', null, 'en spelare kan inte läsa källdatan själv');
select throws_ok($$ select public.shadow_apply('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036', '[]', 'no') $$,
  '42501', null, 'och kan inte verkställa en skuggning själv');
select throws_ok($$ select count(*) from public.shadowing $$, '42501', null, 'skuggningarna syns inte för spelare');
reset role;

select lives_ok($$ select public.shadow_apply('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036',
  '[{"field":"tillhåll","value":"Har sitt tillhåll någonstans i Hamnkvarteren"}]', 'felt') $$, 'Ada skuggar Bo');
select is((select value from public.knowledge_entry where observer_character_id = '00000000-0000-7000-8000-00000000a036'
            and persona_id = '00000000-0000-7000-8000-0000000b0036' and field = 'tillhåll'),
  'Har sitt tillhåll någonstans i Hamnkvarteren', 'och vet nu var han bor');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000b036'
            and template = 'shadow.felt'), 1, 'Bo kände att någon följde efter honom');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000b036'
            and template = 'shadow.felt' and params ? 'who'), 0, 'men inte vem');
select throws_ok($$ select public.shadow_setup('00000000-0000-7000-8000-00000000a036', '00000000-0000-7000-8000-0000000b0036') $$,
  'P0001', 'ALREADY_SHADOWED', 'en gång per natt');

-- Påtryckning.
update public.purse set capital = 500 where character_id = '00000000-0000-7000-8000-00000000b036';
insert into public.purse (character_id, capital) values ('00000000-0000-7000-8000-00000000b036', 500) on conflict do nothing;
select ok(public.blackmail_send('00000000-0000-7000-8000-00000000a036',
  (select id from public.knowledge_entry where observer_character_id = '00000000-0000-7000-8000-00000000a036' and field = 'tillhåll'),
  3, 'Jag vet var du sover om dagarna.') is not null, 'Ada pressar Bo på 3 K');
select throws_ok($$ select public.blackmail_send('00000000-0000-7000-8000-00000000a036',
  (select id from public.knowledge_entry where observer_character_id = '00000000-0000-7000-8000-00000000a036' and field = 'tillhåll'),
  3, 'Jag vet var du sover om dagarna.') $$, 'P0001', 'ALREADY_PRESSING', 'en påtryckning åt gången');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000036bb';
select is(jsonb_array_length(public.my_blackmail('00000000-0000-7000-8000-00000000b036')), 1, 'Bo ser kravet');
select ok(not (public.my_blackmail('00000000-0000-7000-8000-00000000b036')::text like '%00000000-0000-7000-8000-00000000a036%'),
  'men inte vilken rollperson som står bakom');
select is(public.my_blackmail('00000000-0000-7000-8000-00000000a036'), '[]'::jsonb, 'och inte Adas lista');
select throws_ok($$ select public.blackmail_answer('00000000-0000-7000-8000-00000000b036',
  (select id from public.blackmail limit 1), true) $$, '42501', null, 'svaret går via spelservern');
reset role;

select is(public.blackmail_answer('00000000-0000-7000-8000-00000000b036', (select id from public.blackmail limit 1), false),
  'refused', 'Bo vägrar');
select lives_ok($$ select public.blackmail_reveal('00000000-0000-7000-8000-00000000a036', (select id from public.blackmail limit 1)) $$,
  'Ada sprider hemligheten');
select is((select heat::int from public.character_empire where character_id = '00000000-0000-7000-8000-00000000b036'), 2,
  'och fler tittar på Bo');

select * from finish();
rollback;
