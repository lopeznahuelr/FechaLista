-- FechaLista — migración: asociación de torneos del catálogo con cuentas de organización
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Cambios:
--   1. Agrega `v3_torneos.organizador_id` (cuenta aprobada asociada, opcional).
--   2. Agrega `v3_jornadas.torneo_id` y deja de exigir las columnas heredadas
--      `organizador` / `organizador_contacto` (se conservan sin uso).
--   3. Crea `v3_solicitudes_torneo` para pedidos de asociación con aprobación admin.
--   4. Completa `torneo_id` en jornadas existentes y asocia automáticamente
--      cuentas aprobadas cuando el nombre coincide o las jornadas lo indican.
--   5. Actualiza los RPC de calificaciones para resolver la organización desde
--      el torneo asociado en lugar del texto libre de la jornada.
--
-- La asociación automática se registra una sola vez para no pisar ajustes que
-- el administrador haga después (desasociar, reasociar, etc.).

create table if not exists public.v3_migraciones (
  id text primary key,
  aplicada_at timestamptz not null default now()
);

alter table public.v3_organizadores add column if not exists estado text;
alter table public.v3_torneos
  add column if not exists organizador_id uuid references public.v3_organizadores (id) on delete set null;
alter table public.v3_jornadas
  add column if not exists torneo_id uuid references public.v3_torneos (id) on delete set null;
alter table public.v3_jornadas
  add column if not exists organizador_id uuid references public.v3_organizadores (id) on delete set null;

-- Las columnas de texto libre quedan como legado: no se borran, pero ya no son
-- obligatorias porque las jornadas nuevas no las escriben.
alter table public.v3_jornadas alter column organizador drop not null;

create table if not exists public.v3_solicitudes_torneo (
  id uuid primary key default gen_random_uuid(),
  torneo_id uuid not null references public.v3_torneos (id) on delete cascade,
  organizador_id uuid not null references public.v3_organizadores (id) on delete cascade,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobada', 'rechazada')),
  created_at timestamptz not null default now()
);

create unique index if not exists v3_solicitudes_torneo_pendiente_uq
  on public.v3_solicitudes_torneo (torneo_id, organizador_id)
  where estado = 'pendiente';
create index if not exists v3_solicitudes_torneo_torneo_idx
  on public.v3_solicitudes_torneo (torneo_id, estado);
create index if not exists v3_jornadas_torneo_idx on public.v3_jornadas (torneo_id);

-- Normaliza nombres de torneo para comparar texto libre contra el catálogo:
-- minúsculas, sin acentos, sin espacios repetidos en los extremos.
create or replace function public.v3_normalizar_nombre_torneo(valor text)
returns text
language sql
immutable
as $$
  select translate(
    lower(regexp_replace(coalesce(trim(valor), ''), '\s+', ' ', 'g')),
    'áéíóúüñ',
    'aeiouun'
  );
$$;

-- 1. Backfill de torneo_id a partir del nombre normalizado.
update public.v3_jornadas j
set torneo_id = t.id
from public.v3_torneos t
where j.torneo_id is null
  and public.v3_normalizar_nombre_torneo(j.torneo) = public.v3_normalizar_nombre_torneo(t.nombre);

-- 2. Asociación automática inicial (solo la primera vez que corre la migración).
do $$
declare
  v_torneo record;
  v_org_id uuid;
begin
  if exists (select 1 from public.v3_migraciones where id = 'torneos-organizacion-auto') then
    return;
  end if;

  -- a) Cuenta aprobada cuyo nombre normalizado coincide con un torneo.
  for v_torneo in
    select t.id, t.nombre
    from public.v3_torneos t
    where t.organizador_id is null
  loop
    select o.id into v_org_id
    from public.v3_organizadores o
    where o.estado = 'aprobado'
      and public.v3_normalizar_nombre_torneo(o.nombre) = public.v3_normalizar_nombre_torneo(v_torneo.nombre)
    order by o.created_at, o.id
    limit 1;

    if v_org_id is not null and (
      select count(*)
      from public.v3_organizadores o
      where o.estado = 'aprobado'
        and public.v3_normalizar_nombre_torneo(o.nombre) = public.v3_normalizar_nombre_torneo(v_torneo.nombre)
    ) = 1 then
      update public.v3_torneos
      set organizador_id = v_org_id
      where id = v_torneo.id and organizador_id is null;
    end if;

    v_org_id := null;
  end loop;

  -- b) Torneos cuyas jornadas pertenecen consistentemente a una sola cuenta aprobada.
  for v_torneo in
    select t.id
    from public.v3_torneos t
    where t.organizador_id is null
      and (
        select count(distinct j.organizador_id)
        from public.v3_jornadas j
        where j.torneo_id = t.id and j.organizador_id is not null
      ) = 1
  loop
    select j.organizador_id into v_org_id
    from public.v3_jornadas j
    where j.torneo_id = v_torneo.id and j.organizador_id is not null
    limit 1;

    if exists (
      select 1
      from public.v3_organizadores o
      where o.id = v_org_id and o.estado = 'aprobado'
    ) then
      update public.v3_torneos
      set organizador_id = v_org_id
      where id = v_torneo.id and organizador_id is null;
    end if;

    v_org_id := null;
  end loop;

  insert into public.v3_migraciones (id)
  values ('torneos-organizacion-auto')
  on conflict (id) do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: calificar al árbitro desde el link de la organización
