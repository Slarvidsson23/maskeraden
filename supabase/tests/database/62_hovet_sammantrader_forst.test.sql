-- Hovets sammanträde som scen som inte går att hoppa över (genomspelningarna 12 dec): sista natten i kapitlet står
-- sammanträdet kvar tills rollen har varit där eller valt att utebli, och att utebli märks.
begin;
select plan(5);

insert into public.chronicle (id, slug, name, mode, solo_date)
values ('00000000-0000-7000-8000-0000000000c4', 'test62', 'Test', 'solo', date '2026-12-20');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a4', '00000000-0000-7000-8000-0000000000c4', 1,
        now() - interval '7 days', now() + interval '7 days');
insert into public.night (chronicle_id, chapter_id, date, starts_at, ends_at)
select '00000000-0000-7000-8000-0000000000c4', '00000000-0000-7000-8000-0000000000a4', d, d, d + interval '10 hours'
  from generate_series(date '2026-12-14', date '2026-12-20', interval '1 day') d;
insert into public.scenario (chronicle_id, slug, title, kind, status, is_public)
values ('00000000-0000-7000-8000-0000000000c4', 'vittnet-fran-kaj-4', 'Kaj 4', 'main', 'active', true);
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a4', 'a62@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a062', '00000000-0000-7000-8000-0000000000c4', '00000000-0000-0000-0000-0000000000a4',
        'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a062');
insert into public.persona (id, character_id, display_name, short_desc, is_primary)
values ('00000000-0000-7000-8000-0000000a0062', '00000000-0000-7000-8000-00000000a062', 'Sanna', 'en kvinna', true);

select ok(public.court_pending('00000000-0000-7000-8000-00000000a062'), 'sista natten står sammanträdet kvar');

update public.chronicle set solo_date = date '2026-12-19' where id = '00000000-0000-7000-8000-0000000000c4';
delete from public.night where date = '2026-12-20';
select ok(not public.court_pending('00000000-0000-7000-8000-00000000a062'), 'inte före sista natten');
update public.chronicle set solo_date = date '2026-12-20' where id = '00000000-0000-7000-8000-0000000000c4';
insert into public.night (chronicle_id, chapter_id, date, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000c4', '00000000-0000-7000-8000-0000000000a4', '2026-12-20', now(), now());

select public.court_absent('00000000-0000-7000-8000-00000000a062');
select ok(not public.court_pending('00000000-0000-7000-8000-00000000a062'), 'att utebli avgör det');
select is((select label from public.status_marker where subject_character_id = '00000000-0000-7000-8000-00000000a062'),
          'Uteblev från hovet', 'och det sägs i Elysium');
select ok(not (select positive from public.status_marker
                where subject_character_id = '00000000-0000-7000-8000-00000000a062'), 'till hennes nackdel');

select * from finish();
rollback;
