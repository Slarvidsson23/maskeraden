-- Övertygelserna (Björn, 12 december): de står på rollen, bara spelaren själv läser dem, och bara spelservern ändrar
-- dem. Vilja kommer tillbaka när en övertygelse hölls, aldrig över det permanenta värdet.
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000067aa', 'a67@example.com'),
  ('00000000-0000-0000-0000-0000000067bb', 'b67@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier, concept) values
  ('00000000-0000-7000-8000-00000000a067', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000067aa', 'vampire', 'active', 'nosferatu', 13, 'newcomer', false, 'fledgling', 'lakarstudenten'),
  ('00000000-0000-7000-8000-00000000b067', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000067bb', 'vampire', 'active', 'ventrue', 13, 'newcomer', false, 'fledgling', 'arvtagaren');
insert into public.character_sheet (character_id, willpower_perm, willpower_cur) values
  ('00000000-0000-7000-8000-00000000a067', 4, 3), ('00000000-0000-7000-8000-00000000b067', 4, 4);

select public.convictions_save('00000000-0000-7000-8000-00000000a067',
  '[{"key":"ingen-ska-do","state":"lever","checked":"2026-12-12"},{"key":"aldrig-mot-bandet","state":"sviktar","checked":"2026-12-12"}]',
  '[{"key":"ingen-ska-do","kind":"holl","text":"Du höll fast."}]', 1);
select is((select convictions -> 1 ->> 'state' from public.character where id = '00000000-0000-7000-8000-00000000a067'),
          'sviktar', 'läget sparas');
select is((select willpower_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a067'),
          4::smallint, 'Vilja tillbaka');
select public.convictions_save('00000000-0000-7000-8000-00000000a067', '[]', '[]', 1);
select is((select willpower_cur from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a067'),
          4::smallint, 'aldrig över det permanenta');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000067bb';
select is((select count(*)::int from public.character where id = '00000000-0000-7000-8000-00000000a067'), 0,
          'en annan spelare läser inte rollens övertygelser');
select throws_ok($$select public.convictions_save('00000000-0000-7000-8000-00000000b067', '[]', '[]', 3)$$,
                 '42501', null, 'klienten sätter inte sina egna övertygelser eller sin Vilja');
select throws_ok($$update public.character set convictions = '[]' where id = '00000000-0000-7000-8000-00000000b067'$$,
                 '42501', null, 'och skriver inte i rollen');

select * from finish();
rollback;
