-- Löftet från ord till följd (korrigeringsplanen 12 dec): högst ett utfall per löfte, omförhandling i förväg,
-- och löfteslistans läge i ord. Läckagetest: en annan spelare ser inte löftena.
begin;
select plan(9);

insert into public.chronicle (id, slug, name) values ('00000000-0000-7000-8000-0000000000c9', 'test59', 'Test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'a59@example.com'),
  ('00000000-0000-0000-0000-0000000000b9', 'b59@example.com');
insert into public.character (id, chronicle_id, account_id, kind, status, true_clan, true_generation, court_standing, is_npc, age_tier) values
  ('00000000-0000-7000-8000-00000000a059', '00000000-0000-7000-8000-0000000000c9', '00000000-0000-0000-0000-0000000000a9',
   'vampire', 'active', 'ventrue', 12, 'recognized', false, 'fledgling'),
  ('00000000-0000-7000-8000-00000000b059', '00000000-0000-7000-8000-0000000000c9', '00000000-0000-0000-0000-0000000000b9',
   'vampire', 'active', 'brujah', 12, 'recognized', false, 'fledgling');
insert into public.character_sheet (character_id) values
  ('00000000-0000-7000-8000-00000000a059'), ('00000000-0000-7000-8000-00000000b059');

create function pg_temp.lova(c text) returns jsonb language sql as $$
  select public.apply_story_effects(c::uuid, '[{"type":"later","nights":4,"note":"Kvällen kom och gick.",
    "effects":[{"type":"unless","flag":"ogonblick.elsa-hallet","promise":"Du lovade Maja att komma.",
                "renegotiated":"ogonblick.elsa-omforhandlat","scene":"lucia-i-skolan"},
               {"type":"flag","key":"ogonblick.elsa-svikit","value":true}]}]'::jsonb,
    null, 12, 'Grannen i trapphuset', 'grannen-i-trapphuset');
$$;

select pg_temp.lova('00000000-0000-7000-8000-00000000a059');
select is(pg_temp.lova('00000000-0000-7000-8000-00000000a059') -> 0 ->> 'result', 'unchanged',
          'samma löfte två gånger ger inget andra löfte');
select is((select count(*)::int from public.delayed_consequence
            where character_id = '00000000-0000-7000-8000-00000000a059' and done_at is null), 1, 'ett löfte står öppet');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
select is(public.my_promises('00000000-0000-7000-8000-00000000a059') -> 0 ->> 'status', 'vantar', 'löftet väntar');
select is(public.my_promises('00000000-0000-7000-8000-00000000a059') -> 0 ->> 'scene', 'lucia-i-skolan',
          'och leder till scenen där det hålls');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
select is(jsonb_array_length(public.my_promises('00000000-0000-7000-8000-00000000a059')), 0,
          'en annan spelare ser inte löftet');
reset role;

-- Omförhandlat i förväg: avgörs direkt, följden för ett brutet löfte körs aldrig.
select public.apply_story_effects('00000000-0000-7000-8000-00000000a059'::uuid,
  '[{"type":"flag","key":"ogonblick.elsa-omforhandlat","value":true}]', null, 12, 'Majas dörr', 'majas-dorr');
select is((select count(*)::int from public.delayed_consequence
            where character_id = '00000000-0000-7000-8000-00000000a059' and done_at is null), 0,
          'omförhandlingen avgör löftet');
update public.delayed_consequence set run_at = now() - interval '1 minute'
 where character_id = '00000000-0000-7000-8000-00000000a059';
select public.run_delayed_consequences();
select ok(not coalesce((select value from public.character_flag where character_id = '00000000-0000-7000-8000-00000000a059'
                         and key = 'ogonblick.elsa-svikit'), false), 'och räknas inte som brutet');
select is((select count(*)::int from public.observation
            where recipient_character_id = '00000000-0000-7000-8000-00000000a059'
              and template = 'story.promise_renegotiated'), 1, 'rollen får veta att det är omförhandlat');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
select is(public.my_promises('00000000-0000-7000-8000-00000000a059') -> 0 ->> 'status', 'omforhandlat',
          'och listan säger det i ord');

select * from finish();
rollback;
