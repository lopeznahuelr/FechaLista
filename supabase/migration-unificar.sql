-- Migración: unificar plataforma (login, organizadores, base limpia)
-- Ejecutar en Supabase SQL Editor (proyecto São Paulo).
-- Seguro de re-ejecutar.

alter table public.v3_arbitros add column if not exists clave text;

create table if not exists public.v3_organizadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null unique,
  clave text not null,
  whatsapp text,
  created_at timestamptz not null default now()
);

alter table public.v3_jornadas add column if not exists organizador_id uuid references public.v3_organizadores(id) on delete set null;

alter table public.v3_organizadores enable row level security;
drop policy if exists v3_organizadores_select on public.v3_organizadores;
create policy v3_organizadores_select on public.v3_organizadores for select to anon, authenticated using (true);
drop policy if exists v3_organizadores_insert on public.v3_organizadores;
create policy v3_organizadores_insert on public.v3_organizadores for insert to anon, authenticated with check (true);
drop policy if exists v3_organizadores_update on public.v3_organizadores;
create policy v3_organizadores_update on public.v3_organizadores for update to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.v3_organizadores to anon, authenticated;
-- (lectura/insert/update de v3_* ya deberían existir; por las dudas)
grant select, insert, update on public.v3_arbitros, public.v3_jornadas, public.v3_postulaciones,
  public.v3_asignaciones, public.v3_calificaciones, public.v3_fijos to anon, authenticated;

-- Reset limpio (sin datos de demo)
create or replace function public.v3_reset()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.v3_calificaciones;
  delete from public.v3_asignaciones;
  delete from public.v3_postulaciones;
  delete from public.v3_fijos;
  delete from public.v3_jornadas;
  delete from public.v3_organizadores;
  delete from public.v3_arbitros;
end;
$$;

grant execute on function public.v3_reset() to anon, authenticated;

-- Dejar la base vacía para arrancar desde cero
select public.v3_reset();
-- AÑADIR al final de migration-unificar.sql: endurecer postulación (solo árbitros aprobados)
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
  v_jornada public.v3_jornadas%rowtype;
  v_arbitro public.v3_arbitros%rowtype;
  v_postulacion_id uuid;
begin
  select * into v_jornada from public.v3_jornadas where id = p_jornada for update;
  if not found then raise exception 'La jornada no existe.'; end if;
  if v_jornada.estado not in ('publicada', 'asignada') then
    raise exception 'La jornada ya no recibe postulaciones.';
  end if;

  select * into v_arbitro from public.v3_arbitros where id = p_arbitro;
  if not found then raise exception 'El árbitro no existe.'; end if;
  if v_arbitro.estado <> 'aprobado' then
    raise exception 'Tu perfil tiene que estar aprobado para postularte.';
  end if;

  select id into v_postulacion_id
  from public.v3_postulaciones
  where jornada_id = p_jornada and arbitro_id = p_arbitro;

  if v_postulacion_id is not null then
    update public.v3_postulaciones
    set mensaje = coalesce(nullif(trim(p_mensaje), ''), mensaje),
        estado = case when estado = 'descartada' then 'pendiente' else estado end
    where id = v_postulacion_id;
    return v_postulacion_id;
  end if;

  insert into public.v3_postulaciones (jornada_id, arbitro_id, mensaje, estado)
  values (p_jornada, p_arbitro, nullif(trim(p_mensaje), ''), 'pendiente')
  returning id into v_postulacion_id;

  return v_postulacion_id;
end;
$$;

grant execute on function public.v3_postularse(uuid, uuid, text) to anon, authenticated;
