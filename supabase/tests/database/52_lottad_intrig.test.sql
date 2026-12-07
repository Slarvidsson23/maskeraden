-- Den lottade intrigen: en lott per stad, den första gäller, och ingen spelare når den.
begin;
select plan(4);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000052aa', 'a52@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a052', id, '00000000-0000-0000-0000-0000000052aa', 'vampire', 'active', 'ventrue', 13,
       'recognized', false, 'fledgling' from w;

select is(public.intrigue_draw('00000000-0000-7000-8000-00000000a052', '{"seller": {"culprit": "bo-vik"}}') #>> '{seller,culprit}',
          'bo-vik', 'staden får en lott');
select is(public.intrigue_draw('00000000-0000-7000-8000-00000000a052', '{"seller": {"culprit": "inez-sand"}}') #>> '{seller,culprit}',
          'bo-vik', 'den första lotten gäller');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000052aa';
select throws_ok($$ select public.intrigue_draw('00000000-0000-7000-8000-00000000a052', '{}') $$, '42501', null,
                 'spelaren kan inte läsa lotten genom spelserverns väg');
select throws_ok($$ select * from game_private.intrigue $$, '42501', null, 'och inte direkt');
reset role;

select * from finish();
rollback;
