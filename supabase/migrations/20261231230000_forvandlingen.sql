-- Förvandlingen (G5 i utvecklingsplanen för Giovannikrönikan).
--
-- I del I är rollen människa (mortal_pc) tills Grundarna anfaller och hennes värd förvandlar henne i panik. Effekten
-- embrace gör henne till vampyr med klan, generation och skapare, och 2 blod i ådrorna. Disciplinerna är låsta tills
-- någon förklarar vad hon har blivit (effekten unlock_disciplines, i akt II). Spelservern nekar discipliner medan de
-- är låsta, och erfarenhet medan hon är människa (T56, T57).

alter table public.character
  add column disciplines_locked boolean not null default false,
  add column sire_label text check (length(sire_label) <= 80);

alter function public.apply_story_effects(uuid, jsonb, text, integer, text, text)
  rename to apply_story_effects_fore_forvandlingen;
revoke execute on function public.apply_story_effects_fore_forvandlingen(uuid, jsonb, text, integer, text, text)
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
  v_gen smallint;
begin
  for e in select * from jsonb_array_elements(coalesce(p_effects, '[]')) loop
    case e ->> 'type'
      when 'embrace' then
        v_gen := least(15, greatest(4, coalesce((e ->> 'generation')::smallint, 13)));
        -- Bara en människa kan förvandlas, och bara en gång.
        update public.character
           set kind = 'vampire',
               true_clan = coalesce(nullif(e ->> 'clan', ''), true_clan),
               true_generation = v_gen,
               sire_label = left(e ->> 'sire', 80),
               disciplines_locked = true
         where id = p_character and kind = 'mortal_pc';
        if found then
          update public.character_sheet set blood_cur = 2 where character_id = p_character;
          v_applied := v_applied || jsonb_build_array(e);
        else
          v_applied := v_applied || jsonb_build_array(e || jsonb_build_object('result', 'unchanged'));
        end if;
      when 'unlock_disciplines' then
        update public.character set disciplines_locked = false where id = p_character;
        v_applied := v_applied || jsonb_build_array(e);
      else
        v_rest := v_rest || jsonb_build_array(e);
    end case;
  end loop;
  return v_applied || public.apply_story_effects_fore_forvandlingen(p_character, v_rest, p_area_slug, p_blood_max,
                                                                    p_title, p_source);
end;
$$;
revoke execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_story_effects(uuid, jsonb, text, integer, text, text) to service_role;
