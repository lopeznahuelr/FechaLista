-- FechaLista — migración: catálogo unificado (torneos, categorías y tipos de torneo)
-- Ejecutar en el SQL Editor de Supabase después de `migration-sedes-partidos.sql`.
-- Seguro de re-ejecutar.
--
-- Cambios:
--   1. Agrega `tipo_torneo` a `v3_jornadas` y `v3_partidos`.
--   2. Crea `v3_categorias` y `v3_tipos_torneo` con sus valores iniciales.
--   3. Asegura `v3_torneos` y habilita alta, edición y baja desde el panel admin
--      (RLS + grants).
--
-- Los catálogos se administran desde Admin > Catálogo. Los partidos guardan una
-- copia del nombre de la categoría / tipo de torneo elegido, por lo que quitar
-- una opción del catálogo no altera las jornadas ya creadas.

-- ---------------------------------------------------------------------------
-- Columnas de tipo de torneo en jornadas y partidos
-- ---------------------------------------------------------------------------
alter table public.v3_jornadas
  add column if not exists tipo_torneo text not null default 'Libre';

alter table public.v3_partidos
  add column if not exists tipo_torneo text not null default 'Libre';

-- ---------------------------------------------------------------------------
-- Torneos
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Categorías
-- ---------------------------------------------------------------------------
create table if not exists public.v3_categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  created_at timestamptz not null default now()
);

insert into public.v3_categorias (nombre) values
  ('Libre'),
  ('Mayores'),
  ('Sub-20'),
  ('Sub-18'),
  ('Sub-16'),
  ('Sub-14'),
  ('Femenino'),
  ('Mixto'),
  ('Juvenil')
on conflict (nombre) do nothing;

-- ---------------------------------------------------------------------------
-- Tipos de torneo (libre, mixto, femenino, senior…)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_tipos_torneo (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  created_at timestamptz not null default now()
);

insert into public.v3_tipos_torneo (nombre) values
  ('Libre'),
  ('Mixto'),
  ('Femenino'),
  ('Senior')
on conflict (nombre) do nothing;

-- ---------------------------------------------------------------------------
-- RLS y permisos (etapa POC: lecturas públicas, escritura vía anon key)
-- ---------------------------------------------------------------------------
alter table public.v3_torneos enable row level security;
alter table public.v3_categorias enable row level security;
alter table public.v3_tipos_torneo enable row level security;

drop policy if exists v3_torneos_select on public.v3_torneos;
create policy v3_torneos_select on public.v3_torneos
  for select to anon, authenticated using (true);

drop policy if exists v3_torneos_insert on public.v3_torneos;
create policy v3_torneos_insert on public.v3_torneos
  for insert to anon, authenticated with check (true);

drop policy if exists v3_torneos_update on public.v3_torneos;
create policy v3_torneos_update on public.v3_torneos
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_torneos_delete on public.v3_torneos;
create policy v3_torneos_delete on public.v3_torneos
  for delete to anon, authenticated using (true);

drop policy if exists v3_categorias_select on public.v3_categorias;
create policy v3_categorias_select on public.v3_categorias
  for select to anon, authenticated using (true);

drop policy if exists v3_categorias_insert on public.v3_categorias;
create policy v3_categorias_insert on public.v3_categorias
  for insert to anon, authenticated with check (true);

drop policy if exists v3_categorias_update on public.v3_categorias;
create policy v3_categorias_update on public.v3_categorias
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_categorias_delete on public.v3_categorias;
create policy v3_categorias_delete on public.v3_categorias
  for delete to anon, authenticated using (true);

drop policy if exists v3_tipos_torneo_select on public.v3_tipos_torneo;
create policy v3_tipos_torneo_select on public.v3_tipos_torneo
  for select to anon, authenticated using (true);

drop policy if exists v3_tipos_torneo_insert on public.v3_tipos_torneo;
create policy v3_tipos_torneo_insert on public.v3_tipos_torneo
  for insert to anon, authenticated with check (true);

drop policy if exists v3_tipos_torneo_update on public.v3_tipos_torneo;
create policy v3_tipos_torneo_update on public.v3_tipos_torneo
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_tipos_torneo_delete on public.v3_tipos_torneo;
create policy v3_tipos_torneo_delete on public.v3_tipos_torneo
  for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.v3_torneos, public.v3_categorias, public.v3_tipos_torneo
  to anon, authenticated;
