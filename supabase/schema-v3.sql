-- FechaLista v3 — esquema Supabase
-- Ejecutar después de schema.sql/seed.sql (POC 2.0) para que la demo anterior
-- siga funcionando, o solo este archivo en un proyecto nuevo si la v3 va a ser
-- la única aplicación.
--
-- La v3 usa tablas `v3_*` separadas de la POC 2.0. Así el pitch anterior
-- (`partidos`, `postulaciones`, `asignaciones`) no se rompe.
--
-- Seguridad: esta etapa todavía no tiene login real. Las lecturas son públicas
-- para `anon` y las escrituras pasan por RPC con ids de actor explícitos. La
-- iteración 6 reemplaza esos ids por `auth.uid()` y RLS por rol.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Árbitros (perfil público de la v3)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_arbitros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  apellido text not null default '',
  whatsapp text,
  email text,
  zona text,
  zonas_cobertura text[] not null default '{}',
  modalidades text[] not null default '{}',
  categorias text[] not null default '{}',
  experiencia integer not null default 0 check (experiencia between 0 and 60),
  bio text,
  disponibilidad text[] not null default '{}',
  tarifa integer,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobado', 'rechazado', 'suspendido')),
  created_at timestamptz not null default now()
);

create index if not exists v3_arbitros_estado_idx on public.v3_arbitros (estado);

