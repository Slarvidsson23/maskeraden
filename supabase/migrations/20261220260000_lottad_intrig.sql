-- Staden utan dig (steg 18): varje stad lottar en intrig. Lotten är källdata: vem som säljer blod, vem som har
-- filmen och vem som ljuger för fursten, och ett falskt spår för varje fråga. Den ligger i game_private och nås bara
-- av spelservern, som gör berättelsernas belägg till bevis om rätt bifigur.

create table game_private.intrigue (
  chronicle_id uuid primary key references public.chronicle (id) on delete cascade,
  draw jsonb not null,
  drawn_at timestamptz not null default now()
);

-- Lotten för rollens stad. Finns ingen lott än sparas den som spelservern föreslår; annars gäller den som finns.
create or replace function public.intrigue_draw(p_character uuid, p_draw jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chronicle uuid := (select chronicle_id from public.character where id = p_character);
begin
  if v_chronicle is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into game_private.intrigue (chronicle_id, draw) values (v_chronicle, p_draw)
  on conflict (chronicle_id) do nothing;
  return (select draw from game_private.intrigue where chronicle_id = v_chronicle);
end;
$$;
revoke execute on function public.intrigue_draw(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.intrigue_draw(uuid, jsonb) to service_role;
