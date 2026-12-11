-- FechaLista POC — limpieza total antes de una demo pública.
-- Ejecutar en el SQL Editor del proyecto Supabase.
--
-- Deja la base como recién sembrada: sin perfiles de prueba, postulaciones ni
-- confirmaciones. Los usuarios anónimos de `auth.users` quedan (son inofensivos
-- y no se muestran en la app); las sesiones de los dispositivos siguen válidas.
--
-- Después de correrlo, los dispositivos que abran la demo crean su perfil de
-- nuevo con "Entrar con perfil de demo" (Camila, Matías, …).

delete from public.postulaciones where true;
delete from public.asignaciones where true;
delete from public.partidos where true;
delete from public.usuarios_roles where true;
delete from public.perfiles_privados where true;
delete from public.perfiles where true;

-- Mismos partidos que `seed.sql`; mantener ambos archivos en sync.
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
