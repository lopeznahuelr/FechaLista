-- FechaLista — migración: fotos de perfil
-- Ejecutar en Supabase SQL Editor. Seguro de re-ejecutar.
--
-- Guarda la foto de perfil como data URL (JPEG chico, redimensionado en el
-- dispositivo) para que árbitros y organizaciones puedan subirla sin depender
-- de un bucket de Storage en esta etapa.

alter table public.v3_arbitros add column if not exists foto_url text;
alter table public.v3_organizadores add column if not exists foto_url text;
