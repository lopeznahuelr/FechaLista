-- FechaLista — migración: asignar árbitro manualmente y cancelar desde organización
-- Ejecutar en Supabase SQL Editor sobre una base existente. Seguro de re-ejecutar.
--
-- Cambios:
--   1. `v3_asignar_arbitro`: el admin asigna un árbitro aprobado sin postulación.
--   2. `v3_cancelar_jornada_organizador`: la organización dueña cancela su jornada.
--   3. `v3_cerrar`: al cancelar una jornada descarta las postulaciones pendientes.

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

  if p_resultado = 'cancelada' then
    update public.v3_postulaciones
    set estado = 'descartada'
    where jornada_id = p_jornada;
  end if;
end;
$$;

create or replace function public.v3_asignar_arbitro(
  p_jornada uuid,
  p_arbitro uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_arbitro_estado text;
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

  select estado into v_arbitro_estado
  from public.v3_arbitros
  where id = p_arbitro;

  if v_arbitro_estado is null then
    raise exception 'El árbitro no existe';
  end if;
  if v_arbitro_estado <> 'aprobado' then
    raise exception 'El árbitro tiene que estar aprobado para asignarlo';
  end if;

  insert into public.v3_asignaciones (jornada_id, arbitro_id, estado)
  values (p_jornada, p_arbitro, 'pendiente')
  on conflict (jornada_id) do update
    set arbitro_id = excluded.arbitro_id,
        estado = 'pendiente'
  returning id into v_asignacion;

  update public.v3_postulaciones
  set estado = 'elegida'
  where jornada_id = p_jornada and arbitro_id = p_arbitro;

  update public.v3_jornadas
  set estado = 'asignada'
  where id = p_jornada;

  return v_asignacion;
end;
$$;

create or replace function public.v3_cancelar_jornada_organizador(
  p_jornada uuid,
  p_organizador uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jornada public.v3_jornadas%rowtype;
  v_org_torneo uuid;
begin
  select * into v_jornada
  from public.v3_jornadas
  where id = p_jornada
  for update;

  if v_jornada.id is null then
    raise exception 'La jornada no existe';
  end if;

  select t.organizador_id into v_org_torneo
  from public.v3_torneos t
  where t.id = v_jornada.torneo_id
     or (v_jornada.torneo_id is null and lower(trim(t.nombre)) = lower(trim(v_jornada.torneo)))
  limit 1;

  if v_org_torneo is distinct from p_organizador and v_jornada.organizador_id is distinct from p_organizador then
    raise exception 'Solo la organización dueña puede cancelar esta jornada';
  end if;

  if v_jornada.estado not in ('publicada', 'asignada', 'confirmada') then
    raise exception 'La jornada ya está cerrada';
  end if;

  update public.v3_jornadas
  set estado = 'cancelada'
  where id = p_jornada;

  update public.v3_asignaciones
  set estado = 'cancelada'
  where jornada_id = p_jornada;

  update public.v3_postulaciones
  set estado = 'descartada'
  where jornada_id = p_jornada;
end;
$$;

grant execute on function public.v3_asignar_arbitro(uuid, uuid) to anon, authenticated;
grant execute on function public.v3_cancelar_jornada_organizador(uuid, uuid) to anon, authenticated;

insert into public.v3_migraciones (id)
values ('2026-12-21-asignar-cancelar-jornadas')
on conflict (id) do nothing;

notify pgrst, 'reload schema';
