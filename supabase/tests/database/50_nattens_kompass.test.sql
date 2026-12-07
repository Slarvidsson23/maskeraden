-- Överst i I natt: kapitlets fråga, nästa avgörande och kurvorna. Rollen ser sitt eget läge, ingen annan gör det.
begin;
select plan(7);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000050aa', 'a50@example.com'),
  ('00000000-0000-0000-0000-0000000050bb', 'b50@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a050', id, '00000000-0000-0000-0000-0000000050aa', 'vampire', 'active', 'nosferatu', 13,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary, claimed_clan)
values ('00000000-0000-7000-8000-00000000a050', 'Ingrid Saar', 'en kvinna med huvan uppe', true, 'nosferatu');
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm, humanity)
values ('00000000-0000-7000-8000-00000000a050', 8, 2, 5, 7);
select public.touch_night('00000000-0000-7000-8000-00000000a050');
insert into public.delayed_consequence (character_id, run_at, effects, note)
values ('00000000-0000-7000-8000-00000000a050', now() + interval '3 days',
        '[{"type": "unless", "flag": "x", "promise": "Du lovade Nadja att komma tillbaka."}]', ''),
       ('00000000-0000-7000-8000-00000000a050', now() + interval '2 days', '[{"type": "blood", "amount": 1}]', 'hemligt');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000050aa';
select is((public.night_compass('00000000-0000-7000-8000-00000000a050') -> 'next' -> 0 ->> 'nights')::int, 6,
          'hovet sammanträder om sex nätter');
select is(public.night_compass('00000000-0000-7000-8000-00000000a050') -> 'next' -> 1 ->> 'text',
          'Du lovade Nadja att komma tillbaka.', 'rollens löfte står bland det som ska avgöras');
select is((public.night_compass('00000000-0000-7000-8000-00000000a050') ->> 'pending')::int, 1,
          'andra följder räknas');
select ok(public.night_compass('00000000-0000-7000-8000-00000000a050')::text not like '%hemligt%',
          'men vad de är står inte där');
reset role;

select public.rest('00000000-0000-7000-8000-00000000a050');
select is((select count(*)::int from public.character_night where character_id = '00000000-0000-7000-8000-00000000a050'
             and humanity = 7), 1, 'natten minns människligheten när den tar slut');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000050aa';
select is(jsonb_array_length(public.night_compass('00000000-0000-7000-8000-00000000a050') -> 'curve'), 1,
          'och kurvan har en punkt');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000050bb';
select throws_ok($$ select public.night_compass('00000000-0000-7000-8000-00000000a050') $$, '42501', null,
                 'en annan spelare ser inte rollens läge');
reset role;

select * from finish();
rollback;
