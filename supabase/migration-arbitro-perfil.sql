-- FechaLista - migración: perfil ampliado de árbitros
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Agrega fecha de nacimiento (mayoría de edad), antigüedad arbitrando,
-- título/certificación, torneos trabajados, partidos por mes y movilidad.

alter table public.v3_arbitros add column if not exists fecha_nacimiento date;
alter table public.v3_arbitros add column if not exists hace_cuanto_arbitra text;
alter table public.v3_arbitros add column if not exists titulo_arbitro text;
alter table public.v3_arbitros add column if not exists torneos_trabajados text;
alter table public.v3_arbitros add column if not exists partidos_por_mes text;
alter table public.v3_arbitros add column if not exists movilidad text;
