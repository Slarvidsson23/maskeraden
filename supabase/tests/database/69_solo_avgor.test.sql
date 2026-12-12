-- Säsongerna går att spela till slut utan spelledare (Björn, 12 december): det rollen sa vid förhandlingen blir ett
-- förslag, och fursten avgör huvudfrågan när kapitlet tar slut. Klienten kan inte avgöra något själv.
begin;
select plan(5);

update public.chronicle set mode = 'solo' where id = '01938000-0000-7000-8000-000000000001';
update public.scenario set status = 'active' where id = '01938000-0000-7000-8000-000000000701';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000069aa', 'a69@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a069', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000069aa',
        'vampire', 'active', 'brujah', 13, 'guest', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a069');

select public.apply_story_effects('00000000-0000-7000-8000-00000000a069'::uuid,
  '[{"type":"propose","scenario":"vittnet-fran-kaj-4","outcome":"keep"}]', null, 10, 'Förhandlingen', 'kap-forhandlingen');
select is((select end_proposal from public.scenario where id = '01938000-0000-7000-8000-000000000701'), 'outcome:keep',
          'det rollen sa blir ett förslag');
select public.apply_story_effects('00000000-0000-7000-8000-00000000a069'::uuid,
  '[{"type":"propose","scenario":"vittnet-fran-kaj-4","outcome":"finns-inte"}]', null, 10, 'Förhandlingen', 'x');
select is((select end_proposal from public.scenario where id = '01938000-0000-7000-8000-000000000701'), 'outcome:keep',
          'ett utfall som inte finns ändrar inget');

select is(public.solo_resolve_scenarios('00000000-0000-7000-8000-00000000a069'), 1, 'fursten avgör när kapitlet tar slut');
select is((select o.key from public.scenario s join public.scenario_outcome o on o.id = s.outcome_id
            where s.id = '01938000-0000-7000-8000-000000000701'), 'keep', 'med förslaget');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000069aa';
select throws_ok($$select public.solo_resolve_scenarios('00000000-0000-7000-8000-00000000a069')$$, '42501', null,
                 'klienten avgör inget själv');

select * from finish();
rollback;
