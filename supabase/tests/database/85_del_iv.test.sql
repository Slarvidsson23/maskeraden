-- Del IV. Epoken 1929 finns, och mallen boston-1929 bygger en egen krönika med Boston och landet runt den. Bara
-- sjukhuset syns från början; resten är dolt tills berättelsen för rollen dit.
begin;
select plan(7);

create temp table b on commit drop as select public.build_world('boston-1929') as id;

select is((select era from public.chronicle where id = (select id from b)), '1929', 'krönikan är i epoken 1929');
select is((select default_modules ->> 'currency' from public.era where slug = '1929'), 'dollar',
  'epoken räknar i dollar');
select is((select count(*)::int from public.region where chronicle_id = (select id from b)), 2,
  'två landskap: Boston och landet');
select is((select count(*)::int from public.place where chronicle_id = (select id from b)), 12, 'tolv platser');
select is(
  (select array_agg(slug order by slug) from public.place
    where chronicle_id = (select id from b) and visibility = 'public'),
  array['sjukhuset'],
  'bara sjukhuset syns från början');
select ok(
  (select bool_and(r.chronicle_id = p.chronicle_id) from public.place p join public.region r on r.id = p.region_id
    where p.chronicle_id = (select id from b)),
  'varje plats hör till ett landskap i samma krönika');
select isnt((select id from b), (select public.build_world('boston-1929')),
  'varje spelare får en egen krönika');

select * from finish();
rollback;
