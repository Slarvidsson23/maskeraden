-- Hovets sammanträde som scen som inte går att hoppa över (genomspelningarna 12 december). Kapitlets sista natt i en
-- egen stad sammanträder hovet. Den som går till vila utan att ha varit där får först frågan om hon vill gå dit; väljer
-- hon att utebli beslutar hovet utan henne, och det märks: samtalen i Elysium ger en markör till hennes nackdel.

-- Står sammanträdet kvar i natt? Sista natten i kapitlet, kaj 4 är inte avgjort, och scenen är inte spelad i kapitlet.
create or replace function public.court_pending(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select c.id, c.chronicle_id, ch.mode, n.chapter_id
      from public.character c
      join public.chronicle ch on ch.id = c.chronicle_id
      join public.night n on n.id = public.current_night(c.chronicle_id)
     where c.id = p_character and c.kind = 'vampire'
  )
  select coalesce((
    select me.mode = 'solo'
       and (select count(*) from public.night where chapter_id = me.chapter_id) >= 7
       and exists (select 1 from public.scenario s where s.chronicle_id = me.chronicle_id
                     and s.slug = 'vittnet-fran-kaj-4' and s.status in ('active', 'resolution'))
       and not exists (select 1 from public.story_run r where r.character_id = me.id
                         and r.story_id = 'hovet-sammantrader' and r.status = 'done'
                         and r.chapter_id = me.chapter_id)
       and not exists (select 1 from public.character_flag f where f.character_id = me.id and f.value
                         and f.key = 'hovet.uteblev.' || me.chapter_id::text)
      from me), false);
$$;
revoke execute on function public.court_pending(uuid) from public, anon, authenticated;
grant execute on function public.court_pending(uuid) to service_role;

-- Att utebli: hovet beslutar utan rollen, och det sägs i Elysium.
create or replace function public.court_absent(p_character uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chapter uuid := (select n.chapter_id from public.character c
                       join public.night n on n.id = public.current_night(c.chronicle_id) where c.id = p_character);
begin
  perform public.apply_story_effects(p_character, jsonb_build_array(
    jsonb_build_object('type', 'flag', 'key', 'hovet.uteblev.' || v_chapter::text, 'value', true),
    jsonb_build_object('type', 'standing', 'positive', false, 'label', 'Uteblev från hovet',
                       'event', 'Kom inte när hovet sammanträdde om kaj 4.')),
    null, 12, 'Hovet sammanträder', 'hovet-uteblev-' || v_chapter::text);
end;
$$;
revoke execute on function public.court_absent(uuid) from public, anon, authenticated;
grant execute on function public.court_absent(uuid) to service_role;
