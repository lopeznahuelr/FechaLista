-- FechaLista — esquema Supabase (sistema unificado)
-- Ejecutar en un proyecto nuevo. Para bases existentes usar las migraciones
-- incrementales (`migration-unificar.sql`, `migration-dni.sql`).
--
-- Tablas productivas `v3_*`: árbitros, organizaciones, jornadas, postulaciones,
-- asignaciones, calificaciones y árbitros fijos.
--
-- Seguridad: etapa POC. Las lecturas son públicas para `anon` y las escrituras
-- pasan por RPC o por la API REST con la anon key.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Árbitros (perfil y acceso)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_arbitros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  apellido text not null default '',
  whatsapp text,
  email text not null unique,
  dni text not null unique,
  clave text,
  zona text,
  zonas_cobertura text[] not null default '{}',
  modalidades text[] not null default '{}',
  categorias text[] not null default '{}',
  experiencia integer not null default 0 check (experiencia between 0 and 60),
  bio text,
  disponibilidad text[] not null default '{}',
  tarifa integer,
  foto_url text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobado', 'rechazado', 'suspendido')),
  created_at timestamptz not null default now()
);

create index if not exists v3_arbitros_estado_idx on public.v3_arbitros (estado);

-- ---------------------------------------------------------------------------
-- Organizaciones (cuenta de acceso)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_organizadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null unique,
  dni text not null unique,
  clave text not null,
  whatsapp text,
  foto_url text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobado', 'rechazado', 'suspendido')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Administradores (cuentas con acceso al panel)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Torneos (catálogo administrado desde el panel)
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
-- Jornadas (propuestas con N partidos)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_jornadas (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null,
  torneo text not null,
  organizador text not null,
  organizador_contacto text,
  organizador_id uuid references public.v3_organizadores (id) on delete set null,
  fecha date not null,
  hora time not null,
  zona text not null,
  cancha text not null,
  modalidad text not null,
  categoria text not null,
  cantidad_partidos integer not null default 1 check (cantidad_partidos between 1 and 50),
  duracion_min integer not null default 60 check (duracion_min between 10 and 240),
  honorario_arbitro integer not null default 0 check (honorario_arbitro >= 0),
  comision_fechalista integer not null default 0 check (comision_fechalista >= 0),
  urgencia boolean not null default false,
  observaciones text,
  estado text not null default 'publicada'
    check (estado in ('publicada', 'asignada', 'confirmada', 'realizada', 'cancelada')),
  created_at timestamptz not null default now()
);

create index if not exists v3_jornadas_fecha_idx on public.v3_jornadas (fecha, hora);
create index if not exists v3_jornadas_estado_idx on public.v3_jornadas (estado);

-- ---------------------------------------------------------------------------
-- Postulaciones y asignaciones
-- ---------------------------------------------------------------------------
create table if not exists public.v3_postulaciones (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.v3_jornadas (id) on delete cascade,
  arbitro_id uuid not null,
  mensaje text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'elegida', 'descartada')),
  created_at timestamptz not null default now(),
  unique (jornada_id, arbitro_id)
);

create index if not exists v3_postulaciones_jornada_idx
  on public.v3_postulaciones (jornada_id, estado);

create table if not exists public.v3_asignaciones (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null unique references public.v3_jornadas (id) on delete cascade,
  arbitro_id uuid not null,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'realizada', 'ausente', 'cancelada')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Calificaciones (1 a 5) en ambas direcciones
-- ---------------------------------------------------------------------------
create table if not exists public.v3_calificaciones (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.v3_jornadas (id) on delete cascade,
  autor_rol text not null check (autor_rol in ('organizador', 'arbitro')),
  autor_nombre text,
  receptor_rol text not null check (receptor_rol in ('organizador', 'arbitro')),
  receptor_id text not null,
  puntaje integer not null check (puntaje between 1 and 5),
  comentario text,
  created_at timestamptz not null default now(),
  unique (jornada_id, autor_rol)
);

create index if not exists v3_calificaciones_receptor_idx
  on public.v3_calificaciones (receptor_rol, receptor_id);

-- ---------------------------------------------------------------------------
-- Árbitros fijos (continuidad por torneo)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_fijos (
  id uuid primary key default gen_random_uuid(),
  torneo text not null,
  organizador text,
  arbitro_id uuid not null,
  nota text,
  created_at timestamptz not null default now(),
  unique (torneo, arbitro_id)
);

