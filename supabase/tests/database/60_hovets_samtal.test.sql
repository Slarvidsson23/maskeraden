-- Hovets samtal (genomspelningarna 12 dec): det rollen gör inför hovet ger en statusmarkör även när Harpyans plats
-- är tom, högst en per händelse.
begin;
select plan(4);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c6', 'test60', 'Test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a6', 'a60@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a060', '00000000-0000-7000-8000-0000000000c6', '00000000-0000-0000-0000-0000000000a6',
        'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a060');
insert into public.persona (id, character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-0000000a0060', '00000000-0000-7000-8000-00000000a060', 'Mira', 'en kvinna', true);

create function pg_temp.fx() returns jsonb language sql as $$
  select public.apply_story_effects('00000000-0000-7000-8000-00000000a060'::uuid,
    '[{"type":"standing","positive":true,"label":"Ärlig inför hovet","event":"Svarade sant inför Elysium."}]',
    null, 12, 'Kapitlet', 'kap-ordet');
$$;

select is(pg_temp.fx() -> 0 ->> 'result', 'new', 'en markör från samtalen i Elysium');
select is((select issuer_label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a060'),
          'Samtalen i Elysium', 'utan en Harpya som utgivare');
select is(pg_temp.fx() -> 0 ->> 'result', 'known', 'samma händelse ger ingen andra markör');
select is((select count(*)::int from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a060'),
          1, 'en markör');

select * from finish();
rollback;
