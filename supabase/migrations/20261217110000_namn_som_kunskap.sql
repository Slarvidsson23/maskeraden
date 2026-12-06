-- Namn som kunskapsfält: det namn spelaren tror att en persona har, skilt från smeknamnet hon själv ger henne.
alter table public.knowledge_entry drop constraint if exists knowledge_entry_field_check;
alter table public.knowledge_entry add constraint knowledge_entry_field_check
  check (field in ('namn', 'klan', 'sekt', 'ämbete', 'tillhåll', 'sire', 'generation', 'väsen', 'alias', 'övrigt'));
