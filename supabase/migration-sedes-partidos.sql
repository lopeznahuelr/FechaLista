-- FechaLista — sedes con dirección + jornada 1:N partidos
-- Ejecutar en el SQL Editor de Supabase sobre una base existente.
--
-- Relación:
--   v3_jornadas (1) ──< v3_partidos (N)   [v3_partidos.jornada_id → v3_jornadas.id]
--   v3_sedes    (1) ──< v3_jornadas (N)   [v3_jornadas.sede_id    → v3_sedes.id]
--
-- La dirección vive en la sede y se copia a v3_jornadas.direccion al crear la
-- jornada (se actualiza si después se edita la sede).

-- ---------------------------------------------------------------------------
-- Sedes
-- ---------------------------------------------------------------------------
create table if not exists public.v3_sedes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  direccion text not null,
  localidad text not null default '',
  provincia text not null default '',
  pais text not null default '',
  created_at timestamptz not null default now()
);

alter table public.v3_sedes add column if not exists localidad text not null default '';
alter table public.v3_sedes add column if not exists provincia text not null default '';
alter table public.v3_sedes add column if not exists pais text not null default '';

alter table public.v3_jornadas
  add column if not exists sede_id uuid references public.v3_sedes (id) on delete set null;

alter table public.v3_jornadas
  add column if not exists direccion text;

create index if not exists v3_jornadas_sede_idx on public.v3_jornadas (sede_id);

-- ---------------------------------------------------------------------------
-- Partidos de cada jornada
-- ---------------------------------------------------------------------------
create table if not exists public.v3_partidos (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.v3_jornadas (id) on delete cascade,
  orden integer not null default 1,
  hora time not null,
  modalidad text not null,
  categoria text not null,
  cancha text not null default '',
  duracion_min integer not null default 50 check (duracion_min between 10 and 240),
  created_at timestamptz not null default now()
);

create index if not exists v3_partidos_jornada_idx on public.v3_partidos (jornada_id, orden);

-- Backfill: las jornadas existentes pasan a tener un partido con sus datos planos.
insert into public.v3_partidos (jornada_id, orden, hora, modalidad, categoria, cancha, duracion_min)
select j.id, 1, j.hora, j.modalidad, j.categoria, j.cancha, j.duracion_min
from public.v3_jornadas j
where not exists (
  select 1 from public.v3_partidos p where p.jornada_id = j.id
);

-- ---------------------------------------------------------------------------
-- RLS y permisos (etapa POC: lecturas públicas, escritura vía anon key)
-- ---------------------------------------------------------------------------
alter table public.v3_sedes enable row level security;
alter table public.v3_partidos enable row level security;

drop policy if exists v3_sedes_select on public.v3_sedes;
create policy v3_sedes_select on public.v3_sedes
  for select to anon, authenticated using (true);

drop policy if exists v3_sedes_insert on public.v3_sedes;
create policy v3_sedes_insert on public.v3_sedes
  for insert to anon, authenticated with check (true);

drop policy if exists v3_sedes_update on public.v3_sedes;
create policy v3_sedes_update on public.v3_sedes
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_partidos_select on public.v3_partidos;
create policy v3_partidos_select on public.v3_partidos
  for select to anon, authenticated using (true);

drop policy if exists v3_partidos_insert on public.v3_partidos;
create policy v3_partidos_insert on public.v3_partidos
  for insert to anon, authenticated with check (true);

grant select, insert, update on public.v3_sedes to anon, authenticated;
grant select, insert on public.v3_partidos to anon, authenticated;
