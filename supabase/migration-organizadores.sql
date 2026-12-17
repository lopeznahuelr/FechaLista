-- FechaLista — migración: aprobación de organizaciones
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Las cuentas de organización ahora quedan pendientes hasta que un
-- administrador las aprueba, igual que los árbitros.

alter table public.v3_organizadores add column if not exists estado text;

update public.v3_organizadores
set estado = 'pendiente'
where estado is null or trim(estado) = '';

update public.v3_organizadores
set estado = 'pendiente'
where estado not in ('pendiente', 'aprobado', 'rechazado', 'suspendido');

alter table public.v3_organizadores alter column estado set default 'pendiente';
alter table public.v3_organizadores alter column estado set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'v3_organizadores_estado_check'
      and conrelid = 'public.v3_organizadores'::regclass
  ) then
    alter table public.v3_organizadores
      add constraint v3_organizadores_estado_check
      check (estado in ('pendiente', 'aprobado', 'rechazado', 'suspendido'));
  end if;
end $$;

alter table public.v3_organizadores enable row level security;

drop policy if exists v3_organizadores_update on public.v3_organizadores;
create policy v3_organizadores_update on public.v3_organizadores
  for update to anon, authenticated using (true) with check (true);

grant update on public.v3_organizadores to anon, authenticated;
