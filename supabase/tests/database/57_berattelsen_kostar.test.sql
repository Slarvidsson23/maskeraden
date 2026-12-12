-- Prosans köp kostar pengar (Kaj 4-kedjan, 12 dec): en berättelse drar kapital, aldrig mer än rollen har,
-- och kvittot säger vad som faktiskt betalades. Ingen ny läsväg: kostnaden syns i rollens egen huvudbok.
begin;
select plan(6);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c7', 'test57', 'Test');
insert into public.chapter (id, chronicle_id, number, starts_at, ends_at)
values ('00000000-0000-7000-8000-0000000000a7', '00000000-0000-7000-8000-0000000000c7', 1,
        now() - interval '1 day', now() + interval '6 days');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a7', 'a57@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier)
values ('00000000-0000-7000-8000-00000000a057', '00000000-0000-7000-8000-0000000000c7', '00000000-0000-0000-0000-0000000000a7',
        'vampire', 'active', 'toreador', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values ('00000000-0000-7000-8000-00000000a057');
insert into public.purse (character_id, capital) values ('00000000-0000-7000-8000-00000000a057', 300)
on conflict (character_id) do update set capital = 300;

create function pg_temp.fx(e jsonb) returns jsonb language sql as $$
  select public.apply_story_effects('00000000-0000-7000-8000-00000000a057'::uuid, e, null, 12, 'Kopian i salen', 'kopian-i-salen');
$$;

select is((pg_temp.fx('[{"type":"capital","amount":-200,"note":"Du köpte kopian av Saga"}]') -> 0 ->> 'paid')::int, 200,
          'kopian kostar 2 K');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a057'), 100,
          'och dras från börsen');
select is((select count(*)::int from public.economy_ledger
            where character_id = '00000000-0000-7000-8000-00000000a057' and kind = 'purchase'
              and note = 'Du köpte kopian av Saga'), 1, 'köpet står i huvudboken');

select is((pg_temp.fx('[{"type":"capital","amount":-200,"note":"Igen"}]') -> 0 ->> 'paid')::int, 100,
          'har hon mindre betalar hon det hon har');
select is((select capital from public.purse where character_id = '00000000-0000-7000-8000-00000000a057'), 0,
          'börsen går inte under noll');
select is((pg_temp.fx('[{"type":"capital","amount":-200,"note":"Tom"}]') -> 0 ->> 'paid')::int, 0,
          'en tom börs betalar ingenting');

select * from finish();
rollback;
