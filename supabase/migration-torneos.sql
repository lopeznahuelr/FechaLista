-- FechaLista — migración: catálogo de torneos
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Cambios:
--   1. Crea la tabla `v3_torneos` con los torneos iniciales.
--   2. Habilita lectura pública y alta desde el panel admin (RLS + grants).
--
-- Los torneos temporales ("Otro") no se guardan en esta tabla: viven en la
-- jornada que los usa.

create table if not exists public.v3_torneos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  created_at timestamptz not null default now()
);

insert into public.v3_torneos (nombre) values
  ('La Organización'),
  ('Liga Castrol'),
  ('Exa Torneos'),
  ('Bonsaí Fútbol'),
  ('Copa de las Estrellas'),
  ('Super League'),
  ('La Tropa Torneos'),
  ('Ciao Futsal'),
  ('9 de Área'),
  ('Panta League'),
  ('Inter School Liniers'),
  ('AM Kappa'),
  ('Copa Amistad'),
  ('Desafío Olimpia'),
  ('Torneo Almafuerte')
on conflict (nombre) do nothing;

alter table public.v3_torneos enable row level security;

drop policy if exists v3_torneos_select on public.v3_torneos;
create policy v3_torneos_select on public.v3_torneos
  for select to anon, authenticated using (true);

drop policy if exists v3_torneos_insert on public.v3_torneos;
create policy v3_torneos_insert on public.v3_torneos
  for insert to anon, authenticated with check (true);

grant select, insert on public.v3_torneos to anon, authenticated;
