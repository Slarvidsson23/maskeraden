-- Innan riktiga spelare: registerutdrag, radering av konto och felrapportering.
--
-- Registerutdraget är det spelaren själv har gett eller skrivit: kontot, rollpersonerna med persona och rollblad,
-- det hon har skrivit (meddelanden, brev, inlägg, anmälningar, felrapporter), löften, insikter och arkivet med
-- utfall. Spelets dolda läge (flaggor, lotter, bifigurernas syn) är inte personuppgifter och stannar på servern.
--
-- Radering tar bort kontot och allt som hör till det i en transaktion. Rader i andras berättelser som pekar på
-- rollen (en scen hon var med i, en tjänst hon var vittne till) blir utan namn där kolumnen tillåter det, annars tas
-- de bort.

create table public.bug_report (
  id uuid primary key default public.uuid_v7(),
  account_id uuid references public.account (id) on delete set null,
  view text not null check (view ~ '^[a-z-]{2,24}$'),
  body text not null check (length(body) between 3 and 2000),
  agent text check (length(agent) <= 300),
  status text not null default 'new' check (status in ('new', 'seen', 'fixed', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.bug_report enable row level security;
create policy bug_report_read_own on public.bug_report for select to authenticated using (account_id = auth.uid());
revoke insert, update, delete on public.bug_report from anon, authenticated;
grant select on public.bug_report to authenticated;

create or replace function public.report_bug(p_account uuid, p_view text, p_body text, p_agent text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select count(*) from public.bug_report
       where account_id = p_account and created_at > now() - interval '1 day') >= 10 then
    raise exception 'TOO_MANY' using errcode = 'P0001';
  end if;
  insert into public.bug_report (account_id, view, body, agent)
  values (p_account, p_view, trim(p_body), left(p_agent, 300))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.report_bug(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.report_bug(uuid, text, text, text) to service_role;

create or replace function public.my_data_export(p_account uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with chars as (select id from public.character where account_id = p_account)
  select jsonb_build_object(
    'exported_at', now(),
    'account', (select to_jsonb(a) - 'id' from public.account a where a.id = p_account),
    'characters', coalesce((
      select jsonb_agg(jsonb_build_object(
        'created_at', c.created_at, 'status', c.status, 'clan', c.true_clan, 'generation', c.true_generation,
        'gender', c.gender, 'concept', c.concept, 'ambition', c.ambition, 'tie_name', c.tie_name,
        'tie_relation', c.tie_relation,
        'personas', (select jsonb_agg(jsonb_build_object('name', p.display_name, 'description', p.short_desc,
                                                          'epithet', p.epithet, 'created_at', p.created_at))
                       from public.persona p where p.character_id = c.id),
        'sheet', (select to_jsonb(s) - 'character_id' from public.character_sheet s where s.character_id = c.id),
        'vows', (select jsonb_agg(jsonb_build_object('vow', v.key, 'made_at', v.made_at, 'broken_at', v.broken_at,
                                                      'line', v.broken_line))
                   from public.vow v where v.character_id = c.id),
        'insights', (select jsonb_agg(jsonb_build_object('title', i.title, 'text', i.text, 'at', i.created_at))
                       from public.insight i where i.character_id = c.id),
        'phone_messages', (select jsonb_agg(jsonb_build_object('from_me', m.from_me, 'body', m.body,
                                                                'at', m.created_at))
                             from public.phone_message m where m.character_id = c.id and m.from_me),
        'letters_written', (select jsonb_agg(jsonb_build_object('body', l.body, 'at', l.sent_at))
                              from public.letter l where l.from_character_id = c.id),
        'posts_written', (select jsonb_agg(jsonb_build_object('body', po.body, 'at', po.created_at))
                            from public.post po where po.author_character_id = c.id)
      ) order by c.created_at)
      from public.character c where c.account_id = p_account), '[]'),
    'ooc_posts', coalesce((select jsonb_agg(jsonb_build_object('body', o.body, 'at', o.created_at))
                             from public.ooc_post o where o.account_id = p_account), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('reason', r.reason, 'at', r.created_at))
                           from public.report r where r.reporter_account_id = p_account), '[]'),
    'bug_reports', coalesce((select jsonb_agg(jsonb_build_object('view', b.view, 'body', b.body, 'status', b.status,
                                                                  'at', b.created_at))
                               from public.bug_report b where b.account_id = p_account), '[]'),
    'endings', coalesce((select jsonb_agg(jsonb_build_object('ending', e.key, 'at', e.first_at))
                           from public.ending_archive e where e.account_id = p_account), '[]')
  );
$$;
revoke execute on function public.my_data_export(uuid) from public, anon, authenticated;
grant execute on function public.my_data_export(uuid) to service_role;

-- Radering. Varje främmande nyckel mot rollpersonerna, deras personor och kontot som inte redan raderas med dem
-- hanteras här, så att en ny tabell inte kan stoppa en radering: kan kolumnen vara tom töms den, annars tas raden bort.
create or replace function public.purge_account(p_account uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fk record;
  v_chars uuid[] := array(select id from public.character where account_id = p_account);
  v_personas uuid[] := array(select p.id from public.persona p
                               join public.character c on c.id = p.character_id where c.account_id = p_account);
  v_ids uuid[];
  v_pass int;
begin
  if not exists (select 1 from public.account where id = p_account) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  -- Två varv: en borttagen rad kan i sin tur ha pekat på något.
  for v_pass in 1..2 loop
    for fk in
      select c.conrelid::regclass::text as tbl, a.attname::text as col, c.confrelid::regclass::text as ref,
             a.attnotnull as notnull
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
       where c.contype = 'f' and array_length(c.conkey, 1) = 1 and c.confdeltype in ('a', 'r')
         and c.confrelid in ('public.character'::regclass, 'public.persona'::regclass, 'public.account'::regclass)
    loop
      v_ids := case fk.ref when 'account' then array[p_account] when 'persona' then v_personas else v_chars end;
      if fk.notnull then
        execute format('delete from %s where %I = any($1)', fk.tbl, fk.col) using v_ids;
      else
        execute format('update %s set %I = null where %I = any($1)', fk.tbl, fk.col, fk.col) using v_ids;
      end if;
    end loop;
  end loop;
  delete from auth.users where id = p_account;
end;
$$;
revoke execute on function public.purge_account(uuid) from public, anon, authenticated;
grant execute on function public.purge_account(uuid) to service_role;
