-- Säsong II: klanerna öppnas en per kapitelskifte när säsong 2 pågår, och tidningen skriver om det.
begin;
select plan(6);

select is(public.open_clans(), '{brujah,nosferatu,toreador,ventrue}'::text[], 'piloten: fyra klaner');

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000ee', 'test34', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at) values
  ('00000000-0000-7000-8000-000000000ec1', '00000000-0000-7000-8000-0000000000ee', 1, now() - interval '8 days', now() - interval '1 day'),
  ('00000000-0000-7000-8000-000000000ec2', '00000000-0000-7000-8000-0000000000ee', 2, now() - interval '1 day', now() + interval '6 days');

-- Utan säsong II händer ingenting.
insert into public.economy_settlement (chapter_id) values ('00000000-0000-7000-8000-000000000ec1');
select is((select open_clans from public.chronicle where id = '00000000-0000-7000-8000-0000000000ee'),
  '{brujah,nosferatu,toreador,ventrue}'::text[], 'säsong I: inga nya klaner');

insert into public.season (chronicle_id, number, title, status, started_at)
values ('00000000-0000-7000-8000-0000000000ee', 2, 'Säsong II', 'active', now());
insert into public.economy_settlement (chapter_id) values ('00000000-0000-7000-8000-000000000ec2');
select is((select open_clans from public.chronicle where id = '00000000-0000-7000-8000-0000000000ee'),
  '{brujah,nosferatu,toreador,ventrue,gangrel}'::text[], 'säsong II: Gangrel först');
select is((select headline from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000ee'),
  'Vargar sedda vid Färjeläget', 'och tidningen skriver om vargarna');
select is(public.open_next_clan('00000000-0000-7000-8000-0000000000ee'), 'malkavian', 'sedan Malkavian');
select is((select count(*)::int from public.news_item where chronicle_id = '00000000-0000-7000-8000-0000000000ee'
            and truth ? 'clan_opened'), 2, 'sanningen bakom nyheten stannar i källdatan');

select * from finish();
rollback;
