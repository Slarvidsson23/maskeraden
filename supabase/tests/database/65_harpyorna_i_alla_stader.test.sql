-- Harpyorna i städer som fanns före 12 december: en äldre stad får samma fyra, med egna id:n, och en andra körning
-- lägger inte till fler.
begin;
select plan(5);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c1', 'test65', 'Äldre stad');
select ok(public.backfill_harpies() >= 4, 'den äldre staden får harpyor');
select is((select count(*)::int from public.office o join public.mandate m on m.office_id = o.id and m.revoked_at is null
            where o.chronicle_id = '00000000-0000-7000-8000-0000000000c1' and o.kind = 'harpy'), 4, 'fyra harpyor med mandat');
select is((select c.true_clan from public.npc n join public.persona p on p.id = n.persona_id
             join public.character c on c.id = p.character_id
            where n.chronicle_id = '00000000-0000-7000-8000-0000000000c1' and n.slug = 'margit-sjoo'), 'malkavian',
          'Margit är Malkavian');
select is((select p.claimed_clan from public.npc n join public.persona p on p.id = n.persona_id
            where n.chronicle_id = '00000000-0000-7000-8000-0000000000c1' and n.slug = 'margit-sjoo'), 'toreador',
          'och säger sig vara Toreador');
select public.backfill_harpies();
select is((select count(*)::int from public.npc where chronicle_id = '00000000-0000-7000-8000-0000000000c1'
             and slug in ('henrietta-lowe', 'felix-ahlgren', 'oscar-rehn', 'margit-sjoo')), 4, 'en andra körning lägger inte till fler');

select * from finish();
rollback;
