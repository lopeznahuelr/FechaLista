-- FechaLista — migración: cuentas de administrador
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- El administrador pasa a ser un rol con cuentas propias, gestionadas desde
-- Usuarios > Administradores. La cuenta inicial conserva el usuario y la
-- contraseña históricos para no romper el acceso.

create table if not exists public.v3_administradores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null unique,
  clave text not null,
  foto_url text,
  estado text not null default 'activo'
    check (estado in ('activo', 'suspendido')),
  created_at timestamptz not null default now()
);

insert into public.v3_administradores (nombre, email, clave)
select 'Administrador', 'administrador', 'Admin.@1234'
where not exists (select 1 from public.v3_administradores);

alter table public.v3_administradores enable row level security;

drop policy if exists v3_administradores_select on public.v3_administradores;
create policy v3_administradores_select on public.v3_administradores
  for select to anon, authenticated using (true);

drop policy if exists v3_administradores_insert on public.v3_administradores;
create policy v3_administradores_insert on public.v3_administradores
  for insert to anon, authenticated with check (true);

drop policy if exists v3_administradores_update on public.v3_administradores;
create policy v3_administradores_update on public.v3_administradores
  for update to anon, authenticated using (true) with check (true);

grant select, insert, update on public.v3_administradores to anon, authenticated;
