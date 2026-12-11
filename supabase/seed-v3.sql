-- FechaLista v3 — datos de demo (solo ficción).
-- Ejecutar después de supabase/schema-v3.sql.
--
-- v3_reset() borra el movimiento de la v3 y restaura las 4 jornadas, los 4
-- perfiles de árbitro, los fijos y las calificaciones de ejemplo.
select public.v3_reset();
