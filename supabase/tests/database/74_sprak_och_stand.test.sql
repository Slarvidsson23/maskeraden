-- Språk, läskunnighet och stånd (G2). Befintliga rollpersoner talar svenska, kan läsa och har inget stånd; ogiltiga
-- värden stoppas; och en annan spelare ser inte rollens språk eller stånd.
begin;
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000074aa', 'a74@example.com'),
  ('00000000-0000-0000-0000-0000000074bb', 'b74@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a074', '01938000-0000-7000-8000-000000000001',
        '00000000-0000-0000-0000-0000000074aa', 'vampire', 'active', 'ventrue', 12, 'guest', false, 'fledgling');

select is((select languages from public.character where id = '00000000-0000-7000-8000-00000000a074'), array['svenska'],
          'en rollperson talar svenska om inget annat sägs');
select is((select literate from public.character where id = '00000000-0000-7000-8000-00000000a074'), true, 'och kan läsa');
select is((select estate from public.character where id = '00000000-0000-7000-8000-00000000a074'), null, 'utan stånd');

select lives_ok($$ update public.character set languages = '{italienska,latin}', literate = false, estate = 'borgare'
                   where id = '00000000-0000-7000-8000-00000000a074' $$, 'en rollperson i 1444 kan få språk och stånd');
select throws_ok($$ update public.character set estate = 'kung' where id = '00000000-0000-7000-8000-00000000a074' $$,
                 '23514', null, 'okänt stånd stoppas');
select throws_ok($$ update public.character set languages = '{}' where id = '00000000-0000-7000-8000-00000000a074' $$,
                 '23514', null, 'utan modersmål stoppas');
select throws_ok($$ update public.character set languages = '{Latin!}' where id = '00000000-0000-7000-8000-00000000a074' $$,
                 '23514', null, 'en ogiltig språknyckel stoppas');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000074bb';
select is((select count(*)::int from public.character where id = '00000000-0000-7000-8000-00000000a074'), 0,
          'en annan spelare ser inte rollen, och alltså inte hennes språk eller stånd');
reset role;

select * from finish();
rollback;
