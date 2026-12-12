-- Följden för den som drabbades (korrigeringsplanen 12 dec): ett val under syndens tröskel sparar vem som påverkades
-- och var. Raden och flaggan är rollens egna; ingen annan spelare kan läsa dem.
begin;
select plan(7);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c8', 'test58', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a8', 'a58@example.com'),
  ('00000000-0000-0000-0000-0000000000b8', 'b58@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a058', '00000000-0000-7000-8000-0000000000c8', '00000000-0000-0000-0000-0000000000a8',
   'vampire', 'active', 'nosferatu', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b058', '00000000-0000-7000-8000-0000000000c8', '00000000-0000-0000-0000-0000000000b8',
   'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a058'), ('00000000-0000-7000-8000-00000000b058');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a058'::uuid,
  '[{"type":"blood","amount":2},
    {"type":"affected","person":"Hassan","key":"hassan.svek","kind":"skada","place":"nattkliniken",
     "note":"Han vaknade på pallen med den andra muggen full och kall."}]',
  'farjelaget', 12, 'Kaffe åt nattvakten', 'kaffe-at-nattvakten');

select is((select count(*)::int from public.person_trace where character_id = '00000000-0000-7000-8000-00000000a058'),
          1, 'följden sparas, fast samvetet inte prövades');
select is((select place from public.person_trace where character_id = '00000000-0000-7000-8000-00000000a058'),
          'nattkliniken', 'på platsen där det hände');
select ok((select value from public.character_flag
            where character_id = '00000000-0000-7000-8000-00000000a058' and key = 'hassan.svek'),
          'och flaggan låter nästa möte känna av det');

-- Läckagetest: B ser inte A:s följder.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b8';
select is((select count(*)::int from public.person_trace), 0, 'en annan spelare ser inga följder');
select throws_ok($$insert into public.person_trace (character_id, person, key, kind, place, note)
                   values ('00000000-0000-7000-8000-00000000b058', 'x', 'x', 'mote', 'kaj-4', 'x')$$,
                 '42501', null, 'klienten skriver inte följder');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
select is((select count(*)::int from public.person_trace), 1, 'rollens egen spelare ser sin följd');
select is((select person from public.person_trace), 'Hassan', 'med personens namn');

select * from finish();
rollback;
