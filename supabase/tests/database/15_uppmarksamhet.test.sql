-- Uppmärksamhet: det som kräver svar listas per roll, skilt från oläst. Med läckagetester.
begin;
select plan(10);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000cf', 'test15', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000015aa', 'a15@example.com'),
  ('00000000-0000-0000-0000-0000000015bb', 'b15@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a015', '00000000-0000-7000-8000-0000000000cf', '00000000-0000-0000-0000-0000000015aa', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b015', '00000000-0000-7000-8000-0000000000cf', '00000000-0000-0000-0000-0000000015bb', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0015', '00000000-0000-7000-8000-00000000a015', 'Ada', 'en kvinna', true),
  ('00000000-0000-7000-8000-0000000b0015', '00000000-0000-7000-8000-00000000b015', 'Bo', 'en man', true);
insert into public.place (id, chronicle_id, slug, name, kind)
values ('00000000-0000-7000-8000-0000000005f1', '00000000-0000-7000-8000-0000000000cf', 'museet', 'Museet', 'elysium');

-- En kallelse till Ada, med svarstid i morgon.
insert into public.court_case (chronicle_id, kind, subject_character_id, subject_persona_id, claim, deadline, opened_by_label)
values ('00000000-0000-7000-8000-0000000000cf', 'summons', '00000000-0000-7000-8000-00000000a015',
        '00000000-0000-7000-8000-0000000a0015', '{"text":"Filmen från kaj 4."}', now() + interval '1 day', 'Sheriffen');
-- Bo föreslår att Ada står i skuld till honom: Ada ska svara.
insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id, debtor_persona_id,
                         level, terms, proposed_by)
values ('00000000-0000-7000-8000-0000000000cf', '00000000-0000-7000-8000-00000000b015', '00000000-0000-7000-8000-0000000b0015',
        '00000000-0000-7000-8000-00000000a015', '00000000-0000-7000-8000-0000000a0015', 'minor', 'Att hålla tyst om filmen.', 'creditor');
-- En inbjudan som Ada inte har svarat på, om två dagar.
insert into public.event (id, chronicle_id, host_character_id, host_persona_id, place_id, title, starts_at, ends_at, visibility)
values ('00000000-0000-7000-8000-0000000005e1', '00000000-0000-7000-8000-0000000000cf', '00000000-0000-7000-8000-00000000b015',
        '00000000-0000-7000-8000-0000000b0015', '00000000-0000-7000-8000-0000000005f1', 'Salong', now() + interval '2 days',
        now() + interval '2 days 3 hours', 'invite');
insert into public.event_invite (event_id, character_id) values
  ('00000000-0000-7000-8000-0000000005e1', '00000000-0000-7000-8000-00000000a015');

-- Två olästa poster, varav en är kallelsens kopia i inkorgen.
create temp table ev as select public.new_event('00000000-0000-7000-8000-0000000000cf', 'test', 'test',
  '00000000-0000-7000-8000-0000000000cf', '{}', '{}') as id;
insert into public.observation (id, event_id, recipient_character_id, template, params, channel)
select v.id::uuid, (select id from ev), v.who::uuid, 'receipt', v.p::jsonb, 'inbox'
  from (values
    ('00000000-0000-7000-8000-00000000c115', '00000000-0000-7000-8000-00000000a015', '{"text":"Ett"}'),
    ('00000000-0000-7000-8000-00000000c215', '00000000-0000-7000-8000-00000000a015', '{"text":"Två"}'),
    ('00000000-0000-7000-8000-00000000c315', '00000000-0000-7000-8000-00000000b015', '{"text":"Bos"}')) v(id, who, p);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000015aa';
select is((select array_agg(kind) from public.my_attention('00000000-0000-7000-8000-00000000a015')),
  array['summons', 'event', 'boon_proposed'], 'Ada ser tre saker som kräver svar, närmaste svarstid först');
select is((select view || '/' || tab from public.my_attention('00000000-0000-7000-8000-00000000a015') where kind = 'event'),
  'inbox/calendar', 'inbjudan leder till Inkorg, Kalender');
select unalike((select json_agg(x)::text from public.my_attention('00000000-0000-7000-8000-00000000a015') x),
  '%00000000-0000-7000-8000-00000000b015%', 'listan innehåller inga rollperson-id');
select is((select count(*)::int from public.my_attention('00000000-0000-7000-8000-00000000b015')), 0,
  'Ada ser inte Bos lista');
select is(public.mark_read_ids('00000000-0000-7000-8000-00000000a015',
  array['00000000-0000-7000-8000-00000000c115'::uuid, '00000000-0000-7000-8000-00000000c315'::uuid]), 1,
  'bara de egna, sedda posterna markeras');
select is((public.unread_counts('00000000-0000-7000-8000-00000000a015') ->> 'inbox')::int, 1, 'den andra posten är fortfarande oläst');
select is((select count(*)::int from public.my_attention('00000000-0000-7000-8000-00000000a015')), 3,
  'en läsmarkering ändrar inget svarskrav');
select throws_ok($$select public.mark_read_ids('00000000-0000-7000-8000-00000000b015', array['00000000-0000-7000-8000-00000000c315'::uuid])$$,
  'P0002', null, 'Ada kan inte markera Bos poster');
reset role;

-- Svar tar bort kravet.
update public.court_case set status = 'recognized' where subject_character_id = '00000000-0000-7000-8000-00000000a015';
insert into public.event_rsvp (event_id, character_id, status)
values ('00000000-0000-7000-8000-0000000005e1', '00000000-0000-7000-8000-00000000a015', 'yes');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000015aa';
select is((select array_agg(kind) from public.my_attention('00000000-0000-7000-8000-00000000a015')), array['boon_proposed'],
  'ett besvarat krav försvinner ur listan');
reset role;
select is((select read_at from public.observation where id = '00000000-0000-7000-8000-00000000c315'), null,
  'Bos post är orörd');

select * from finish();
rollback;
