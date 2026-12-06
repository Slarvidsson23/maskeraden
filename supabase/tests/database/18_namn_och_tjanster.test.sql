-- Namn du själv har gett någon, och tjänster med bifigurer från berättelserna.
begin;
select plan(5);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000d2', 'test18', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000018aa', 'a18@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a018', '00000000-0000-7000-8000-0000000000d2', '00000000-0000-0000-0000-0000000018aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c018', '00000000-0000-7000-8000-0000000000d2', null, 'vampire', 'active', 'brujah', 10, 'recognized', true, 'ancilla');
insert into public.character_sheet (character_id, attributes, abilities, disciplines, virtues, humanity, willpower_perm, willpower_cur, blood_cur)
values ('00000000-0000-7000-8000-00000000a018', '{}', '{}', '{}', '{"conscience":2,"self_control":2,"courage":2}', 6, 4, 4, 8);
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0018', '00000000-0000-7000-8000-00000000a018', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000c0018', '00000000-0000-7000-8000-00000000c018', 'Nadja', 'en kvinna bakom baren', true);
insert into public.npc (chronicle_id, slug, name, kind, persona_id)
values ('00000000-0000-7000-8000-0000000000d2', 'nadja', 'Nadja', 'vampire', '00000000-0000-7000-8000-0000000c0018');

-- Ett namn Ada själv har gett.
insert into public.recognition (observer_character_id, persona_id, level, nickname)
values ('00000000-0000-7000-8000-00000000a018', '00000000-0000-7000-8000-0000000c0018', 1, 'Krögaren');
select is(public.persona_label('00000000-0000-7000-8000-00000000a018', '00000000-0000-7000-8000-0000000c0018'), '”Krögaren”',
  'ett eget namn visas inom citattecken');

-- En tjänst från en berättelse.
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a018',
  '[{"type":"boon","npc":"nadja","direction":"npc_owes","level":"trivial","terms":"Kuvertet."}]', null, 10, 'Test', 'test') -> 0 ->> 'result'),
  'new', 'tjänsten skapas');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a018',
  '[{"type":"boon","npc":"nadja","direction":"npc_owes","level":"trivial","terms":"Kuvertet."}]', null, 10, 'Test', 'test') -> 0 ->> 'result'),
  'unchanged', 'samma tjänst skapas inte två gånger');
select is((select creditor_character_id from public.boon where terms = 'Kuvertet.'), '00000000-0000-7000-8000-00000000a018'::uuid,
  'Ada är borgenär');
select is((select status from public.boon where terms = 'Kuvertet.'), 'active', 'tjänsten gäller direkt');

select * from finish();
rollback;
