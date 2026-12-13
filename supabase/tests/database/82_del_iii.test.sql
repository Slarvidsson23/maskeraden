-- Del III (G10). Epoken 1848 finns, och mallen viktoriansk-1848 bygger en egen krönika med Paris, London och
-- Egypten. Bara Justitiariens Elysium syns från början; resten är dolt tills berättelsen för rollen dit. En roll som
-- spelat del II till slut har my_part_done 2.
begin;
select plan(7);

create temp table v on commit drop as select public.build_world('viktoriansk-1848') as id;

select is((select era from public.chronicle where id = (select id from v)), '1848', 'krönikan är i epoken 1848');
select is((select default_modules ->> 'hunting' from public.era where slug = '1848'), 'false',
  'epoken har ingen jakt');
select is((select count(*)::int from public.region where chronicle_id = (select id from v)), 3,
  'tre landskap: Paris, London och Egypten');
select is((select count(*)::int from public.place where chronicle_id = (select id from v)), 14, 'fjorton platser');
select is(
  (select array_agg(slug order by slug) from public.place
    where chronicle_id = (select id from v) and visibility = 'public'),
  array['elysiet-vid-seine'],
  'bara Justitiariens Elysium syns från början');
select ok(
  (select bool_and(r.chronicle_id = p.chronicle_id) from public.place p join public.region r on r.id = p.region_id
    where p.chronicle_id = (select id from v)),
  'varje plats hör till ett landskap i samma krönika');
select isnt((select id from v), (select public.build_world('viktoriansk-1848')),
  'varje spelare får en egen krönika');

select * from finish();
rollback;
