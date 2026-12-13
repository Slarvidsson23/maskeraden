-- mall: karpaterna-1444
-- epok: 1444
-- prefix: 01938000-0000-7000-8001-
--
-- Giovannikrönikan, del I: Karpaterna 1444. Mallen är tom än så länge: krönikan och dess första akt. Platser,
-- bifigurer och berättelser kommer i G3, G4 och G7 i utvecklingsplanen.
--
-- Mallen körs bara av build_world('karpaterna-1444'), aldrig som startdata. Varje id börjar med prefixet ovan och
-- krönikans id slutar på 000000000001; build_world byter prefixet och slugget 'karpaterna-1444' mot nya.
-- Allt ska gå att köra igen: on conflict do nothing.

insert into public.chronicle (id, slug, name, era)
values ('01938000-0000-7000-8001-000000000001', 'karpaterna-1444', 'Karpaterna 1444', '1444')
on conflict (slug) do nothing;

insert into public.chapter (id, chronicle_id, number, title, starts_at, ends_at)
values (
  '01938000-0000-7000-8001-000000000101',
  '01938000-0000-7000-8001-000000000001',
  1, 'Inbjudan',
  now(), 'infinity'
)
on conflict do nothing;
