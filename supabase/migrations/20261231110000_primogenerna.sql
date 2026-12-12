-- Primogenerna i alla städer, också de som byggdes före 12 december (Björn: de äldsta, med lägst generation).
-- Brujah: Ruth. Toreador: Henrietta Löwe. Ventrue: Tove Svarte. Nosferatu står tom. Startdatan gör samma sak för mallen.
insert into public.mandate (office_id, holder_character_id, holder_persona_id)
select o.id, pe.character_id, pe.id
  from public.office o
  join (values ('brujah', 'ruth'), ('toreador', 'henrietta-lowe'), ('ventrue', 'tove-svarte')) v (clan, slug)
    on v.clan = o.scope_clan
  join public.npc n on n.chronicle_id = o.chronicle_id and n.slug = v.slug
  join public.persona pe on pe.id = n.persona_id
 where o.kind = 'primogen'
   and not exists (select 1 from public.mandate m where m.office_id = o.id and m.revoked_at is null);
