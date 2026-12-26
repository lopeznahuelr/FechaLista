-- FechaLista — migración: rechazo de jornadas y ubicación derivada de la sede
-- Ejecutar en Supabase SQL Editor sobre una base existente. Seguro de re-ejecutar.
--
-- Cambios:
--   1. `v3_jornadas.sede_nombre`: snapshot del nombre de la sede para sedes
--      efímeras ("Otra sede") que no se guardan en el catálogo `v3_sedes`.
--   2. `v3_jornadas.motivo_rechazo`: motivo opcional del rechazo admin.
--   3. Amplía el estado de la jornada con `rechazada`.
--   4. `zona` queda como columna heredada, nullable y sin uso.
--   5. RPC `v3_rechazar_jornada` para el panel admin.
--   6. Backfill de `sede_nombre` desde el catálogo de sedes.

create table if not exists public.v3_migraciones (
  id text primary key,
  aplicada_at timestamptz not null default now()
);

alter table public.v3_jornadas add column if not exists sede_nombre text;
alter table public.v3_jornadas add column if not exists motivo_rechazo text;
alter table public.v3_jornadas alter column zona drop not null;

alter table public.v3_jornadas drop constraint if exists v3_jornadas_estado_check;
alter table public.v3_jornadas
  add constraint v3_jornadas_estado_check
  check (estado in ('publicada', 'asignada', 'confirmada', 'realizada', 'cancelada', 'rechazada'));

update public.v3_jornadas j
set sede_nombre = s.nombre
from public.v3_sedes s
where j.sede_id = s.id
  and (j.sede_nombre is null or trim(j.sede_nombre) = '');

create or replace function public.v3_rechazar_jornada(
  p_jornada uuid,
  p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
begin
  select estado into v_estado
  from public.v3_jornadas
  where id = p_jornada
  for update;

  if v_estado is null then
    raise exception 'La jornada no existe';
  end if;
  if v_estado in ('realizada', 'cancelada', 'rechazada') then
    raise exception 'La jornada ya está cerrada';
  end if;

  update public.v3_jornadas
  set estado = 'rechazada',
      motivo_rechazo = nullif(trim(coalesce(p_motivo, '')), '')
  where id = p_jornada;

  update public.v3_postulaciones
  set estado = 'descartada'
  where jornada_id = p_jornada;

  delete from public.v3_asignaciones
  where jornada_id = p_jornada;
end;
$$;

grant execute on function public.v3_rechazar_jornada(uuid, text) to anon, authenticated;

insert into public.v3_migraciones (id)
values ('2026-12-21-rechazo-jornadas-sede-nombre')
on conflict (id) do nothing;
