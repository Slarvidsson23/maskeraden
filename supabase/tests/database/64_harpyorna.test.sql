-- Harpyorna (Björn, 12 december): fyra harpyor i startstaden, Margit säger sig vara Toreador, och det rollen gör
-- inför hovet förs vidare av en av dem, med namn.
begin;
select plan(6);

select is((select count(*)::int from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'harpy'), 4, 'fyra harpyor');
select is((select string_agg(c.true_clan, ',' order by o.sort) from public.office o
             join public.mandate m on m.office_id = o.id and m.revoked_at is null
             join public.character c on c.id = m.holder_character_id
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'harpy'),
          'toreador,toreador,ventrue,malkavian', 'två Toreador, en Ventrue och en Malkavian');
select is((select claimed_clan from public.persona where display_name = 'Margit Sjöö'), 'toreador',
          'Margit säger sig vara Toreador');
select is((select age_tier from public.character c join public.persona p on p.character_id = c.id
            where p.display_name = 'Oscar Rehn'), 'neonate', 'Oscar är ung');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a2', 'a64@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a064', '01938000-0000-7000-8000-000000000001', '00000000-0000-0000-0000-0000000000a2',
        'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a064');
insert into public.persona (id, character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-0000000a0064', '00000000-0000-7000-8000-00000000a064', 'Mira', 'en kvinna', true);
select public.apply_story_effects('00000000-0000-7000-8000-00000000a064'::uuid,
  '[{"type":"standing","positive":true,"label":"Ärlig inför hovet","event":"Svarade sant inför Elysium."}]',
  null, 12, 'Kapitlet', 'kap-ordet');
select ok((select issuer_label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a064')
          like '%, Harpya', 'markören kommer från en harpya, med namn');
select isnt((select issuer_character_id from public.status_marker
              where subject_character_id = '00000000-0000-7000-8000-00000000a064'), null, 'och hon står som utgivare');

select * from finish();
rollback;
