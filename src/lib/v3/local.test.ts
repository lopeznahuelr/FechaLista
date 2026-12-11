import { beforeEach, describe, expect, test } from 'vitest';

import { localV3 } from './local';
import { metricasArbitro } from './types';

describe('v3 local', () => {
  beforeEach(async () => {
    localStorage.clear();
    await localV3.reset();
  });

  test('arranca con las jornadas y los árbitros de demo', async () => {
    const jornadas = await localV3.listJornadas();
    const arbitros = await localV3.listArbitros();
    expect(jornadas).toHaveLength(4);
    expect(arbitros).toHaveLength(4);
    expect(jornadas.map((jornada) => jornada.codigo)).toContain('FL-ESC5');
  });

  test('recorre postulación, elección, confirmación, cierre y calificación', async () => {
    const postulacion = await localV3.postularse('jor-noche', 'arb-nico', 'Disponible para la noche.');
    expect(postulacion.estado).toBe('pendiente');

    await localV3.elegir('jor-noche', postulacion.id);
    let jornadas = await localV3.listJornadas();
    let asignaciones = await localV3.listAsignaciones();
    expect(jornadas.find((jornada) => jornada.id === 'jor-noche')?.estado).toBe('asignada');
    expect(asignaciones.find((asignacion) => asignacion.jornadaId === 'jor-noche')?.estado).toBe('pendiente');

    await localV3.confirmar('jor-noche', 'arb-nico');
    jornadas = await localV3.listJornadas();
    asignaciones = await localV3.listAsignaciones();
    expect(jornadas.find((jornada) => jornada.id === 'jor-noche')?.estado).toBe('confirmada');
    expect(asignaciones.find((asignacion) => asignacion.jornadaId === 'jor-noche')?.estado).toBe('confirmada');

    await localV3.cerrarJornada('jor-noche', 'realizada');
    await localV3.calificarOrganizador('jor-noche', 5, 'Muy bien.', 'Liga Castrol');
    await localV3.calificarArbitro('jor-noche', 'arb-nico', 4, 'Todo acordado.');

    const calificaciones = await localV3.listCalificaciones();
    const deLaJornada = calificaciones.filter((calificacion) => calificacion.jornadaId === 'jor-noche');
    expect(deLaJornada).toHaveLength(2);
    expect(deLaJornada.find((item) => item.autorRol === 'organizador')?.receptorId).toBe('arb-nico');
    expect(deLaJornada.find((item) => item.autorRol === 'arbitro')?.receptorId).toBe('org:Liga Castrol');

    const metricas = metricasArbitro('arb-nico', await localV3.listAsignaciones(), calificaciones);
    expect(metricas.promedio).toBe(5);
    expect(metricas.realizadas).toBe(2);
  });

  test('solo el árbitro elegido puede confirmar y calificar', async () => {
    const postulacion = await localV3.postularse('jor-noche', 'arb-nico', '');
    await localV3.elegir('jor-noche', postulacion.id);

    await expect(localV3.confirmar('jor-noche', 'arb-cami')).rejects.toThrow(
      'Solo el árbitro elegido puede confirmar.',
    );
    await expect(localV3.calificarOrganizador('jor-noche', 5, '', 'X')).rejects.toThrow(
      'Solo se puede calificar una jornada cerrada.',
    );
  });

  test('el código de la jornada se comparte y es único', async () => {
    const nueva = await localV3.crearJornada({
      torneo: 'Copa Amistad',
      organizador: 'Club de prueba',
      organizadorContacto: '',
      fecha: '2030-01-10',
      hora: '09:00',
      zona: 'CABA',
      cancha: 'Cancha de prueba',
      modalidad: 'Fútbol 5',
      categoria: 'Mayores',
      cantidadPartidos: 2,
      duracionMin: 60,
      honorarioArbitro: 50000,
      comisionFechaLisa: 4000,
      urgencia: false,
      observaciones: '',
    });
    expect(nueva.codigo).toMatch(/^FL-[A-Z2-9]{5}$/);
    const todas = await localV3.listJornadas();
    expect(new Set(todas.map((jornada) => jornada.codigo)).size).toBe(todas.length);
  });

  test('alterna árbitros fijos por torneo', async () => {
    await localV3.alternarFijo('Copa Amistad', 'Club Villa Urquiza', 'arb-mati', 'Primeras fechas');
    expect((await localV3.listFijos()).some((fijo) => fijo.arbitroId === 'arb-mati')).toBe(true);

    await localV3.alternarFijo('Copa Amistad', 'Club Villa Urquiza', 'arb-mati');
    expect((await localV3.listFijos()).some((fijo) => fijo.arbitroId === 'arb-mati')).toBe(false);
  });

  test('reset vuelve al estado de demo', async () => {
    await localV3.postularse('jor-noche', 'arb-nico', '');
    await localV3.reset();
    const postulaciones = await localV3.listPostulaciones();
    expect(postulaciones.some((postulacion) => postulacion.jornadaId === 'jor-noche')).toBe(false);
    expect(await localV3.listJornadas()).toHaveLength(4);
  });
});
