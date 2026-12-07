-- Säsong II: Gangrel, Malkavian och Tremere kommer in genom huvudplotten, en klan per kapitel. Vilka klaner som går
-- att välja står på krönikan. När en säsong med nummer 2 eller högre pågår öppnas nästa klan vid varje
-- kapitelskifte, och staden får veta det genom tidningen. Spelledningen kan också öppna en klan direkt.

alter table public.chronicle
  add column open_clans text[] not null default '{brujah,nosferatu,toreador,ventrue}';

-- Vilka klaner går att välja? Offentligt: det är vad skaparen visar.
create or replace function public.open_clans()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select open_clans from public.chronicle where slug = 'vinterhamn';
$$;
grant execute on function public.open_clans() to anon, authenticated, service_role;

create or replace function public.open_next_clan(p_chronicle uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next text;
  v_news record;
begin
  select t.c into v_next
    from unnest(array['gangrel', 'malkavian', 'tremere']) with ordinality as t (c, i),
         public.chronicle ch
   where ch.id = p_chronicle and not (t.c = any (ch.open_clans))
   order by t.i limit 1;
  if v_next is null then
    return null;
  end if;
  update public.chronicle set open_clans = array_append(open_clans, v_next) where id = p_chronicle;
  select * into v_news from (values
    ('gangrel', 'Vargar sedda vid Färjeläget', 'Flera nattarbetare vid färjeterminalen säger att de har sett stora hundar, eller vargar, röra sig längs kajen. Polisen tror att det rör sig om förvildade hundar från Hisingen.', 'farjelaget'),
    ('malkavian', 'Kvinna i väntsalen förutsade olycka', 'En kvinna som sover i Centralstationens väntsal ska ha varnat för spårvagnsolyckan på Drottningtorget timmar innan den hände. Ingen vet vem hon är.', 'centralstationen'),
    ('tremere', 'Gamla stiftsbiblioteket sålt till okänd stiftelse', 'Det gamla stiftsbiblioteket i Gamla stan har sålts till en stiftelse med säte i Wien. Köpesumman är hemlig. Fönstren mot gatan har redan tapetserats igen.', 'gamla-stan')
  ) as n (clan, headline, body, area) where n.clan = v_next;
  insert into public.news_item (chronicle_id, medium, headline, body, area_id, truth)
  values (p_chronicle, 'Vinterhamns Tidning', v_news.headline, v_news.body,
          (select a.id from public.area a join public.district d on d.id = a.district_id
            where d.chronicle_id = p_chronicle and a.slug = v_news.area),
          jsonb_build_object('clan_opened', v_next));
  return v_next;
end;
$$;
revoke execute on function public.open_next_clan(uuid) from public, anon, authenticated;
grant execute on function public.open_next_clan(uuid) to service_role;

create or replace function public.clans_on_settlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid;
begin
  select chronicle_id into v_chronicle from public.chapter where id = new.chapter_id;
  if exists (select 1 from public.season s where s.chronicle_id = v_chronicle and s.status = 'active' and s.number >= 2) then
    perform public.open_next_clan(v_chronicle);
  end if;
  return new;
end;
$$;
revoke execute on function public.clans_on_settlement() from public, anon, authenticated;
create trigger economy_settlement_clans after insert on public.economy_settlement
  for each row execute function public.clans_on_settlement();
