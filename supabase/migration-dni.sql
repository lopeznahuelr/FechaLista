-- FechaLista — migración: DNI, email obligatorio y publicación de jornadas
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Cambios:
--   1. Agrega `dni` a árbitros y organizaciones (dato único e irrepetible).
--   2. Deja email y DNI obligatorios cuando la tabla no tiene datos incompletos.
--   3. Agrega las políticas RLS que faltaban para publicar jornadas.
--   4. Elimina la función de reset de la demo.

alter table public.v3_arbitros add column if not exists dni text;
alter table public.v3_arbitros add column if not exists clave text;
alter table public.v3_organizadores add column if not exists dni text;

-- Normalizar datos existentes antes de crear los índices.
update public.v3_arbitros
set email = lower(trim(email)), dni = trim(dni)
where email is not null or dni is not null;

update public.v3_organizadores
set email = lower(trim(email)), dni = trim(dni)
where email is not null or dni is not null;

create unique index if not exists v3_arbitros_email_uq
  on public.v3_arbitros (lower(trim(email)));

create unique index if not exists v3_arbitros_dni_uq
  on public.v3_arbitros (trim(dni))
  where dni is not null and trim(dni) <> '';

create unique index if not exists v3_organizadores_email_uq
  on public.v3_organizadores (lower(trim(email)));

create unique index if not exists v3_organizadores_dni_uq
  on public.v3_organizadores (trim(dni))
  where dni is not null and trim(dni) <> '';

do $$
begin
  if not exists (select 1 from public.v3_arbitros where email is null or trim(email) = '') then
    alter table public.v3_arbitros alter column email set not null;
  end if;
  if not exists (select 1 from public.v3_arbitros where dni is null or trim(dni) = '') then
    alter table public.v3_arbitros alter column dni set not null;
  end if;
  if not exists (select 1 from public.v3_organizadores where email is null or trim(email) = '') then
    alter table public.v3_organizadores alter column email set not null;
  end if;
  if not exists (select 1 from public.v3_organizadores where dni is null or trim(dni) = '') then
    alter table public.v3_organizadores alter column dni set not null;
  end if;
end $$;

-- Publicar jornadas desde la API REST (anon) requiere políticas de insert/update.
alter table public.v3_jornadas enable row level security;

drop policy if exists v3_jornadas_select on public.v3_jornadas;
create policy v3_jornadas_select on public.v3_jornadas
  for select to anon, authenticated using (true);

drop policy if exists v3_jornadas_insert on public.v3_jornadas;
create policy v3_jornadas_insert on public.v3_jornadas
  for insert to anon, authenticated with check (true);

drop policy if exists v3_jornadas_update on public.v3_jornadas;
create policy v3_jornadas_update on public.v3_jornadas
  for update to anon, authenticated using (true) with check (true);

grant select, insert, update on public.v3_jornadas to anon, authenticated;

-- La demo anterior ya no forma parte del sistema.
drop function if exists public.v3_reset();
