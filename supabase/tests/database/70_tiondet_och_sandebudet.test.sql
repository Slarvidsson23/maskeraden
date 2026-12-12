-- Säsong II, akt 2 och säsong III: tiondet startar när budgivningen är avgjord, i samma säsong, och en ny säsong
-- startar bara sina första akter. Klienten kan inte starta en akt själv.
begin;
select plan(7);

select is((select status from public.scenario where slug = 'tiondet'
             and chronicle_id = '01938000-0000-7000-8000-000000000001'), 'planned', 'tiondet väntar');
select is((select follows from public.scenario where slug = 'tiondet'
             and chronicle_id = '01938000-0000-7000-8000-000000000001'), 'budgivningen', 'efter budgivningen');
select is((select count(*)::int from public.scenario_outcome o join public.scenario s on s.id = o.scenario_id
            where s.slug = 'sandebudet' and s.chronicle_id = '01938000-0000-7000-8000-000000000001'), 3,
          'sändebudet har tre utfall');

update public.chronicle set mode = 'solo' where id = '01938000-0000-7000-8000-000000000001';
update public.season set status = 'closed' where id = '01938000-0000-7000-8000-000000000801';
update public.season set status = 'active' where id = '01938000-0000-7000-8000-000000000802';
update public.scenario set status = 'active', end_proposal = 'outcome:player'
 where id = '01938000-0000-7000-8000-000000000741';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000070aa', 'a70@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a070', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000070aa',
        'vampire', 'active', 'ventrue', 13, 'guest', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a070');

select public.solo_resolve_scenarios('00000000-0000-7000-8000-00000000a070');
select is((select status from public.scenario where id = '01938000-0000-7000-8000-000000000742'), 'active',
          'tiondet startar när budgivningen är avgjord');
select is((select count(*)::int from public.scenario_hook where scenario_id = '01938000-0000-7000-8000-000000000742'
             and sent_at is not null), 3, 'med sina krokar');

-- Säsong III öppnas och startar sändebudet (ingen föregångare).
update public.scenario set status = 'epilogue' where id = '01938000-0000-7000-8000-000000000742';
select public.close_season('01938000-0000-7000-8000-000000000001', 'Arrendet är sålt och tiondet upptaget.');
select is((select status from public.scenario where id = '01938000-0000-7000-8000-000000000743'), 'active',
          'sändebudet startar med säsong III');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000070aa';
select throws_ok($$select public.scenario_follow_on('01938000-0000-7000-8000-000000000001')$$, '42501', null,
                 'klienten startar ingen akt');

select * from finish();
rollback;
