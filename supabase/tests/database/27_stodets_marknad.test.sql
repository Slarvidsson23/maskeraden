-- Stödets marknad: kandidatur, stöd som köps över till högre pris, tjänsten som priset, och avgörandet. Med
-- läckagetester: tabellerna läses aldrig direkt, och race_view visar inte vilken rollperson en annan kandidat är.
begin;
select plan(19);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e7', 'test27', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000007c1', '00000000-0000-7000-8000-0000000000e7', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into public.office (chronicle_id, kind, name, piece, sort)
values ('00000000-0000-7000-8000-0000000000e7', 'herald', 'Härold', '♙', 9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000027aa', 'a27@example.com'),
  ('00000000-0000-0000-0000-0000000027bb', 'b27@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a027', '00000000-0000-7000-8000-0000000000e7', '00000000-0000-0000-0000-0000000027aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b027', '00000000-0000-7000-8000-0000000000e7', '00000000-0000-0000-0000-0000000027bb', 'vampire', 'active', 'brujah', 12, 'newcomer', false, 'fledgling'),
  -- Bifigurerna: Alva, Tove och seneschalen.
  ('00000000-0000-7000-8000-00000000c027', '00000000-0000-7000-8000-0000000000e7', null, 'vampire', 'active', 'toreador', 10, 'recognized', true, 'ancilla'),
  ('00000000-0000-7000-8000-00000000d027', '00000000-0000-7000-8000-0000000000e7', null, 'vampire', 'active', 'nosferatu', 9, 'recognized', true, 'ancilla'),
  ('00000000-0000-7000-8000-00000000e027', '00000000-0000-7000-8000-0000000000e7', null, 'vampire', 'active', 'ventrue', 9, 'recognized', true, 'ancilla');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0027', '00000000-0000-7000-8000-00000000a027', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0027', '00000000-0000-7000-8000-00000000b027', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0027', '00000000-0000-7000-8000-00000000c027', 'Alva Hed', 'en kvinna i röd kappa', true),
  ('00000000-0000-7000-8000-0000000d0027', '00000000-0000-7000-8000-00000000d027', 'Tove Svarte', 'en lång kvinna', true),
  ('00000000-0000-7000-8000-0000000e0027', '00000000-0000-7000-8000-00000000e027', 'Carl Holm', 'en man i väst', true);
insert into public.npc (id, chronicle_id, slug, name, kind, persona_id) values
  ('00000000-0000-7000-8000-0000000007a1', '00000000-0000-7000-8000-0000000000e7', 'alva-hed', 'Alva Hed', 'vampire', '00000000-0000-7000-8000-0000000c0027'),
  ('00000000-0000-7000-8000-0000000007a2', '00000000-0000-7000-8000-0000000000e7', 'tove-svarte', 'Tove Svarte', 'vampire', '00000000-0000-7000-8000-0000000d0027'),
  ('00000000-0000-7000-8000-0000000007a3', '00000000-0000-7000-8000-0000000000e7', 'carl-holm', 'Carl Holm', 'vampire', '00000000-0000-7000-8000-0000000e0027');
-- Ada står i Toves bok och har mött seneschalen. Bo har bara mött Tove.
insert into public.npc_memory (npc_id, character_id, attitude, marks) values
  ('00000000-0000-7000-8000-0000000007a2', '00000000-0000-7000-8000-00000000a027', 1, '{står i boken}'),
  ('00000000-0000-7000-8000-0000000007a3', '00000000-0000-7000-8000-00000000a027', 0, '{}'),
  ('00000000-0000-7000-8000-0000000007a2', '00000000-0000-7000-8000-00000000b027', 0, '{}');

insert into public.office_race (id, chronicle_id, slug, office_kind, title, npc_candidate, npc_weight, closes_at)
values ('00000000-0000-7000-8000-0000000007f1', '00000000-0000-7000-8000-0000000000e7', 'harold', 'herald', 'Härold',
        'alva-hed', 1, now() + interval '7 days');
insert into public.race_pledge (race_id, npc, candidate_character_id, level)
values ('00000000-0000-7000-8000-0000000007f1', 'carl-holm', null, 1);

-- Kandidatur.
select throws_ok($$ select public.race_declare('00000000-0000-7000-8000-00000000b027', 'harold') $$,
  'P0001', 'NOT_RECOGNIZED', 'bara erkända kan ställa upp');
select is(public.race_declare('00000000-0000-7000-8000-00000000a027', 'harold') ->> 'result', 'declared', 'Ada ställer upp');
select is((select heat from public.character_empire where character_id = '00000000-0000-7000-8000-00000000a027'),
  1::smallint, 'och syns');

-- Stöd: villkor och pris.
select throws_ok($$ select public.race_pledge('00000000-0000-7000-8000-00000000b027', 'harold', 'tove-svarte', 'npc') $$,
  'P0001', 'PLEDGE_BLOCKED', 'Tove stöder bara den som står i boken');
select is(public.race_pledge('00000000-0000-7000-8000-00000000a027', 'harold', 'tove-svarte',
  md5('00000000-0000-7000-8000-0000000007f1' || '00000000-0000-7000-8000-00000000a027')) ->> 'level', '1',
  'Ada köper Toves stöd för en liten tjänst');
select is((select level from public.boon where debtor_character_id = '00000000-0000-7000-8000-00000000a027'
            and creditor_character_id = '00000000-0000-7000-8000-00000000d027'), 'trivial', 'och står i skuld till Tove');
select is(public.race_pledge('00000000-0000-7000-8000-00000000a027', 'harold', 'carl-holm',
  md5('00000000-0000-7000-8000-0000000007f1' || '00000000-0000-7000-8000-00000000a027')) ->> 'level', '2',
  'seneschalens stöd kostar mer, eftersom Alva redan har det');
select is((select level from public.boon where debtor_character_id = '00000000-0000-7000-8000-00000000a027'
            and creditor_character_id = '00000000-0000-7000-8000-00000000e027'), 'minor', 'en mindre tjänst');
select throws_ok($$ select public.race_pledge('00000000-0000-7000-8000-00000000a027', 'harold', 'carl-holm',
  md5('00000000-0000-7000-8000-0000000007f1' || '00000000-0000-7000-8000-00000000a027')) $$,
  'P0001', 'ALREADY_PLEDGED', 'samma stöd köps inte två gånger');
select throws_ok($$ select public.race_pledge('00000000-0000-7000-8000-00000000a027', 'harold', 'tove-svarte', 'ffff') $$,
  'P0001', 'NOT_FOUND', 'okänd kandidat');

-- Läckage.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000027bb';
select throws_ok($$ select * from public.race_pledge $$, '42501', null, 'stödet läses aldrig direkt');
select throws_ok($$ select * from public.race_candidate $$, '42501', null, 'kandidaterna läses aldrig direkt');
select is(public.race_view('00000000-0000-7000-8000-00000000b027') -> 0 -> 'candidates' -> 0 ->> 'id', null,
  'Bo ser inte vilken rollperson Ada är');
select is(public.race_view('00000000-0000-7000-8000-00000000b027') -> 0 -> 'candidates' -> 0 ->> 'label', 'en kvinna',
  'bara det han känner henne som');
select is(jsonb_array_length(public.race_view('00000000-0000-7000-8000-00000000b027') -> 0 -> 'pledges'), 1,
  'Bo ser bara stödet från den han har mött');
select is(public.race_view('00000000-0000-7000-8000-00000000a027'), '[]'::jsonb, 'Bo läser inte Adas vy');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000027aa';
select is(public.race_view('00000000-0000-7000-8000-00000000a027') -> 0 -> 'candidates' -> 0 ->> 'me', 'true',
  'Ada ser sig själv');
reset role;

-- Avgörandet: Ada har två röster, Alva sin egen. Ada blir härold.
update public.office_race set closes_at = now() - interval '1 minute';
select is(public.resolve_office_races('00000000-0000-7000-8000-0000000000e7'), 1, 'loppet avgörs');
select is((select m.holder_character_id from public.mandate m join public.office o on o.id = m.office_id
            where o.chronicle_id = '00000000-0000-7000-8000-0000000000e7' and o.kind = 'herald' and m.revoked_at is null),
  '00000000-0000-7000-8000-00000000a027'::uuid, 'Ada är härold');

select * from finish();
rollback;