-- ---------------------------------------------------------------------------
-- RPC: postularse
-- ---------------------------------------------------------------------------
create or replace function public.v3_postularse(
  p_jornada uuid,
  p_arbitro uuid,
  p_mensaje text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_id uuid;
begin
  if p_arbitro is null then
    raise exception 'Falta el árbitro';
  end if;

  select estado into v_estado
  from public.v3_jornadas
  where id = p_jornada
  for update;

  if v_estado is null then
    raise exception 'La jornada no existe';
  end if;
  if v_estado not in ('publicada', 'asignada') then
    raise exception 'La jornada ya no recibe postulaciones';
  end if;

  insert into public.v3_postulaciones (jornada_id, arbitro_id, mensaje)
  values (p_jornada, p_arbitro, p_mensaje)
  on conflict (jornada_id, arbitro_id) do update
    set mensaje = excluded.mensaje,
        estado = case
          when v3_postulaciones.estado = 'descartada' then 'pendiente'
          else v3_postulaciones.estado
        end
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: elegir árbitro (admin)
-- ---------------------------------------------------------------------------
create or replace function public.v3_elegir(
  p_jornada uuid,
  p_postulacion uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_arbitro uuid;
  v_asignacion uuid;
begin
  select estado into v_estado
  from public.v3_jornadas
  where id = p_jornada
  for update;

  if v_estado is null then
    raise exception 'La jornada no existe';
  end if;
  if v_estado not in ('publicada', 'asignada') then
    raise exception 'La jornada ya está cerrada';
  end if;

  select arbitro_id into v_arbitro
  from public.v3_postulaciones
  where id = p_postulacion and jornada_id = p_jornada;

  if v_arbitro is null then
    raise exception 'La postulación no existe';
  end if;

  update public.v3_postulaciones
  set estado = case when id = p_postulacion then 'elegida' else 'descartada' end
  where jornada_id = p_jornada;

  insert into public.v3_asignaciones (jornada_id, arbitro_id, estado)
  values (p_jornada, v_arbitro, 'pendiente')
  on conflict (jornada_id) do update
    set arbitro_id = excluded.arbitro_id, estado = 'pendiente'
  returning id into v_asignacion;

  update public.v3_jornadas
  set estado = 'asignada'
  where id = p_jornada;

  return v_asignacion;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: confirmar (árbitro elegido)
-- ---------------------------------------------------------------------------
create or replace function public.v3_confirmar(
  p_jornada uuid,
  p_arbitro uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_arbitro uuid;
begin
  select arbitro_id into v_arbitro
  from public.v3_asignaciones
  where jornada_id = p_jornada
  for update;

  if v_arbitro is null then
    raise exception 'No hay una asignación para esa jornada';
  end if;
  if v_arbitro <> p_arbitro then
    raise exception 'Solo el árbitro elegido puede confirmar';
  end if;

  update public.v3_asignaciones
  set estado = 'confirmada'
  where jornada_id = p_jornada;

  update public.v3_jornadas
  set estado = 'confirmada'
  where id = p_jornada;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: liberar una asignación (árbitro elegido)
-- ---------------------------------------------------------------------------
create or replace function public.v3_cancelar_asignacion(
  p_jornada uuid,
  p_arbitro uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asignado uuid;
begin
  select arbitro_id into v_asignado
  from public.v3_asignaciones
  where jornada_id = p_jornada
  for update;

  if v_asignado is null then
    raise exception 'No hay una asignación para esa jornada';
  end if;
  if v_asignado <> p_arbitro then
    raise exception 'Solo el árbitro elegido puede liberar la jornada';
  end if;

  update public.v3_asignaciones
  set estado = 'cancelada'
  where jornada_id = p_jornada;

  update public.v3_postulaciones
  set estado = 'descartada'
  where jornada_id = p_jornada and arbitro_id = p_arbitro;

  update public.v3_jornadas
  set estado = 'publicada'
  where id = p_jornada;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: cerrar jornada (admin)
-- ---------------------------------------------------------------------------
create or replace function public.v3_cerrar(
  p_jornada uuid,
  p_resultado text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_resultado not in ('realizada', 'ausente', 'cancelada') then
    raise exception 'Resultado inválido';
  end if;

  update public.v3_asignaciones
  set estado = case
    when p_resultado = 'realizada' then 'realizada'
    when p_resultado = 'ausente' then 'ausente'
    else 'cancelada'
  end
  where jornada_id = p_jornada;

  update public.v3_jornadas
  set estado = case when p_resultado = 'cancelada' then 'cancelada' else 'realizada' end
  where id = p_jornada;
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

  delete from public.v3_calificaciones
  where jornada_id = p_jornada and autor_rol = 'organizador';

  insert into public.v3_calificaciones
    (jornada_id, autor_rol, autor_nombre, receptor_rol, receptor_id, puntaje, comentario)
  values
    (p_jornada, 'organizador', coalesce(nullif(trim(p_autor), ''), v_jornada.organizador),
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

  delete from public.v3_calificaciones
  where jornada_id = p_jornada and autor_rol = 'arbitro';

  insert into public.v3_calificaciones
    (jornada_id, autor_rol, autor_nombre, receptor_rol, receptor_id, puntaje, comentario)
  values
    (p_jornada, 'arbitro', coalesce(v_nombre, 'Árbitro'),
     'organizador', 'org:' || v_jornada.torneo, p_puntaje, p_comentario)
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: alternar árbitro fijo
-- ---------------------------------------------------------------------------
create or replace function public.v3_alternar_fijo(
  p_torneo text,
  p_organizador text,
  p_arbitro uuid,
  p_nota text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.v3_fijos
    where torneo = p_torneo and arbitro_id = p_arbitro
  ) then
    delete from public.v3_fijos
    where torneo = p_torneo and arbitro_id = p_arbitro;
  else
    insert into public.v3_fijos (torneo, organizador, arbitro_id, nota)
    values (p_torneo, p_organizador, p_arbitro, p_nota)
    on conflict (torneo, arbitro_id) do nothing;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.v3_arbitros enable row level security;
alter table public.v3_organizadores enable row level security;
alter table public.v3_administradores enable row level security;
alter table public.v3_torneos enable row level security;
alter table public.v3_jornadas enable row level security;
alter table public.v3_postulaciones enable row level security;
alter table public.v3_asignaciones enable row level security;
alter table public.v3_calificaciones enable row level security;
alter table public.v3_fijos enable row level security;

drop policy if exists v3_arbitros_select on public.v3_arbitros;
create policy v3_arbitros_select on public.v3_arbitros
  for select to anon, authenticated using (true);

drop policy if exists v3_arbitros_insert on public.v3_arbitros;
create policy v3_arbitros_insert on public.v3_arbitros
  for insert to anon, authenticated with check (true);

drop policy if exists v3_arbitros_update on public.v3_arbitros;
create policy v3_arbitros_update on public.v3_arbitros
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_organizadores_select on public.v3_organizadores;
create policy v3_organizadores_select on public.v3_organizadores
  for select to anon, authenticated using (true);

drop policy if exists v3_organizadores_insert on public.v3_organizadores;
create policy v3_organizadores_insert on public.v3_organizadores
  for insert to anon, authenticated with check (true);

drop policy if exists v3_organizadores_update on public.v3_organizadores;
create policy v3_organizadores_update on public.v3_organizadores
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_administradores_select on public.v3_administradores;
create policy v3_administradores_select on public.v3_administradores
  for select to anon, authenticated using (true);

drop policy if exists v3_administradores_insert on public.v3_administradores;
create policy v3_administradores_insert on public.v3_administradores
  for insert to anon, authenticated with check (true);

drop policy if exists v3_administradores_update on public.v3_administradores;
create policy v3_administradores_update on public.v3_administradores
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_torneos_select on public.v3_torneos;
create policy v3_torneos_select on public.v3_torneos
  for select to anon, authenticated using (true);

drop policy if exists v3_torneos_insert on public.v3_torneos;
create policy v3_torneos_insert on public.v3_torneos
  for insert to anon, authenticated with check (true);

drop policy if exists v3_jornadas_select on public.v3_jornadas;
create policy v3_jornadas_select on public.v3_jornadas
  for select to anon, authenticated using (true);

drop policy if exists v3_jornadas_insert on public.v3_jornadas;
create policy v3_jornadas_insert on public.v3_jornadas
  for insert to anon, authenticated with check (true);

drop policy if exists v3_jornadas_update on public.v3_jornadas;
create policy v3_jornadas_update on public.v3_jornadas
  for update to anon, authenticated using (true) with check (true);

drop policy if exists v3_postulaciones_select on public.v3_postulaciones;
create policy v3_postulaciones_select on public.v3_postulaciones
  for select to anon, authenticated using (true);

drop policy if exists v3_asignaciones_select on public.v3_asignaciones;
create policy v3_asignaciones_select on public.v3_asignaciones
  for select to anon, authenticated using (true);

drop policy if exists v3_calificaciones_select on public.v3_calificaciones;
create policy v3_calificaciones_select on public.v3_calificaciones
  for select to anon, authenticated using (true);

drop policy if exists v3_fijos_select on public.v3_fijos;
create policy v3_fijos_select on public.v3_fijos
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.v3_arbitros, public.v3_organizadores, public.v3_administradores, public.v3_jornadas,
  public.v3_postulaciones, public.v3_asignaciones, public.v3_calificaciones, public.v3_fijos to anon, authenticated;
grant insert, update on public.v3_arbitros, public.v3_organizadores, public.v3_jornadas, public.v3_administradores
  to anon, authenticated;
grant select, insert on public.v3_torneos to anon, authenticated;

grant execute on function public.v3_postularse(uuid, uuid, text) to anon, authenticated;
grant execute on function public.v3_elegir(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_confirmar(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_cancelar_asignacion(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_cerrar(uuid, text) to anon, authenticated;
grant execute on function public.v3_calificar_organizador(uuid, integer, text, text) to anon, authenticated;
grant execute on function public.v3_calificar_arbitro(uuid, uuid, integer, text) to anon, authenticated;
grant execute on function public.v3_alternar_fijo(text, text, uuid, text) to anon, authenticated;
