-- FechaLista POC — esquema Supabase
-- Ejecutar en el SQL Editor del proyecto free "fechalista-poc".
-- Espeja el modelo 2.0 del proyecto real (roles, perfiles, perfiles_privados,
-- usuarios_roles) y agrega las tablas del ciclo de asignación (F4/F5).
--
-- Privacidad (decisión #8): DNI, fecha de nacimiento, WhatsApp y email viven en
-- perfiles_privados y solo los puede leer su dueño.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Catálogo de roles
-- ---------------------------------------------------------------------------
create table if not exists public.roles (
  id smallint primary key,
  codigo text unique not null,
  nombre text not null
);

insert into public.roles (id, codigo, nombre) values
  (1, 'organizador', 'Organizador'),
  (2, 'arbitro', 'Árbitro')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Perfiles
-- ---------------------------------------------------------------------------
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  zona text,
  modalidades text[] not null default '{}',
  experiencia integer not null default 0 check (experiencia between 0 and 60),
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.perfiles_privados (
  id uuid primary key references auth.users (id) on delete cascade,
  whatsapp text,
  email text,
  dni text,
  fecha_nacimiento date
);

create table if not exists public.usuarios_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  rol_id smallint not null references public.roles (id),
  primary key (user_id, rol_id)
);

-- ---------------------------------------------------------------------------
-- Torneos
-- ---------------------------------------------------------------------------
create table if not exists public.torneos (
  id uuid primary key default gen_random_uuid(),
  nombre text unique not null,
  logo_url text
);

-- ---------------------------------------------------------------------------
-- Partidos, postulaciones y asignaciones (F4/F5)
-- ---------------------------------------------------------------------------
create table if not exists public.partidos (
  id uuid primary key default gen_random_uuid(),
  organizador_id uuid references auth.users (id) on delete set null,
  organizador_nombre text not null default 'La Organización',
  torneo text not null,
  categoria text not null,
  modalidad text not null,
  fecha date not null,
  hora time not null,
  cancha text not null,
  zona text not null,
  honorario integer not null default 0 check (honorario >= 0),
  notas text,
  estado text not null default 'publicado'
    check (estado in ('publicado', 'asignado', 'confirmado', 'cancelado')),
  created_at timestamptz not null default now()
);

create index if not exists partidos_fecha_idx on public.partidos (fecha, hora);
create index if not exists partidos_estado_idx on public.partidos (estado);

create table if not exists public.postulaciones (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid not null references public.partidos (id) on delete cascade,
  arbitro_id uuid not null references auth.users (id) on delete cascade,
  mensaje text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'elegido', 'descartado')),
  created_at timestamptz not null default now(),
  unique (partido_id, arbitro_id)
);

create index if not exists postulaciones_partido_idx
  on public.postulaciones (partido_id, estado);

create table if not exists public.asignaciones (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid not null unique references public.partidos (id) on delete cascade,
  arbitro_id uuid not null references auth.users (id) on delete cascade,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'rechazada')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Vista pública de árbitros (sin datos personales)
-- ---------------------------------------------------------------------------
create or replace view public.arbitros_publicos
with (security_invoker = true) as
select
  p.id,
  p.nombre,
  p.zona,
  p.modalidades,
  p.experiencia,
  p.bio
from public.perfiles p
join public.usuarios_roles ur on ur.user_id = p.id
join public.roles r on r.id = ur.rol_id
where r.codigo = 'arbitro';

