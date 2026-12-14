-- Erfarenheten i Giovannikrönikan (planen 14 december).
--
-- Rollen får erfarenhet för varje huvudscen hon spelar till slut, tre poäng när en del är slut, och för insikter,
-- för att stå emot till ett pris och för att be om nåd för andra. De tre sista har ett tak per del: tre insikter, två
-- gånger att stå emot, en bön om nåd. Samma källa (berättelse/nod/val) ger bara en gång. Allt skrivs i xp_ledger med
-- delen och källan, så att spelaren ser varifrån poängen kom.
--
-- Effekten xp kommer från spelservern, som har prövat valet i regelmotorn. Taket räknas här, i samma transaktion som
-- resten av valets följder.

alter table public.xp_ledger drop constraint xp_ledger_type_check;
alter table public.xp_ledger add constraint xp_ledger_type_check check (type in (
  'participation', 'learning', 'story_closure', 'spend', 'correction',
  'chronicle_story', 'chronicle_part', 'chronicle_insight', 'chronicle_stand', 'chronicle_mercy'
));
alter table public.xp_ledger
  add column part smallint check (part is null or part between 1 and 4),
  add column source text check (source is null or length(source) <= 120);
create unique index xp_chronicle_once on public.xp_ledger (character_id, type, source)
  where type like 'chronicle_%';

-- Taket per del och slag. Samma tal som XP_AWARDS i regelmotorn (xp.ts).
create or replace function public.chronicle_xp_rule(p_reason text)
returns table (amount integer, per_part integer)
language sql
immutable
set search_path = ''
as $$
  select r.amount, r.per_part from (values
    ('story', 1, null::integer),
    ('part', 3, 1),
    ('insight', 1, 3),
    ('stand', 1, 2),
    ('mercy', 1, 1)
  ) r(reason, amount, per_part) where r.reason = p_reason;
$$;

-- Ger erfarenheten, om källan inte redan har gett och taket för delen inte är nått. Svarar med hur mycket som gavs.
create or replace function public.award_chronicle_xp(
  p_character uuid, p_reason text, p_source text, p_part integer, p_note text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount integer;
  v_cap integer;
  v_have integer;
  v_type text := 'chronicle_' || p_reason;
  v_n integer;
begin
  select amount, per_part into v_amount, v_cap from public.chronicle_xp_rule(p_reason);
  if v_amount is null or p_part is null or p_part not between 1 and 4 or coalesce(p_source, '') = '' then
    return 0;
  end if;
  if v_cap is not null then
    select count(*) into v_have from public.xp_ledger
     where character_id = p_character and type = v_type and part = p_part;
    if v_have >= v_cap then
      return 0;
    end if;
  end if;
  insert into public.xp_ledger (character_id, type, amount, note, part, source)
  values (p_character, v_type, v_amount, left(coalesce(p_note, ''), 200), p_part, left(p_source, 120))
  on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    return 0;
  end if;
  update public.character_sheet set xp_unspent = xp_unspent + v_amount where character_id = p_character;
  return v_amount;
end;
$$;
revoke execute on function public.award_chronicle_xp(uuid, text, text, integer, text) from public, anon, authenticated;

alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_fore_erfarenhet;
revoke execute on function public.apply_story_effects_fore_erfarenhet(uuid, jsonb, text, integer, text, text)
  from public, anon, authenticated;

create or replace function public.apply_story_effects(
  p_character uuid, p_effects jsonb, p_area_slug text, p_blood_max integer, p_title text, p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  v_rest jsonb := '[]';
  v_applied jsonb := '[]';
  v_got integer;
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'xp' then
        v_got := public.award_chronicle_xp(p_character, e ->> 'reason', e ->> 'source',
                                           (e ->> 'part')::integer, e ->> 'note');
        v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('applied', v_got));
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_fore_erfarenhet(p_character, v_rest, p_area_slug, p_blood_max,
                                                                 p_title, p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;

-- Spelarens egen erfarenhet i krönikan: del för del, med varifrån den kom. Bara för den egna rollpersonen.
create or replace function public.my_chronicle_xp(p_character uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.owns_character(p_character) then coalesce((
    select jsonb_agg(jsonb_build_object('type', l.type, 'amount', l.amount, 'note', l.note, 'part', l.part,
                                        'at', l.created_at) order by l.created_at)
      from public.xp_ledger l
     where l.character_id = p_character and l.type like 'chronicle_%'
  ), '[]'::jsonb) else '[]'::jsonb end;
$$;
revoke execute on function public.my_chronicle_xp(uuid) from public, anon;
grant execute on function public.my_chronicle_xp(uuid) to authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
grant execute on function public.award_chronicle_xp(uuid, text, text, integer, text) to service_role;