-- ---------------------------------------------------------------------------
create or replace function public.v3_calificar_organizador(
  p_jornada uuid,
  p_puntaje integer,
  p_comentario text default null,
  p_autor text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jornada public.v3_jornadas%rowtype;
  v_arbitro uuid;
  v_organizador_nombre text;
  v_id uuid;
begin
  if p_puntaje < 1 or p_puntaje > 5 then
    raise exception 'El puntaje debe estar entre 1 y 5';
  end if;

  select * into v_jornada from public.v3_jornadas where id = p_jornada;
  if v_jornada.id is null then
    raise exception 'La jornada no existe';
  end if;
  if v_jornada.estado not in ('realizada', 'cancelada') then
    raise exception 'Solo se puede calificar una jornada cerrada';
  end if;

  select arbitro_id into v_arbitro
  from public.v3_asignaciones
  where jornada_id = p_jornada;

  if v_arbitro is null then
    raise exception 'La jornada no tiene árbitro asignado';
  end if;

  select o.nombre into v_organizador_nombre
  from public.v3_torneos t
  join public.v3_organizadores o on o.id = t.organizador_id
  where t.id = v_jornada.torneo_id;

  if v_organizador_nombre is null and v_jornada.organizador_id is not null then
    select o.nombre into v_organizador_nombre
    from public.v3_organizadores o
    where o.id = v_jornada.organizador_id;
  end if;

  delete from public.v3_calificaciones
  where jornada_id = p_jornada and autor_rol = 'organizador';

  insert into public.v3_calificaciones
    (jornada_id, autor_rol, autor_nombre, receptor_rol, receptor_id, puntaje, comentario)
  values
    (p_jornada, 'organizador',
     coalesce(nullif(trim(p_autor), ''), v_organizador_nombre, v_jornada.torneo),
     'arbitro', v_arbitro::text, p_puntaje, p_comentario)
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: calificar a la organización (árbitro)
-- ---------------------------------------------------------------------------
create or replace function public.v3_calificar_arbitro(
  p_jornada uuid,
  p_arbitro uuid,
  p_puntaje integer,
  p_comentario text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jornada public.v3_jornadas%rowtype;
  v_estado text;
  v_nombre text;
  v_organizador_id uuid;
  v_id uuid;
begin
  if p_puntaje < 1 or p_puntaje > 5 then
    raise exception 'El puntaje debe estar entre 1 y 5';
  end if;

  select * into v_jornada from public.v3_jornadas where id = p_jornada;
  if v_jornada.id is null then
    raise exception 'La jornada no existe';
  end if;

  select estado into v_estado
  from public.v3_asignaciones
  where jornada_id = p_jornada and arbitro_id = p_arbitro;

  if v_estado is null then
    raise exception 'No participaste de esa jornada';
  end if;
  if v_estado <> 'realizada' then
    raise exception 'Solo se puede calificar una jornada realizada';
  end if;

  select trim(nombre || ' ' || apellido) into v_nombre
  from public.v3_arbitros
  where id = p_arbitro;

  select t.organizador_id into v_organizador_id
  from public.v3_torneos t
  where t.id = v_jornada.torneo_id;
  if v_organizador_id is null then
    v_organizador_id := v_jornada.organizador_id;
  end if;

  delete from public.v3_calificaciones
  where jornada_id = p_jornada and autor_rol = 'arbitro';

  insert into public.v3_calificaciones
    (jornada_id, autor_rol, autor_nombre, receptor_rol, receptor_id, puntaje, comentario)
  values
    (p_jornada, 'arbitro', coalesce(v_nombre, 'Árbitro'),
     'organizador',
     case when v_organizador_id is not null then 'org:' || v_organizador_id::text else 'org:' || v_jornada.torneo end,
     p_puntaje, p_comentario)
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security y permisos de las tablas nuevas
-- ---------------------------------------------------------------------------
alter table public.v3_torneos enable row level security;
alter table public.v3_solicitudes_torneo enable row level security;

drop policy if exists v3_solicitudes_torneo_select on public.v3_solicitudes_torneo;
create policy v3_solicitudes_torneo_select on public.v3_solicitudes_torneo
  for select to anon, authenticated using (true);

drop policy if exists v3_solicitudes_torneo_insert on public.v3_solicitudes_torneo;
create policy v3_solicitudes_torneo_insert on public.v3_solicitudes_torneo
  for insert to anon, authenticated with check (true);

drop policy if exists v3_solicitudes_torneo_update on public.v3_solicitudes_torneo;
create policy v3_solicitudes_torneo_update on public.v3_solicitudes_torneo
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_solicitudes_torneo_delete on public.v3_solicitudes_torneo;
create policy v3_solicitudes_torneo_delete on public.v3_solicitudes_torneo
  for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.v3_torneos, public.v3_solicitudes_torneo to anon, authenticated;
grant execute on function public.v3_normalizar_nombre_torneo(text) to anon, authenticated;
grant execute on function public.v3_calificar_organizador(uuid, integer, text, text) to anon, authenticated;
grant execute on function public.v3_calificar_arbitro(uuid, uuid, integer, text) to anon, authenticated;
