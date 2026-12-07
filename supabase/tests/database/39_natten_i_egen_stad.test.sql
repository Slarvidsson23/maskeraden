-- Natten i en egen stad: spelaren går till vila, staden räknar, och kapitlet tar slut efter sju nätter.
begin;
select plan(10);

create temp table w on commit drop as select public.build_world() as id;
select is((select solo_date from public.chronicle where id = (select id from w)), public.game_date(), 'staden har ett eget datum');
select is((select ends_at from public.chapter where chronicle_id = (select id from w) and number = 1), 'infinity'::timestamptz,
          'och ett kapitel utan slutdatum');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000039aa', 'a39@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a039', id, '00000000-0000-0000-0000-0000000039aa', 'vampire', 'active', 'brujah', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a039', 'Vera', 'en kvinna i grått', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a039', 8, 2, 5);
select public.touch_night('00000000-0000-7000-8000-00000000a039');
select public.spend_hours('00000000-0000-7000-8000-00000000a039', 5);
insert into public.delayed_consequence (character_id, run_at, effects, note)
values ('00000000-0000-7000-8000-00000000a039', now() + interval '20 hours', '[]', 'I morgon');

select is((public.rest('00000000-0000-7000-8000-00000000a039') ->> 'chapter_done')::boolean, false, 'Vera går till vila');
select is((select solo_date from public.chronicle where id = (select id from w)), public.game_date() + 1, 'en natt har gått');
select ok((select closed_at is not null from public.night where chronicle_id = (select id from w) and date = public.game_date()),
          'den gamla natten är stängd');
select is((select willpower_cur::int from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a039'), 3,
          'och Vera fick tillbaka Vilja');
select ok((select done_at is not null from public.delayed_consequence where character_id = '00000000-0000-7000-8000-00000000a039'),
          'det som skulle hända i morgon har hänt');
select is((public.touch_night('00000000-0000-7000-8000-00000000a039') ->> 'hours_left')::int, 6, 'den nya natten har sex timmar');

-- Sju nätter är ett kapitel.
select public.rest('00000000-0000-7000-8000-00000000a039') from generate_series(1, 5);
select is((public.rest('00000000-0000-7000-8000-00000000a039') ->> 'chapter_done')::boolean, true, 'efter sju nätter tar kapitlet slut');

insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000b039', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000039aa',
        'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
select throws_ok($$ select public.rest('00000000-0000-7000-8000-00000000b039') $$,
  'P0001', 'SOLO', 'i den delade staden går nätterna som förut');

select * from finish();
rollback;
