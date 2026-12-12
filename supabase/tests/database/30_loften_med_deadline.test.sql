-- Löften med deadline: ett hållet löfte får inga följder, ett brutet får dem. Läckagetest: bara den egna rollen
-- ser sina löften.
begin;
select plan(10);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ea', 'test30', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000030aa', 'a30@example.com'),
  ('00000000-0000-0000-0000-0000000030bb', 'b30@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a030', '00000000-0000-7000-8000-0000000000ea', '00000000-0000-0000-0000-0000000030aa', 'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b030', '00000000-0000-7000-8000-0000000000ea', '00000000-0000-0000-0000-0000000030bb', 'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a030'), ('00000000-0000-7000-8000-00000000b030');

-- Ada lovade två saker. Det ena håller hon.
insert into public.delayed_consequence (character_id, run_at, effects, note, title) values
  ('00000000-0000-7000-8000-00000000a030', now() + interval '2 days',
   '[{"type":"unless","flag":"t.hallet","promise":"Du lovade att komma."},{"type":"flag","key":"t.svikit","value":true}]',
   'Du kom inte.', 'Lucia'),
  ('00000000-0000-7000-8000-00000000a030', now() + interval '2 days',
   '[{"type":"unless","flag":"t.annat","promise":"Du lovade något annat."},{"type":"flag","key":"t.svikit2","value":true}]',
   'Du höll det inte.', 'Annat');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000030aa';
select is(jsonb_array_length(public.my_promises('00000000-0000-7000-8000-00000000a030')), 2, 'Ada ser sina löften');
select is(public.my_promises('00000000-0000-7000-8000-00000000b030'), '[]'::jsonb, 'men inte Bos');
select throws_ok($$ select * from public.delayed_consequence $$, '42501', null, 'följderna läses aldrig direkt');
reset role;

insert into public.character_flag (character_id, key, value) values ('00000000-0000-7000-8000-00000000a030', 't.hallet', true);
-- R1 i omtestet: ett hållet löfte avgörs genast, inte först när fristen går ut.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000030aa';
-- Sedan korrigeringsplanen 12 dec står det hållna löftet kvar en vecka, med läget i ord.
select is((select count(*)::int from jsonb_array_elements(public.my_promises('00000000-0000-7000-8000-00000000a030')) x
            where x ->> 'status' = 'vantar'), 1,
          'det hållna löftet står inte längre bland de kommande');
select ok(not exists (select 1 from jsonb_array_elements(public.night_compass('00000000-0000-7000-8000-00000000a030') -> 'next') x
                       where x ->> 'kind' = 'promise' and x ->> 'text' = 'Du lovade att komma.'),
          'och inte i kompassen');
reset role;
-- Att flaggan sätts igen avgör inget en gång till.
update public.character_flag set value = true where character_id = '00000000-0000-7000-8000-00000000a030' and key = 't.hallet';
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a030'
            and template = 'story.promise_kept'), 1, 'beskedet om det hållna löftet kommer en gång');
update public.delayed_consequence set run_at = now() - interval '1 minute' where done_at is null;
select is(public.run_delayed_consequences(), 1, 'bara det andra förfaller');
select ok(not exists (select 1 from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a030'
                        and key = 't.svikit'), 'det hållna löftet får inga följder');
select ok(exists (select 1 from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a030'
                    and key = 't.svikit2'), 'det brutna får sina');
select is((select count(*)::int from public.observation where recipient_character_id = '00000000-0000-7000-8000-00000000a030'
            and template = 'story.promise_kept'), 1, 'och Ada får veta att hon höll det');

select * from finish();
rollback;