-- ---------------------------------------------------------------------------
-- Jornadas (propuestas con N partidos)
-- ---------------------------------------------------------------------------
create table if not exists public.v3_jornadas (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null,
  torneo text not null,
  organizador text not null,
  organizador_contacto text,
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
-- RPC: reiniciar la demo v3 (borra el movimiento y restaura el seed)
-- ---------------------------------------------------------------------------
create or replace function public.v3_reset()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.v3_calificaciones where true;
  delete from public.v3_asignaciones where true;
  delete from public.v3_postulaciones where true;
  delete from public.v3_fijos where true;
  delete from public.v3_jornadas where true;

  insert into public.v3_arbitros
    (id, nombre, apellido, whatsapp, email, zona, zonas_cobertura, modalidades, categorias,
     experiencia, bio, disponibilidad, tarifa, estado, created_at)
  values
    ('11111111-1111-1111-1111-111111111101', 'Nicolás', 'Ferrer',
     '+54 9 11 5555-0101', 'nico.ferrer@demo.fechalista', 'CABA',
     array['CABA', 'Zona Norte'], array['Fútbol 5', 'Fútbol 6', 'Fútbol 8'],
     array['Mayores', 'Sub-18', 'Sub-16'], 6,
     'Árbitro de futsal y fútbol reducido. Trabaja en torneos de Villa Urquiza y Colegiales.',
     array['Sáb Mañanas', 'Sáb Tardes', 'Dom Mañanas'], 30000, 'aprobado', now() - interval '120 days'),
    ('11111111-1111-1111-1111-111111111102', 'Camila', 'Duarte',
     '+54 9 11 5555-0102', 'cami.duarte@demo.fechalista', 'Zona Norte',
     array['Zona Norte', 'CABA'], array['Fútbol 7', 'Fútbol 8', 'Fútbol 11'],
     array['Mayores', 'Juvenil', 'Femenino'], 4,
     'Árbitra de campo con experiencia en ligas juveniles de Vicente López.',
     array['Vie Noches', 'Sáb Mañanas'], 32000, 'aprobado', now() - interval '90 days'),
    ('11111111-1111-1111-1111-111111111103', 'Matías', 'Benítez',
     '+54 9 11 5555-0103', 'mati.benitez@demo.fechalista', 'Zona Sur',
     array['Zona Sur', 'La Plata'], array['Fútbol 5', 'Fútbol 9'],
     array['Mayores', 'Sub-20'], 9,
     'Ex jugador convertido en árbitro. Conoce todas las canchas de Avellaneda y Lanús.',
     array['Lun Noches', 'Mié Noches', 'Sáb Tardes'], 35000, 'aprobado', now() - interval '200 days'),
    ('11111111-1111-1111-1111-111111111104', 'Lucía', 'Sosa',
     '+54 9 11 5555-0104', 'lu.sosa@demo.fechalista', 'La Plata',
     array['La Plata', 'Zona Sur'], array['Fútbol 5', 'Fútbol 7'],
     array['Femenino', 'Sub-16'], 3,
     'Árbitra en formación, ligas universitarias de La Plata.',
     array['Dom Mañanas', 'Dom Tardes'], 26000, 'pendiente', now() - interval '12 days')
  on conflict (id) do nothing;

  insert into public.v3_jornadas
    (id, codigo, torneo, organizador, organizador_contacto, fecha, hora, zona, cancha,
     modalidad, categoria, cantidad_partidos, duracion_min, honorario_arbitro,
     comision_fechalista, urgencia, observaciones, estado, created_at)
  values
    ('22222222-2222-2222-2222-222222222201', 'FL-ESC5', 'Inter School Liniers',
     'Colegio San Martín', '+54 9 11 5555-0201', current_date + 5, '09:40', 'Mataderos, CABA',
     'Club Argentino de Mataderos — Cancha 1', 'Fútbol 5', 'Juvenil', 5, 50, 75000, 5000,
     false, 'Llegar 30 minutos antes. Planilla en mesa de control.', 'publicada', now() - interval '20 hours'),
    ('22222222-2222-2222-2222-222222222202', 'FL-NOC7', 'Liga Castrol',
     'Liga Castrol', '+54 9 11 5555-0202', current_date + 6, '21:00', 'Palermo, CABA',
     'Panta Fútbol — Cancha 1', 'Fútbol 5', 'Mayores', 2, 60, 60000, 4000,
     true, 'Se juega con lluvia salvo tormenta eléctrica.', 'publicada', now() - interval '8 hours'),
    ('22222222-2222-2222-2222-222222222203', 'FL-SAB3', 'Copa Amistad',
     'Club Villa Urquiza', '+54 9 11 5555-0203', current_date + 2, '10:00', 'Villa Urquiza, CABA',
     'Complejo El Potrero — Cancha 2', 'Fútbol 8', 'Sub-16', 3, 70, 45000, 3000,
     false, 'Torneo de ida de cuartos. Llegar 20 minutos antes.', 'asignada', now() - interval '30 hours'),
    ('22222222-2222-2222-2222-222222222204', 'FL-PAS9', 'Torneo Almafuerte',
     'Liga Almafuerte', '+54 9 11 5555-0204', current_date - 6, '16:00', 'La Plata',
     'Complejo Los Tilos — Cancha 3', 'Fútbol 7', 'Femenino', 2, 70, 50000, 4000,
     false, 'Se jugó completo. Buen clima.', 'realizada', now() - interval '12 days');

  insert into public.v3_postulaciones
    (id, jornada_id, arbitro_id, mensaje, estado, created_at)
  values
    ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201',
     '11111111-1111-1111-1111-111111111101', 'Disponible. Ya arbitré en ese colegio el año pasado.',
     'pendiente', now() - interval '6 hours'),
    ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201',
     '11111111-1111-1111-1111-111111111103', 'Puedo cubrirlo, tengo experiencia en juveniles.',
     'pendiente', now() - interval '4 hours'),
    ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203',
     '11111111-1111-1111-1111-111111111102', 'Me queda cerca de casa. Puedo estar 9:30.',
     'elegida', now() - interval '22 hours'),
    ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222204',
     '11111111-1111-1111-1111-111111111101', 'Confirmo disponibilidad.',
     'elegida', now() - interval '15 days');

  insert into public.v3_asignaciones
    (id, jornada_id, arbitro_id, estado, created_at)
  values
    ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222203',
     '11111111-1111-1111-1111-111111111102', 'pendiente', now() - interval '22 hours'),
    ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222204',
     '11111111-1111-1111-1111-111111111101', 'realizada', now() - interval '15 days');

  insert into public.v3_calificaciones
    (id, jornada_id, autor_rol, autor_nombre, receptor_rol, receptor_id, puntaje, comentario, created_at)
  values
    ('55555555-5555-5555-5555-555555555501', '22222222-2222-2222-2222-222222222204',
     'organizador', 'Liga Almafuerte', 'arbitro', '11111111-1111-1111-1111-111111111101', 5,
     'Muy claro con el reglamento y puntual. Lo volveríamos a convocar.', now() - interval '5 days'),
    ('55555555-5555-5555-5555-555555555502', '22222222-2222-2222-2222-222222222204',
     'arbitro', 'Nicolás Ferrer', 'organizador', 'org:Torneo Almafuerte', 4,
     'Cancha y horarios tal cual lo acordado.', now() - interval '5 days');

  insert into public.v3_fijos
    (id, torneo, organizador, arbitro_id, nota, created_at)
  values
    ('66666666-6666-6666-6666-666666666601', 'Inter School Liniers', 'Colegio San Martín',
     '11111111-1111-1111-1111-111111111101', 'Arbitró las primeras fechas del torneo.',
     now() - interval '60 days'),
    ('66666666-6666-6666-6666-666666666602', 'Liga Castrol', 'Liga Castrol',
     '11111111-1111-1111-1111-111111111102', 'Preferida para las fechas de noche.',
     now() - interval '45 days');
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.v3_arbitros enable row level security;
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

drop policy if exists v3_jornadas_select on public.v3_jornadas;
create policy v3_jornadas_select on public.v3_jornadas
  for select to anon, authenticated using (true);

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
grant select on public.v3_arbitros, public.v3_jornadas, public.v3_postulaciones,
  public.v3_asignaciones, public.v3_calificaciones, public.v3_fijos to anon, authenticated;
grant insert, update on public.v3_arbitros to anon, authenticated;

grant execute on function public.v3_postularse(uuid, uuid, text) to anon, authenticated;
grant execute on function public.v3_elegir(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_confirmar(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_cancelar_asignacion(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_cerrar(uuid, text) to anon, authenticated;
grant execute on function public.v3_calificar_organizador(uuid, integer, text, text) to anon, authenticated;
grant execute on function public.v3_calificar_arbitro(uuid, uuid, integer, text) to anon, authenticated;
grant execute on function public.v3_alternar_fijo(text, text, uuid, text) to anon, authenticated;
grant execute on function public.v3_reset() to anon, authenticated;
