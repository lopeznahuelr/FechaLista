import { beforeEach, describe, expect, it } from 'vitest';

import { localDb } from './localDb';

describe('localDb — ciclo de asignación', () => {
  beforeEach(async () => {
    localStorage.clear();
    await localDb.reset();
  });

  it('arranca con datos de demo', async () => {
    const [arbitros, partidos, postulaciones] = await Promise.all([
      localDb.listArbitros(),
      localDb.listPartidos(),
      localDb.listPostulaciones(),
    ]);

    expect(arbitros).toHaveLength(6);
    expect(partidos).toHaveLength(2);
    expect(postulaciones.length).toBeGreaterThan(0);
    expect(partidos.every((p) => p.estado === 'publicado')).toBe(true);
  });

  it('elegir no confirma: la fecha espera al árbitro', async () => {
    const postulacion = await localDb.postularse('par-urquiza', 'arb-nico', 'Disponible');

    await localDb.elegir('par-urquiza', postulacion.id);

    let partido = await localDb.getPartido('par-urquiza');
    let asignaciones = await localDb.listAsignaciones('arb-nico');
    expect(partido?.estado).toBe('asignado');
    expect(asignaciones[0]?.estado).toBe('pendiente');

    await localDb.confirmar('par-urquiza', 'arb-nico');

    partido = await localDb.getPartido('par-urquiza');
    asignaciones = await localDb.listAsignaciones('arb-nico');
    expect(partido?.estado).toBe('confirmado');
    expect(asignaciones[0]?.estado).toBe('confirmada');
  });

  it('descarta al resto de los postulantes al elegir', async () => {
    const postulaciones = await localDb.listPostulaciones('par-palermo');
    const primera = postulaciones[0];

    await localDb.elegir('par-palermo', primera.id);

    const despues = await localDb.listPostulaciones('par-palermo');
    const elegida = despues.find((p) => p.id === primera.id);
    const otras = despues.filter((p) => p.id !== primera.id);

    expect(elegida?.estado).toBe('elegido');
    expect(otras.every((p) => p.estado === 'descartado')).toBe(true);
  });

  it('no duplica postulaciones del mismo árbitro', async () => {
    await localDb.postularse('par-urquiza', 'arb-lu', 'Hola');
    await localDb.postularse('par-urquiza', 'arb-lu', 'Hola de nuevo');

    const mias = (await localDb.listPostulaciones('par-urquiza')).filter((p) => p.arbitroId === 'arb-lu');

    expect(mias).toHaveLength(1);
    expect(mias[0]?.mensaje).toBe('Hola de nuevo');
  });
});
