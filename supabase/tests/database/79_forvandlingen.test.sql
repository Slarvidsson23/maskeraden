-- Förvandlingen (G5). En människa blir vampyr med klan, generation och skapare, får 2 blod och låsta discipliner,
-- och kan bara förvandlas en gång.
begin;
select plan(8);

create temp table k on commit drop as select public.build_world('karpaterna-1444') as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000079aa', 'a79@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation)
select '00000000-0000-7000-8000-00000000a079', id, '00000000-0000-0000-0000-0000000079aa', 'mortal_pc', 'active', 'brujah', 13 from k;
insert into public.character_sheet (character_id, blood_cur, willpower_perm, willpower_cur)
values ('00000000-0000-7000-8000-00000000a079', 7, 4, 4);

select public.apply_story_effects('00000000-0000-7000-8000-00000000a079',
  '[{"type": "embrace", "generation": 7, "sire": "Marchettus den djärve"}]', null, 10, 'Middagen', 'middagen');
select is((select kind from public.character where id = '00000000-0000-7000-8000-00000000a079'), 'vampire', 'hon är vampyr');
select is((select true_clan from public.character where id = '00000000-0000-7000-8000-00000000a079'), 'brujah',
          'i den klan förberättelsen gav henne');
select is((select true_generation::int from public.character where id = '00000000-0000-7000-8000-00000000a079'), 7,
          'i skaparens generation plus ett');
select is((select sire_label from public.character where id = '00000000-0000-7000-8000-00000000a079'), 'Marchettus den djärve',
          'och vet vem som gjorde det');
select is((select blood_cur::int from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a079'), 2,
          'med 2 blod i ådrorna');
select is((select disciplines_locked from public.character where id = '00000000-0000-7000-8000-00000000a079'), true,
          'och låsta discipliner');
select is((public.apply_story_effects('00000000-0000-7000-8000-00000000a079',
           '[{"type": "embrace", "generation": 5, "sire": "x"}]', null, 10, 'X', 'x') -> 0 ->> 'result'), 'unchanged',
          'en vampyr förvandlas inte igen');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a079', '[{"type": "unlock_disciplines"}]', null, 10, 'X', 'x');
select is((select disciplines_locked from public.character where id = '00000000-0000-7000-8000-00000000a079'), false,
          'tills någon visar henne vad blodet kan');

select * from finish();
rollback;
