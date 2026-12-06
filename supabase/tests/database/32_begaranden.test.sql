-- Begäranden: gå i god, vittna, eget villkor, svek med ett förvarat bevis. Med läckagetester.
begin;
select plan(15);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ec', 'test32', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000032aa', 'a32@example.com'),
  ('00000000-0000-0000-0000-0000000032bb', 'b32@example.com'),
  ('00000000-0000-0000-0000-0000000032cc', 'c32@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a032', '00000000-0000-7000-8000-0000000000ec', '00000000-0000-0000-0000-0000000032aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b032', '00000000-0000-7000-8000-0000000000ec', '00000000-0000-0000-0000-0000000032bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000c032', '00000000-0000-7000-8000-0000000000ec', '00000000-0000-0000-0000-0000000032cc', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0032', '00000000-0000-7000-8000-00000000a032', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0032', '00000000-0000-7000-8000-00000000b032', 'Bo', 'en man', true),
  ('00000000-0000-7000-8000-0000000c0032', '00000000-0000-7000-8000-00000000c032', 'Cia', 'en kvinna i grått', true);
insert into public.recognition (observer_character_id, persona_id, level, name_known) values
  ('00000000-0000-7000-8000-00000000a032', '00000000-0000-7000-8000-0000000b0032', 1, true),
  ('00000000-0000-7000-8000-00000000b032', '00000000-0000-7000-8000-0000000a0032', 1, true),
  ('00000000-0000-7000-8000-00000000b032', '00000000-0000-7000-8000-0000000c0032', 1, true);
insert into public.knowledge_item (character_id, key, title, body, certainty) values
  ('00000000-0000-7000-8000-00000000b032', 'k.sett', 'Det Bo såg', 'Bo såg mannen i grå rock.', 'säker');

-- Gå i god för mig.
select throws_ok($$ select public.request_send('00000000-0000-7000-8000-00000000a032', 'vouch',
  '00000000-0000-7000-8000-0000000c0032', 'Gå i god för mig.', 24) $$, 'P0001', 'NOT_KNOWN', 'bara den man vet namnet på');
select ok(public.request_send('00000000-0000-7000-8000-00000000a032', 'vouch', '00000000-0000-7000-8000-0000000b0032',
  'Gå i god för mig inför fursten.', 24) is not null, 'Ada ber Bo gå i god');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000032cc';
select throws_ok($$ select * from public.player_request $$, '42501', null, 'begärandena läses aldrig direkt');
select is(public.my_requests('00000000-0000-7000-8000-00000000c032'), '[]'::jsonb, 'Cia ser ingenting');
select is(public.my_requests('00000000-0000-7000-8000-00000000a032'), '[]'::jsonb, 'och inte Adas');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000032bb';
select is(public.my_requests('00000000-0000-7000-8000-00000000b032') -> 0 ->> 'text', 'Gå i god för mig inför fursten.',
  'Bo läser Adas egna ord');
select is((select count(*)::int from public.my_attention('00000000-0000-7000-8000-00000000b032') where kind = 'request'), 1,
  'och ser den under Kräver svar');
reset role;

select is(public.request_answer('00000000-0000-7000-8000-00000000b032', (select id from public.player_request where kind = 'vouch'),
  'accept', null, null), 'accepted', 'Bo går i god');
select is((select label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a032'),
  'Borgen', 'Ada har en borgen');
-- Ada får en anmärkning: Bos borgen faller på honom.
insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_label, positive, label,
                                  event_text, event_key)
values ('00000000-0000-7000-8000-0000000000ec', '00000000-0000-7000-8000-00000000a032',
        '00000000-0000-7000-8000-0000000a0032', 'Fursten', false, 'Brutit lag', 'Bröt mot traditionerna.', 'test:1');
select is((select label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000b032'),
  'Fel borgen', 'Bo får en anmärkning för sin borgen');

-- Vittna för mig, med eget villkor.
select public.request_send('00000000-0000-7000-8000-00000000a032', 'witness', '00000000-0000-7000-8000-0000000b0032',
  'Vittna om det du såg.', 24);
select is(public.request_answer('00000000-0000-7000-8000-00000000b032', (select id from public.player_request where kind = 'witness'),
  'counter', 'Om du betalar min skuld till Tove.', 'k.sett'), 'countered', 'Bo ställer ett eget villkor');
select is(public.request_answer('00000000-0000-7000-8000-00000000a032', (select id from public.player_request where kind = 'witness'),
  'accept', null, null), 'accepted', 'Ada godtar');
select is((select certainty from public.knowledge_item where character_id = '00000000-0000-7000-8000-00000000a032'
            and key = 'k.sett'), 'trolig', 'vittnesmålet är mindre säkert än det Bo själv vet');

-- Svek: Bo förvarar ett bevis åt Ada och ger det till Cia.
insert into public.evidence (id, chronicle_id, summary, source, holder_character_id)
values ('00000000-0000-7000-8000-0000000032e1', '00000000-0000-7000-8000-0000000000ec', 'Filmen', 'test',
        '00000000-0000-7000-8000-00000000b032');
insert into public.evidence_offer (chronicle_id, evidence_id, from_character_id, from_persona_id, to_character_id,
                                   to_persona_id, terms, status, respond_by)
values ('00000000-0000-7000-8000-0000000000ec', '00000000-0000-7000-8000-0000000032e1',
        '00000000-0000-7000-8000-00000000a032', '00000000-0000-7000-8000-0000000a0032',
        '00000000-0000-7000-8000-00000000b032', '00000000-0000-7000-8000-0000000b0032', 'Förvara den till audiensen.',
        'accepted', now() + interval '1 day');
select public.evidence_betray('00000000-0000-7000-8000-00000000b032', (select id from public.evidence_offer),
  '00000000-0000-7000-8000-0000000c0032');
select is((select holder_character_id from public.evidence where id = '00000000-0000-7000-8000-0000000032e1'),
  '00000000-0000-7000-8000-00000000c032'::uuid, 'Cia har filmen nu');
select is((select params ->> 'terms' from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a032'
            and template = 'offer.betrayed'), 'Förvara den till audiensen.', 'Ada får veta, med sina egna ord');

select * from finish();
rollback;
