-- Platser som lever: nya platser i varje stad, en händelse i taget, aldrig samma två gånger, och listan över det
-- rollen har sett läses bara av spelservern.
begin;
select plan(8);

create temp table w on commit drop as select public.build_world() as id;
select is((select count(*)::int from public.place where chronicle_id = (select id from w)), 9,
          'en ny stad har nio platser');
select ok((select bool_and(description <> '') from public.place where chronicle_id = (select id from w)),
          'och varje plats har en beskrivning');
select ok((select area_id is not null from public.place where chronicle_id = (select id from w) and slug = 'varvet'),
          'varvet ligger på Kajerna');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000043aa', 'a43@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a043', id, '00000000-0000-0000-0000-0000000043aa', 'vampire', 'active', 'toreador', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a043', 'Mira', 'en kvinna i rött', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a043', 8, 5, 5);
select public.touch_night('00000000-0000-7000-8000-00000000a043');

select lives_ok($$ select public.place_wait('00000000-0000-7000-8000-00000000a043', 'varvet.kranen', '[]', 'kajerna', 12, 'Varvet') $$,
                'Mira väntar på varvet');
select throws_ok($$ select public.place_wait('00000000-0000-7000-8000-00000000a043', 'varvet.kranen', '[]', 'kajerna', 12, 'Varvet') $$,
                 'P0001', 'ALREADY_SEEN', 'samma händelse kommer inte tillbaka');
select is(public.place_events_seen('00000000-0000-7000-8000-00000000a043'), array['varvet.kranen'],
          'spelservern ser vad hon har sett');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000043aa';
select throws_ok($$ select * from public.place_event_seen $$, '42501', null, 'tabellen läses inte direkt');
select throws_ok($$ select public.place_wait('00000000-0000-7000-8000-00000000a043', 'varvet.ruth', '[]', 'kajerna', 12, 'Varvet') $$,
                 '42501', null, 'och bara spelservern låter tiden gå');
reset role;

select * from finish();
rollback;
