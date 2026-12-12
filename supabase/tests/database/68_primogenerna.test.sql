-- Primogenerna (Björn, 12 december): de äldsta i varje klan, och Nosferatus plats står tom.
begin;
select plan(4);
select is((select pe.display_name from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
             join public.persona pe on pe.id = m.holder_persona_id
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'primogen' and o.scope_clan = 'brujah'),
          'Ruth', 'Ruth för Brujah');
select is((select pe.display_name from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
             join public.persona pe on pe.id = m.holder_persona_id
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'primogen' and o.scope_clan = 'toreador'),
          'Henrietta Löwe', 'Henrietta Löwe för Toreador');
select is((select pe.display_name from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
             join public.persona pe on pe.id = m.holder_persona_id
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'primogen' and o.scope_clan = 'ventrue'),
          'Tove Svarte', 'Tove Svarte för Ventrue');
select is((select count(*)::int from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
            where o.chronicle_id = '01938000-0000-7000-8000-000000000001' and o.kind = 'primogen' and o.scope_clan = 'nosferatu'),
          0, 'Nosferatus plats står tom');
select * from finish();
rollback;