-- ---------------------------------------------------------------------------
-- RPC: postularse
-- ---------------------------------------------------------------------------
create or replace function public.postularse(
  p_partido uuid,
  p_mensaje text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_estado text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select estado into v_estado
  from public.partidos
  where id = p_partido
  for update;

  if v_estado is null then
    raise exception 'El partido no existe';
  end if;
  if v_estado <> 'publicado' then
    raise exception 'El partido ya no recibe postulaciones';
  end if;

  insert into public.postulaciones (partido_id, arbitro_id, mensaje)
  values (p_partido, v_uid, p_mensaje)
  on conflict (partido_id, arbitro_id) do update
    set mensaje = excluded.mensaje
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: elegir árbitro (organizador)
-- ---------------------------------------------------------------------------
create or replace function public.elegir(
  p_partido uuid,
  p_postulacion uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_estado text;
  v_arbitro uuid;
  v_asignacion uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select estado into v_estado
  from public.partidos
  where id = p_partido
  for update;

  if v_estado is null then
    raise exception 'El partido no existe';
  end if;
  -- Demo: la organización es compartida por todos los dispositivos.
  -- En el producto real acá se valida la membresía del organizador.
  if v_estado not in ('publicado', 'asignado') then
    raise exception 'El partido ya está cerrado';
  end if;

  select arbitro_id into v_arbitro
  from public.postulaciones
  where id = p_postulacion and partido_id = p_partido;

  if v_arbitro is null then
    raise exception 'La postulación no existe';
  end if;

  update public.postulaciones
  set estado = case when id = p_postulacion then 'elegido' else 'descartado' end
  where partido_id = p_partido;

  insert into public.asignaciones (partido_id, arbitro_id, estado)
  values (p_partido, v_arbitro, 'pendiente')
  on conflict (partido_id) do update
    set arbitro_id = excluded.arbitro_id, estado = 'pendiente'
  returning id into v_asignacion;

  update public.partidos
  set estado = 'asignado'
  where id = p_partido;

  return v_asignacion;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: confirmar (árbitro elegido)
-- ---------------------------------------------------------------------------
create or replace function public.confirmar(p_partido uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_arbitro uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select arbitro_id into v_arbitro
  from public.asignaciones
  where partido_id = p_partido
  for update;

  if v_arbitro is null then
    raise exception 'No hay una asignación para ese partido';
  end if;
  if v_arbitro <> v_uid then
    raise exception 'Solo el árbitro elegido puede confirmar';
  end if;

  update public.asignaciones
  set estado = 'confirmada'
  where partido_id = p_partido;

  update public.partidos
  set estado = 'confirmado'
  where id = p_partido;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: reiniciar la demo (restaura los partidos de ejemplo; conserva perfiles)
-- ---------------------------------------------------------------------------
create or replace function public.reiniciar_demo()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  -- Las postulaciones y asignaciones se borran por cascade.
  -- `where true` evita el bloqueo de pg_safeupdate de Supabase.
  delete from public.partidos where true;

  -- Mismos partidos que `seed.sql`, con fechas relativas a hoy.
  insert into public.partidos
    (torneo, categoria, modalidad, fecha, hora, cancha, zona, honorario, notas, estado)
  values
    (
      'La Organización', 'Sub-16', 'Fútbol 8',
      current_date + 5, '10:00',
      'Complejo El Potrero — Cancha 2', 'Villa Urquiza, CABA', 28000,
      'Partido de ida de cuartos. Llegar 20 minutos antes.', 'publicado'
    ),
    (
      'Liga Castrol', 'Mayores', 'Fútbol 5',
      current_date + 6, '21:00',
      'Panta Fútbol — Cancha 1', 'Palermo, CABA', 32000,
      'Partido de noche. Se juega con lluvia salvo tormenta eléctrica.', 'publicado'
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.perfiles enable row level security;
alter table public.perfiles_privados enable row level security;
alter table public.usuarios_roles enable row level security;
alter table public.torneos enable row level security;
alter table public.partidos enable row level security;
alter table public.postulaciones enable row level security;
alter table public.asignaciones enable row level security;

-- Roles: lectura para todos los autenticados.
drop policy if exists roles_select on public.roles;
create policy roles_select on public.roles
  for select to authenticated using (true);

-- Perfiles: lectura autenticada; cada uno edita el suyo.
drop policy if exists perfiles_select on public.perfiles;
create policy perfiles_select on public.perfiles
  for select to authenticated using (true);

drop policy if exists perfiles_insert_own on public.perfiles;
create policy perfiles_insert_own on public.perfiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists perfiles_update_own on public.perfiles;
create policy perfiles_update_own on public.perfiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Datos privados: solo el dueño.
drop policy if exists privados_all_own on public.perfiles_privados;
create policy privados_all_own on public.perfiles_privados
  for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Roles del usuario: lectura del equipo completo (son datos no sensibles y
-- los necesita la vista `arbitros_publicos`); alta propia.
drop policy if exists usuarios_roles_select_own on public.usuarios_roles;
drop policy if exists usuarios_roles_select_all on public.usuarios_roles;
create policy usuarios_roles_select_all on public.usuarios_roles
  for select to authenticated using (true);

drop policy if exists usuarios_roles_insert_own on public.usuarios_roles;
create policy usuarios_roles_insert_own on public.usuarios_roles
  for insert to authenticated with check (user_id = auth.uid());

-- Necesario para el upsert del rol cuando el mismo dispositivo repite el alta.
drop policy if exists usuarios_roles_update_own on public.usuarios_roles;
create policy usuarios_roles_update_own on public.usuarios_roles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Torneos: catálogo público.
drop policy if exists torneos_select on public.torneos;
create policy torneos_select on public.torneos
  for select to anon, authenticated using (true);

-- Partidos: lectura autenticada; alta propia; cambios solo por RPC.
drop policy if exists partidos_select on public.partidos;
create policy partidos_select on public.partidos
  for select to authenticated using (true);

drop policy if exists partidos_insert_own on public.partidos;
create policy partidos_insert_own on public.partidos
  for insert to authenticated with check (organizador_id = auth.uid());

-- Postulaciones y asignaciones: en la POC son visibles para los usuarios
-- autenticados de la demo (la organización es compartida entre dispositivos).
-- Los datos personales siguen aislados en `perfiles_privados`.
drop policy if exists postulaciones_select on public.postulaciones;
create policy postulaciones_select on public.postulaciones
  for select to authenticated using (true);

-- Asignaciones: visibles para los participantes de la demo.
drop policy if exists asignaciones_select on public.asignaciones;
create policy asignaciones_select on public.asignaciones
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.roles, public.torneos, public.arbitros_publicos to anon, authenticated;
grant select, insert, update on public.perfiles to authenticated;
grant select, insert, update on public.perfiles_privados to authenticated;
grant select, insert, update on public.usuarios_roles to authenticated;
grant select, insert on public.partidos to authenticated;
grant select on public.postulaciones, public.asignaciones to authenticated;
grant execute on function public.postularse(uuid, text) to authenticated;
grant execute on function public.elegir(uuid, uuid) to authenticated;
grant execute on function public.confirmar(uuid) to authenticated;
grant execute on function public.reiniciar_demo() to authenticated;
