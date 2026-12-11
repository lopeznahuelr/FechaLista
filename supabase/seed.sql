-- FechaLista POC — datos de demo (solo ficción).
-- Ejecutar después de schema.sql. Los partidos quedan sin organizador_id:
-- cualquier usuario autenticado puede gestionarlos en la demo (ver RPC elegir).

insert into public.torneos (nombre) values
  ('La Organización'),
  ('Liga Castrol'),
  ('Exa Torneos'),
  ('Bonsái Fútbol'),
  ('Copa de las Estrellas'),
  ('Super League'),
  ('La Tropa Torneos'),
  ('Ciao Futsal'),
  ('9 de Área'),
  ('Panta League'),
  ('Inter School'),
  ('AM Kappa'),
  ('Copa Amistad'),
  ('Desafío Olimpia'),
  ('Torneo Almafuerte')
on conflict (nombre) do nothing;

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
