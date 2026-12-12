-- Startresurser (genomspelningarna 12 dec): en färdig rollperson börjar med en människa som redan arbetar för henne,
-- utan lön och timmar, och bara en gång.
begin;
select plan(4);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c5', 'test61', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a5', 'a61@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a061', '00000000-0000-7000-8000-0000000000c5', '00000000-0000-0000-0000-0000000000a5',
        'vampire', 'active', 'toreador', 12, 'newcomer', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a061');

select isnt(public.retainer_start('00000000-0000-7000-8000-00000000a061', 'mona', 'Mona Lind', 'Städerskan', '{"spana":4}'),
            null, 'Mona börjar arbeta för rollen');
select is(public.retainer_start('00000000-0000-7000-8000-00000000a061', 'mona', 'Mona Lind', 'Städerskan', '{"spana":4}'),
          null, 'men bara en gång');
select is((select count(*)::int from public.economy_ledger where character_id = '00000000-0000-7000-8000-00000000a061'
             and kind = 'retainer'), 0, 'utan lön');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a5';
select throws_ok($$select public.retainer_start('00000000-0000-7000-8000-00000000a061', 'dan', 'Dan', 'x', '{}')$$,
                 '42501', null, 'klienten anställer inte själv');

select * from finish();
rollback;
