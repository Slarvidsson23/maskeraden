-- Natten som ork, kapitel som följer berättelsen, och brev som besvaras nästa natt.
begin;
select plan(8);

select is(public.night_budget(5, 10, 3, 5)::int, 6, 'sex timmar en vanlig natt');
select is(public.night_budget(2, 10, 3, 5)::int, 5, 'en mindre för den hungriga');
select is(public.night_budget(1, 10, 0, 5)::int, 4, 'två mindre utan Vilja');
select is(public.night_budget(9, 10, 5, 5)::int, 7, 'en till för den som är mätt och hel');

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000041aa', 'a41@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a041', id, '00000000-0000-0000-0000-0000000041aa', 'vampire', 'active', 'ventrue', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a041', 'Vera', 'en kvinna i grått', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a041', public.blood_pool_max('00000000-0000-7000-8000-00000000a041'), 5, 5);
select is((public.touch_night('00000000-0000-7000-8000-00000000a041') ->> 'hours_left')::int, 7,
          'Vera vaknar mätt och orkar sju timmar');

-- Huvudplottens fråga avgörs: kapitlet tar slut vid nästa vila.
update public.scenario set ended_at = now() where chronicle_id = (select id from w) and kind = 'main'
   and id = (select id from public.scenario where chronicle_id = (select id from w) and kind = 'main' limit 1);
update public.chapter set starts_at = now() - interval '1 hour' where chronicle_id = (select id from w);
select is((public.rest('00000000-0000-7000-8000-00000000a041') ->> 'chapter_done')::boolean, true,
          'när frågan är avgjord tar kapitlet slut');

-- Ett brev till fursten besvaras nästa natt.
select public.phone_exchange('00000000-0000-7000-8000-00000000a041', 'agnes-wrede', 'Ers nåd, jag ber om audiens.',
                             'Vi får se.', 'letter');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000041aa';
select is(jsonb_array_length(public.phone_thread('00000000-0000-7000-8000-00000000a041', 'agnes-wrede')), 1,
          'svaret har inte kommit än');
reset role;
select public.rest('00000000-0000-7000-8000-00000000a041');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000041aa';
select is(jsonb_array_length(public.phone_thread('00000000-0000-7000-8000-00000000a041', 'agnes-wrede')), 2,
          'nästa natt har det kommit');
reset role;

select * from finish();
rollback;
