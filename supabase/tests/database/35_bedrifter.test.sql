-- Bedrifterna: rollens egna segrar, och bara hennes.
begin;
select plan(4);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000e5', 'test35', 'Test');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000035aa', 'a35@example.com'),
  ('00000000-0000-0000-0000-0000000035bb', 'b35@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000c035', '00000000-0000-7000-8000-0000000000e5',
   '00000000-0000-0000-0000-0000000035aa', 'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-00000000d035', '00000000-0000-7000-8000-00000000c035', 'Vera', 'en kvinna i grått', true);
insert into public.status_marker (chronicle_id, subject_character_id, subject_persona_id, issuer_label, positive, label,
                                  event_text, event_key)
values ('00000000-0000-7000-8000-0000000000e5', '00000000-0000-7000-8000-00000000c035',
        '00000000-0000-7000-8000-00000000d035', 'Fursten', true, 'Gästfri', 'Höll en salong som talades om.', 'test35'),
       ('00000000-0000-7000-8000-0000000000e5', '00000000-0000-7000-8000-00000000c035',
        '00000000-0000-7000-8000-00000000d035', 'Fursten', false, 'Slarvig', 'Glömde sitt löfte.', 'test35b');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000035aa';
select is(jsonb_array_length(public.my_feats('00000000-0000-7000-8000-00000000c035')), 1, 'en positiv markering är en bedrift');
select is(public.my_feats('00000000-0000-7000-8000-00000000c035') -> 0 ->> 'title', 'Gästfri', 'med sin titel');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000035bb';
select is(public.my_feats('00000000-0000-7000-8000-00000000c035'), '[]'::jsonb, 'en annan spelare ser ingenting');
reset role;

set local role anon;
select throws_ok($$ select public.my_feats('00000000-0000-7000-8000-00000000c035') $$, '42501', null, 'anon får inte fråga');
reset role;

select * from finish();
rollback;
