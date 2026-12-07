-- Registerutdrag, radering och felrapporter: spelaren får sina egna uppgifter, raderingen tar allt och stoppas inte
-- av andras rader, och bara spelservern gör det.
begin;
select plan(9);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000055aa', 'a55@example.com'),
  ('00000000-0000-0000-0000-0000000055bb', 'b55@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select x.c, w.id, x.a, 'vampire', 'active', 'brujah', 13, 'recognized', false, 'fledgling'
  from w, (values ('00000000-0000-7000-8000-00000000a055'::uuid, '00000000-0000-0000-0000-0000000055aa'::uuid),
                  ('00000000-0000-7000-8000-00000000b055'::uuid, '00000000-0000-0000-0000-0000000055bb'::uuid)) x(c, a);
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-00000000a155', '00000000-0000-7000-8000-00000000a055', 'Sanna Brink', 'x', true),
  ('00000000-0000-7000-8000-00000000b155', '00000000-0000-7000-8000-00000000b055', 'Ada Lund', 'y', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a055', 5, 3, 5);
-- A skriver ett brev till B och är skyldig B en tjänst: rader i B:s spel som pekar på A.
insert into public.letter (chronicle_id, from_character_id, from_persona_id, to_character_id, to_persona_id, body, deliver_at)
select id, '00000000-0000-7000-8000-00000000a055', '00000000-0000-7000-8000-00000000a155',
       '00000000-0000-7000-8000-00000000b055', '00000000-0000-7000-8000-00000000b155', 'Hej Ada.', now() from w;
insert into public.boon (chronicle_id, creditor_character_id, creditor_persona_id, debtor_character_id, debtor_persona_id,
                         level, terms, proposed_by)
select id, '00000000-0000-7000-8000-00000000b055', '00000000-0000-7000-8000-00000000b155',
       '00000000-0000-7000-8000-00000000a055', '00000000-0000-7000-8000-00000000a155', 'minor', 'En tjänst.', 'debtor' from w;

select isnt(public.report_bug('00000000-0000-0000-0000-0000000055aa', 'i-natt', 'Knappen gör inget.', 'test'), null,
            'en felrapport sparas');
select is(public.my_data_export('00000000-0000-0000-0000-0000000055aa') #>> '{characters,0,letters_written,0,body}',
          'Hej Ada.', 'utdraget har det spelaren skrev');
select is(jsonb_array_length(public.my_data_export('00000000-0000-0000-0000-0000000055aa') -> 'bug_reports'), 1,
          'och hennes felrapporter');
select ok(public.my_data_export('00000000-0000-0000-0000-0000000055aa')::text not like '%Ada Lund%',
          'men inget om någon annan');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000055bb';
select is((select count(*)::int from public.bug_report), 0, 'en annan spelare ser inte felrapporten');
select throws_ok($$ select public.purge_account('00000000-0000-0000-0000-0000000055aa') $$, '42501', null,
                 'bara spelservern raderar');
reset role;

select lives_ok($$ select public.purge_account('00000000-0000-0000-0000-0000000055aa') $$,
                'raderingen går igenom fast andra rader pekar på rollen');
select is((select count(*)::int from public.character where account_id = '00000000-0000-0000-0000-0000000055aa'), 0,
          'kontot och rollpersonen är borta');
select is((select count(*)::int from public.character where id = '00000000-0000-7000-8000-00000000b055'), 1,
          'den andra spelaren finns kvar');

select * from finish();
rollback;
