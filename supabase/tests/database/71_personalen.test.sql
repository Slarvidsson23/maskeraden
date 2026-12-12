-- Personalen under föreståndaren: bara ägaren ser hur många som har slutat, personalen reagerar en gång per kapitel
-- och klienten kan inte få någon att sluta.
begin;
select plan(5);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000071aa', 'a71@example.com'),
  ('00000000-0000-0000-0000-0000000071bb', 'b71@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a071', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000071aa',
        'vampire', 'active', 'brujah', 13, 'guest', false, 'fledgling'),
       ('00000000-0000-7000-8000-00000000b071', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000071bb',
        'vampire', 'active', 'ventrue', 13, 'guest', false, 'fledgling');
insert into public.persona (id, character_id, display_name, short_desc, is_primary) values
  ('00000000-0000-7000-8000-0000000a0071', '00000000-0000-7000-8000-00000000a071', 'Ada', 'en kvinna', true);
update public.business set owner_character_id = '00000000-0000-7000-8000-00000000a071',
       owner_persona_id = '00000000-0000-7000-8000-0000000a0071'
 where slug = 'kafe-sundet' and chronicle_id = '01938000-0000-7000-8000-000000000001';
insert into public.business_knowledge (business_id, character_id, level, source)
select id, '00000000-0000-7000-8000-00000000b071', 3, 'test' from public.business
 where slug = 'kafe-sundet' and chronicle_id = '01938000-0000-7000-8000-000000000001';

select public.business_staff_react('00000000-0000-7000-8000-00000000a071', 'kafe-sundet', true, 'Jonne har slutat.');
select public.business_staff_react('00000000-0000-7000-8000-00000000a071', 'kafe-sundet', true, 'Igen.');
select is((select staff_turnover::int from public.business where slug = 'kafe-sundet'
             and chronicle_id = '01938000-0000-7000-8000-000000000001'), 1, 'en gång per kapitel');
select public.business_staff_react('00000000-0000-7000-8000-00000000b071', 'kafe-sundet', true, 'x');
select is((select staff_turnover::int from public.business where slug = 'kafe-sundet'
             and chronicle_id = '01938000-0000-7000-8000-000000000001'), 1, 'bara ägarens personal');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000071aa';
select is((select (x ->> 'staff_turnover')::int from jsonb_array_elements(
             public.business_list('00000000-0000-7000-8000-00000000a071')) x where x ->> 'slug' = 'kafe-sundet'), 1,
          'ägaren ser personalens läge');
select throws_ok($$select public.business_staff_react('00000000-0000-7000-8000-00000000a071', 'kafe-sundet', true, 'x')$$,
                 '42501', null, 'klienten får ingen att sluta');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000071bb';
select ok(not exists (select 1 from jsonb_array_elements(public.business_list('00000000-0000-7000-8000-00000000b071')) x
                       where x ->> 'slug' = 'kafe-sundet' and x ? 'staff_turnover'),
          'den som bara vet om rörelsen ser inte personalen');

select * from finish();
rollback;
