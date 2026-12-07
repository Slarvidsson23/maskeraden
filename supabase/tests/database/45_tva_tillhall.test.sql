-- Två tillhåll: det officiella står i protokollet, den som hämnas letar där, och lögnen kan upptäckas.
begin;
select plan(6);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000045aa', 'a45@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a045', id, '00000000-0000-0000-0000-0000000045aa', 'vampire', 'active', 'gangrel', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a045', 'Ines', 'en kvinna i läder', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a045', 8, 5, 5);
insert into public.purse (character_id, capital) values ('00000000-0000-7000-8000-00000000a045', 500)
on conflict (character_id) do update set capital = 500;
select public.touch_night('00000000-0000-7000-8000-00000000a045');

select throws_ok($$ select public.haven_official('00000000-0000-7000-8000-00000000a045', null, null) $$,
  'P0001', 'NO_HAVEN', 'inget tillhåll att ljuga om');
select public.create_haven('00000000-0000-7000-8000-00000000a045',
  (select a.id from public.area a join public.district d on d.id = a.district_id
    where d.chronicle_id = (select id from w) and a.slug = 'kajerna'), 'Containern');
select lives_ok($$ select public.haven_official('00000000-0000-7000-8000-00000000a045',
  (select a.id from public.area a join public.district d on d.id = a.district_id
    where d.chronicle_id = (select id from w) and a.slug = 'soderport'), 'Lägenheten på Södra torget') $$,
  'Ines uppger ett annat tillhåll för hovet');

-- Bo Vik hämnas, men letar på fel ställe.
select public.relate('00000000-0000-7000-8000-00000000a045', 'bo-vik', 0, null, 'Pressad.');
update public.npc_memory set marks = marks || 'hämnas'::text
 where character_id = '00000000-0000-7000-8000-00000000a045'
   and npc_id = (select id from public.npc where slug = 'bo-vik' and chronicle_id = (select id from w));
select public.rest('00000000-0000-7000-8000-00000000a045');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a045'), 500,
          'han letade vid lägenheten, och tog ingenting');

select public.haven_lie_found('00000000-0000-7000-8000-00000000a045');
select ok((select official_area_id is null and lie_found_at is not null from public.haven
            where character_id = '00000000-0000-7000-8000-00000000a045'), 'lögnen upptäcks och stryks');
select ok((select 'ljuger om sitt tillhåll' = any (beliefs) from public.npc_memory m join public.npc n on n.id = m.npc_id
            where n.slug = 'ruth' and m.character_id = '00000000-0000-7000-8000-00000000a045'), 'och sheriffen minns det');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000045aa';
select throws_ok($$ select public.haven_official('00000000-0000-7000-8000-00000000a045', null, null) $$, '42501', null,
                 'bara spelservern skriver i protokollet');
reset role;

select * from finish();
rollback;
