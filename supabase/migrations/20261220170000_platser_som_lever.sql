-- Platser som lever (steg 7). Staden får sex nya platser, varje plats en beskrivning, och den som står på en plats kan
-- vänta och se vad som händer: en händelse ur platsens lista (packages/content/src/platser.ts) som hon inte har sett,
-- för en timme. Ingen händelse upprepas för samma roll.

alter table public.place add column description text not null default '';

create table public.place_event_seen (
  character_id uuid not null references public.character (id) on delete cascade,
  event_key text not null,
  seen_at timestamptz not null default now(),
  primary key (character_id, event_key)
);
alter table public.place_event_seen enable row level security;
-- Bara spelservern läser och skriver: vilka händelser som finns kvar avslöjar inget, men listan behövs inte i klienten.
revoke all on public.place_event_seen from anon, authenticated;

-- Händelserna rollen har sett, för spelservern som väljer nästa.
create or replace function public.place_events_seen(p_character uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(event_key), '{}') from public.place_event_seen where character_id = p_character;
$$;
revoke execute on function public.place_events_seen(uuid) from public, anon, authenticated;
grant execute on function public.place_events_seen(uuid) to service_role;

-- Verkställ en väntan: en timme, händelsen räknas som sedd, och dess följder verkställs som en storys.
create or replace function public.place_wait(
  p_character uuid, p_event text, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.place_event_seen (character_id, event_key) values (p_character, p_event);
  perform public.spend_hours(p_character, 1);
  if p_effects is not null and jsonb_array_length(p_effects) > 0 then
    return public.apply_story_effects(p_character, p_effects, p_area_slug, p_blood_max, p_title, 'place');
  end if;
  return '[]'::jsonb;
exception when unique_violation then
  raise exception 'ALREADY_SEEN' using errcode = 'P0001';
end;
$$;
revoke execute on function public.place_wait(uuid, text, jsonb, text, integer, text) from public, anon, authenticated;
grant execute on function public.place_wait(uuid, text, jsonb, text, integer, text) to service_role;

-- De nya platserna, i alla städer som redan finns. Startdatan lägger in dem i mallen för nya städer.
insert into public.place (chronicle_id, slug, name, kind, is_elysium, mood, rules, area_id, map_x, map_y)
select c.id, v.slug, v.name, 'permanent', false, v.mood, v.rules::jsonb, a.id, v.x, v.y
  from public.chronicle c
  cross join (values
    ('nattkliniken', 'Nattkliniken', 'farjelaget', 'Lysrören surrar, och någon har glömt att stänga av radion.',
     '{"fredat": false, "jakt": "begränsad", "tilltrade": "alla"}', 88, 72),
    ('farjeterminalen', 'Färjeterminalen', 'farjelaget', 'Högtalarna ropar ut en avgång som ingen väntar på.',
     '{"fredat": false, "jakt": "begränsad", "tilltrade": "alla"}', 81, 61),
    ('stadsarkivet', 'Stadsarkivet', 'gamla-stan', 'Dammet lägger sig igen så fort dörren stängs.',
     '{"fredat": false, "jakt": false, "tilltrade": "alla"}', 26, 39),
    ('vantsalen', 'Väntsalen', 'centralstationen', 'Bänkarna är för korta för att sova på. Folk försöker ändå.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 47, 50),
    ('varvet', 'Varvet', 'kajerna', 'Kranarna står stilla mot himlen som skelett av något stort.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 69, 46),
    ('sodra-torget', 'Södra torget', 'soderport', 'Nattbussen går om nitton minuter. Det har den gjort länge.',
     '{"fredat": false, "jakt": "fri", "tilltrade": "alla"}', 25, 58)
  ) as v (slug, name, area, mood, rules, x, y)
  join public.district d on d.chronicle_id = c.id
  join public.area a on a.district_id = d.id and a.slug = v.area
on conflict do nothing;

update public.place p set description = v.d
  from (values
    ('stadsmuseet', 'Stadsmuseets stora hall är Elysium. Här jagar ingen, här höjer ingen rösten, och Tove Svarte står i dörren och ser vem som kommer.'),
    ('sista-skiftet', 'Klubben under hamnmagasinet där Nadja står bakom baren. Musiken är för hög för att någon ska höra vad man säger, vilket är meningen.'),
    ('kaj-4', 'Den stängda kajen där någon filmade något natten mot tisdag. Avspärrningsbandet har blåst sönder, men ingen har satt upp nytt.'),
    ('nattkliniken', 'Akutmottagningen vid färjeläget, med väntrum som aldrig är tomt och ett blodlager som räknas varje natt.'),
    ('farjeterminalen', 'Avgångshallen där nattfärjorna går. Bagageskåpen längs väggen har nummer, och några av dem har inte öppnats på månader.'),
    ('stadsarkivet', 'Läsesalen med de höga fönstren. Stängt för allmänheten efter sex, men personalingången låser sig inte ordentligt.'),
    ('vantsalen', 'Centralstationens väntsal, där de som har missat sista tåget och de som inte har någon annanstans att gå sitter på samma bänkar.'),
    ('varvet', 'Det nedlagda varvet norr om kajerna. En container längst ut har fått gardiner. Sheriffen sitter här när natten är slut.'),
    ('sodra-torget', 'Torget i Söderport där nattbussarna vänder. En kiosk, en korvvagn och en bänk som alla har suttit på någon gång.')
  ) as v (slug, d)
 where p.slug = v.slug and p.description = '';

-- Bifigurerna går mellan platserna och är aldrig på två ställen samtidigt.
insert into public.npc_presence (npc_id, place_id, from_hour, to_hour)
select n.id, p.id, v.f, v.t
  from (values ('carl-holm', 'stadsarkivet', 4, 6), ('ruth', 'varvet', 3, 6)) as v (npc, place, f, t)
  join public.npc n on n.slug = v.npc
  join public.place p on p.slug = v.place and p.chronicle_id = n.chronicle_id
on conflict do nothing;
