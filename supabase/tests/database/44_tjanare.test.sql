-- Tjänare och ghouls: bara rollens egna syns, bara spelservern skriver, och en vakt håller undan den som hämnas.
begin;
select plan(10);

create temp table w on commit drop as select public.build_world() as id;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000044aa', 'a44@example.com'),
  ('00000000-0000-0000-0000-0000000044bb', 'b44@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
select '00000000-0000-7000-8000-00000000a044', id, '00000000-0000-0000-0000-0000000044aa', 'vampire', 'active', 'ventrue', 12,
       'recognized', false, 'fledgling' from w;
insert into public.persona (character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-00000000a044', 'Vera', 'en kvinna i grått', true);
insert into public.character_sheet (character_id, blood_cur, willpower_cur, willpower_perm)
values ('00000000-0000-7000-8000-00000000a044', 8, 5, 5);
insert into public.purse (character_id, capital) values ('00000000-0000-7000-8000-00000000a044', 500)
on conflict (character_id) do update set capital = 500;
select public.touch_night('00000000-0000-7000-8000-00000000a044');

select ok(public.retainer_recruit('00000000-0000-7000-8000-00000000a044', 'dan', 'Dan Ek', 'boxare', 'servant', false,
                                  '{"vakta": 4}', 2) is not null, 'Vera anställer Dan');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a044'), 300,
          'det kostar två K');
select ok(public.retainer_recruit('00000000-0000-7000-8000-00000000a044', 'sara', 'Sara Holt', 'sjuksköterska', 'ghoul', true,
                                  '{"blod": 4}', 2) is not null, 'och gör Sara till ghoul med hovets godkännande');
-- Åtta blod, ett gick åt när hon vaknade och ett till Sara.
select is((select blood_cur::int from public.character_sheet where character_id = '00000000-0000-7000-8000-00000000a044'), 6,
          'för en blodpoäng');
select is((select count(*)::int from public.boon b join public.npc n on n.slug = 'carl-holm'
            join public.persona pe on pe.id = n.persona_id
            where b.debtor_character_id = '00000000-0000-7000-8000-00000000a044' and b.creditor_character_id = pe.character_id
              and n.chronicle_id = (select id from w)), 1,
          'och en tjänst hos seneschalen');

-- Dan vaktar. Bo Vik vill hämnas, men får inte ta något.
select public.retainer_assign('00000000-0000-7000-8000-00000000a044',
                              (select id from public.retainer where key = 'dan' and character_id = '00000000-0000-7000-8000-00000000a044'),
                              'vakta', null);
select public.relate('00000000-0000-7000-8000-00000000a044', 'bo-vik', 0, null, 'Pressad.');
update public.npc_memory set marks = marks || 'hämnas'::text
 where character_id = '00000000-0000-7000-8000-00000000a044'
   and npc_id = (select id from public.npc where slug = 'bo-vik' and chronicle_id = (select id from w));
select public.rest('00000000-0000-7000-8000-00000000a044');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a044'), 300,
          'vakten höll Bo borta');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000044aa';
select is(jsonb_array_length(public.my_retainers('00000000-0000-7000-8000-00000000a044')), 2, 'Vera ser sina två');
select throws_ok($$ select * from public.retainer $$, '42501', null, 'men inte tabellen direkt');
select throws_ok($$ select public.retainer_feed('00000000-0000-7000-8000-00000000a044',
                    (select id from public.retainer limit 1)) $$, '42501', null, 'och skriver bara genom spelservern');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000044bb';
select is(public.my_retainers('00000000-0000-7000-8000-00000000a044'), '[]'::jsonb, 'en annan spelare ser ingen');
reset role;

select * from finish();
rollback;
