-- Erbjudanden mellan spelare: be någon förvara ett bevis, motkrav, svarstid och Nadja som reserv. Läckagetester:
-- bara parterna ser erbjudandet, och ingen ser den andras rollperson-id.
begin;
select plan(20);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e3', 'test23', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000023aa', 'a23@example.com'),
  ('00000000-0000-0000-0000-0000000023bb', 'b23@example.com'),
  ('00000000-0000-0000-0000-0000000023cc', 'c23@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-0000-0000-0000000023aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-0000-0000-0000000023bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-0000-0000-0000000023cc', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000d023', '00000000-0000-7000-8000-0000000000e3', null, 'vampire', 'active', 'brujah', 10, 'recognized', true, 'ancilla');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0023', '00000000-0000-7000-8000-00000000a023', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0023', '00000000-0000-7000-8000-00000000b023', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0023', '00000000-0000-7000-8000-00000000c023', 'Cleo', 'en kvinna i rött', true),
  ('00000000-0000-7000-8000-0000000d0023', '00000000-0000-7000-8000-00000000d023', 'Nadja Ryd', 'bartendern', true);
insert into public.npc (chronicle_id, slug, name, kind, persona_id)
values ('00000000-0000-7000-8000-0000000000e3', 'nadja', 'Nadja Ryd', 'vampire', '00000000-0000-7000-8000-0000000d0023');
insert into public.recognition (observer_character_id, persona_id, level, face_known, name_known) values
  ('00000000-0000-7000-8000-00000000a023', '00000000-0000-7000-8000-0000000b0023', 2, true, true);
insert into public.evidence (id, chronicle_id, holder_character_id, summary, source) values
  ('00000000-0000-7000-8000-0000000e1023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-7000-8000-00000000a023', 'Viktors kopia', 'Skåp 41'),
  ('00000000-0000-7000-8000-0000000e2023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-7000-8000-00000000a023', 'Garderobskvittot', 'Sista Skiftet'),
  ('00000000-0000-7000-8000-0000000e3023', '00000000-0000-7000-8000-0000000000e3', '00000000-0000-7000-8000-00000000a023', 'Protokollet', 'Hovet');

create temp table o1 as select public.offer_evidence('00000000-0000-7000-8000-00000000a023',
  '00000000-0000-7000-8000-0000000e1023', '00000000-0000-7000-8000-0000000b0023', 'Jag står för skulden om hovet frågar.', 24) as id;
select isnt((select id from o1), null, 'Ada ber Bo förvara kopian');
select throws_ok($$ select public.offer_evidence('00000000-0000-7000-8000-00000000a023',
  '00000000-0000-7000-8000-0000000e2023', '00000000-0000-7000-8000-0000000c0023', 'Snälla.', 24) $$,
  'P0001', 'NOT_KNOWN', 'bara till någon man vet namnet på');
select throws_ok($$ select public.offer_evidence('00000000-0000-7000-8000-00000000a023',
  '00000000-0000-7000-8000-0000000e1023', '00000000-0000-7000-8000-0000000b0023', 'Igen.', 24) $$,
  '23505', null, 'ett öppet erbjudande per bevis');
select is((select holder_character_id from public.evidence where id = '00000000-0000-7000-8000-0000000e1023'),
  '00000000-0000-7000-8000-00000000a023'::uuid, 'kopian stannar hos Ada tills Bo svarar');

-- Läsning.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000023bb';
select is(jsonb_array_length(public.my_offers('00000000-0000-7000-8000-00000000b023')), 1, 'Bo ser erbjudandet');
select is(public.my_offers('00000000-0000-7000-8000-00000000b023') -> 0 ->> 'terms', 'Jag står för skulden om hovet frågar.',
  'med Adas egna ord');
select ok(position('a023' in public.my_offers('00000000-0000-7000-8000-00000000b023')::text) = 0, 'utan Adas rollperson-id');
select ok(exists (select 1 from public.my_attention('00000000-0000-7000-8000-00000000b023') where kind = 'offer'),
  'det står under Kräver svar');
select throws_ok($$ select * from public.evidence_offer $$, '42501', null, 'tabellen läses aldrig direkt');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000023cc';
select is(public.my_offers('00000000-0000-7000-8000-00000000c023'), '[]'::jsonb, 'Cleo ser ingenting');
select is(public.my_offers('00000000-0000-7000-8000-00000000b023'), '[]'::jsonb, 'inte heller genom Bos id');
reset role;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000023aa';

-- Motkrav och svar.
select is(public.answer_offer('00000000-0000-7000-8000-00000000b023', (select id from o1), 'counter',
  'Om du inte säger mitt namn till Ruth.'), 'countered', 'Bo ställer ett motkrav');
select ok(exists (select 1 from public.my_attention('00000000-0000-7000-8000-00000000a023') where kind = 'offer'),
  'Ada ser motkravet under Kräver svar');
select throws_ok(format($$ select public.answer_offer('00000000-0000-7000-8000-00000000b023', %L, 'accept', '') $$,
  (select id from o1)), 'P0001', 'INVALID', 'Bo kan inte godta sitt eget motkrav');
select is(public.answer_offer('00000000-0000-7000-8000-00000000a023', (select id from o1), 'accept', ''), 'accepted',
  'Ada godtar');
select is((select holder_character_id from public.evidence where id = '00000000-0000-7000-8000-0000000e1023'),
  '00000000-0000-7000-8000-00000000b023'::uuid, 'kopian är hos Bo');

-- Ett nej, och Nadja som reserv.
create temp table o2 as select public.offer_evidence('00000000-0000-7000-8000-00000000a023',
  '00000000-0000-7000-8000-0000000e2023', '00000000-0000-7000-8000-0000000b0023', 'Bara över natten.', 12) as id;
select public.answer_offer('00000000-0000-7000-8000-00000000b023', (select id from o2), 'decline', '');
select public.offer_fallback('00000000-0000-7000-8000-00000000a023', (select id from o2));
select is((select holder_character_id from public.evidence where id = '00000000-0000-7000-8000-0000000e2023'),
  '00000000-0000-7000-8000-00000000d023'::uuid, 'Nadja förvarar kvittot');
select is((select status from public.boon where debtor_character_id = '00000000-0000-7000-8000-00000000a023'), 'active',
  'och Ada är skyldig henne en tjänst');

-- Utan svar.
create temp table o3 as select public.offer_evidence('00000000-0000-7000-8000-00000000a023',
  '00000000-0000-7000-8000-0000000e3023', '00000000-0000-7000-8000-0000000b0023', 'Till i morgon.', 6) as id;
update public.evidence_offer set respond_by = now() - interval '1 minute' where id = (select id from o3);
select throws_ok(format($$ select public.answer_offer('00000000-0000-7000-8000-00000000b023', %L, 'accept', '') $$,
  (select id from o3)), 'P0001', 'EXPIRED', 'för sent att svara');
select is((select x ->> 'status' from jsonb_array_elements(public.my_offers('00000000-0000-7000-8000-00000000a023')) x
            where x ->> 'title' = 'Protokollet'), 'expired', 'Ada ser att det gick ut');

select * from finish();
rollback;
