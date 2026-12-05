-- Invarianter i schemat: UUIDv7, händelseloggen är bara tillägg, rollbladets gränser.
begin;
select plan(8);

select is(substr(public.uuid_v7()::text, 15, 1), '7', 'uuid_v7 har version 7');
create temp table ids (n int, id uuid);
insert into ids values (1, public.uuid_v7());
select pg_sleep(0.005);
insert into ids values (2, public.uuid_v7());
select ok((select id from ids where n = 1) < (select id from ids where n = 2), 'uuid_v7 sorteras i tid');

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c2', 'test2', 'Test');
insert into public.domain_event (chronicle_id, type, aggregate_type, aggregate_id)
  values ('00000000-0000-7000-8000-0000000000c2', 'test.happened', 'test', public.uuid_v7());

select throws_ok(
  $$update public.domain_event set type = 'ändrad'$$,
  'P0001', null, 'händelseloggen kan inte ändras'
);
select throws_ok(
  $$delete from public.domain_event$$,
  'P0001', null, 'händelseloggen kan inte raderas'
);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000c', 'c@example.com');

select throws_ok(
  $$insert into public.character (chronicle_id, account_id, kind, status, true_generation)
    values ('00000000-0000-7000-8000-0000000000c2', '00000000-0000-0000-0000-00000000000c', 'vampire', 'active', 14)$$,
  '23514', null, 'generation 14 är inte spelbar'
);

insert into public.character (id, chronicle_id, account_id, kind, status, true_generation)
  values ('00000000-0000-7000-8000-0000000000c3', '00000000-0000-7000-8000-0000000000c2',
          '00000000-0000-0000-0000-00000000000c', 'vampire', 'active', 12);

select throws_ok(
  $$insert into public.character_sheet (character_id, willpower_perm, willpower_cur)
    values ('00000000-0000-7000-8000-0000000000c3', 3, 5)$$,
  '23514', null, 'aktuell Vilja kan inte överstiga den permanenta'
);

select throws_ok(
  $$insert into public.account (id, signum) values ('00000000-0000-0000-0000-00000000000c', 'a b')
    on conflict (id) do update set signum = excluded.signum$$,
  '23514', null, 'signum får inte innehålla mellanslag'
);

select throws_ok(
  $$insert into public.persona (character_id, display_name, is_primary) values
    ('00000000-0000-7000-8000-0000000000c3', 'Ett', true),
    ('00000000-0000-7000-8000-0000000000c3', 'Två', true)$$,
  '23505', null, 'bara en primär persona per rollperson'
);

select * from finish();
rollback;
