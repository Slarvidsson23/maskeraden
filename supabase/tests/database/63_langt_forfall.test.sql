-- Långt förfall (korrigeringsplanen 12 dec, P2): efter tre skador glider rollen, efter sex är hon kall.
begin;
select plan(3);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c3', 'test63', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a3', 'a63@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a063', '00000000-0000-7000-8000-0000000000c3', '00000000-0000-0000-0000-0000000000a3',
        'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a063');

create function pg_temp.skada(n int) returns void language sql as $$
  select public.apply_story_effects('00000000-0000-7000-8000-00000000a063'::uuid, jsonb_build_array(jsonb_build_object(
    'type', 'affected', 'person', 'Någon ' || n, 'key', 'test.skada-' || n, 'kind', 'skada', 'place', 'kaj-4',
    'note', 'Det gjorde ont.')), null, 12, 'Prov', 'prov-' || n)::text::void;
$$;

select pg_temp.skada(1); select pg_temp.skada(2);
select ok(not exists (select 1 from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a063'
                        and key = 'forfall.glider'), 'två skador: inget förfall än');
select pg_temp.skada(3);
select ok((select value from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a063'
             and key = 'forfall.glider'), 'tre skador: rollen glider');
select pg_temp.skada(4); select pg_temp.skada(5); select pg_temp.skada(6);
select ok((select value from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a063'
             and key = 'forfall.kall'), 'sex skador: rollen är kall');

select * from finish();
rollback;
