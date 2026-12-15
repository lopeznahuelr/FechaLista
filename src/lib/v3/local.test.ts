import { beforeEach, describe, expect, test } from 'vitest';

import { localV3 } from './local';
import { metricasArbitro } from './types';

describe('local (plataforma)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await localV3.reset();
  });

  test('arranca vacía (base limpia)', async () => {
    const jornadas = await localV3.listJornadas();
    const arbitros = await localV3.listArbitros();
    expect(jornadas).toHaveLength(0);
    expect(arbitros).toHaveLength(0);
  });

  test('recorre registro, aprobación, postulación, elección, confirmación, cierre y calificación', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Ciao Futsal',
      email: 'ciao@test.com',
      dni: '20111111',
      clave: 'secreto1',
      whatsapp: '',
    });
    const arbitro = await localV3.crearArbitro({
      nombre: 'Nico',
      apellido: 'Perez',
      whatsapp: '',
      email: 'nico@test.com',
      dni: '20222222',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      experiencia: 3,
      bio: '',
      disponibilidad: [],
      tarifa: null,
    });
    expect(arbitro.estado).toBe('pendiente');

    const jornada = await localV3.crearJornada({
      torneo: 'Ciao Futsal',
      organizador: org.nombre,
      organizadorContacto: '',
      organizadorId: org.id,
      fecha: '2026-12-20',
      hora: '20:00',
      zona: 'CABA',
      cancha: 'Cancha 2',
      modalidad: 'Fútbol 8',
      categoria: 'Mayores',
      cantidadPartidos: 2,
      duracionMin: 50,
      honorarioArbitro: 60000,
      comisionFechaLisa: 4000,
      urgencia: false,
      observaciones: '',
    });

    // Pendiente no puede postularse
    await expect(localV3.postularse(jornada.id, arbitro.id, 'Voy')).rejects.toThrow(/aprobado/);

    await localV3.cambiarEstadoArbitro(arbitro.id, 'aprobado');
    const postulacion = await localV3.postularse(jornada.id, arbitro.id, 'Voy');
    expect(postulacion.estado).toBe('pendiente');

    await localV3.elegir(jornada.id, postulacion.id);
    let jornadas = await localV3.listJornadas();
    let asignaciones = await localV3.listAsignaciones();
    expect(jornadas.find((j) => j.id === jornada.id)?.estado).toBe('asignada');
    expect(asignaciones.find((a) => a.jornadaId === jornada.id)?.estado).toBe('pendiente');

    await localV3.confirmar(jornada.id, arbitro.id);
    jornadas = await localV3.listJornadas();
    asignaciones = await localV3.listAsignaciones();
    expect(jornadas.find((j) => j.id === jornada.id)?.estado).toBe('confirmada');
    expect(asignaciones.find((a) => a.jornadaId === jornada.id)?.estado).toBe('confirmada');

    await localV3.cerrarJornada(jornada.id, 'realizada');
    await localV3.calificarOrganizador(jornada.id, 5, 'Todo en orden.', org.nombre);
    await localV3.calificarArbitro(jornada.id, arbitro.id, 4, 'Buen torneo.');

    const calificaciones = await localV3.listCalificaciones();
    expect(calificaciones).toHaveLength(2);

    const metricas = metricasArbitro(arbitro.id, await localV3.listAsignaciones(), calificaciones);
    expect(metricas.promedio).toBe(5);
    expect(metricas.realizadas).toBe(1);
  });

  test('un arbitro no puede postularse dos veces a la misma jornada', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Org',
      email: 'o@t.com',
      dni: '20333333',
      clave: 'secreto1',
      whatsapp: '',
    });
    const arbitro = await localV3.crearArbitro({
      nombre: 'A',
      apellido: 'B',
      whatsapp: '',
      email: 'a@t.com',
      dni: '20444444',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      experiencia: 1,
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    const jornada = await localV3.crearJornada({
      torneo: 'T',
      organizador: org.nombre,
      organizadorContacto: '',
      organizadorId: org.id,
      fecha: '2026-12-20',
      hora: '20:00',
      zona: 'CABA',
      cancha: 'C1',
      modalidad: 'Fútbol 5',
      categoria: 'Mayores',
      cantidadPartidos: 1,
      duracionMin: 50,
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
    });
    await localV3.postularse(jornada.id, arbitro.id, 'Primera');
    await localV3.postularse(jornada.id, arbitro.id, 'Segunda');
    const postulaciones = await localV3.listPostulaciones();
    expect(postulaciones.filter((p) => p.jornadaId === jornada.id && p.arbitroId === arbitro.id)).toHaveLength(1);
  });

  test('el email y el DNI son obligatorios y únicos', async () => {
    const base = {
      nombre: 'Ana',
      apellido: 'Prueba',
      whatsapp: '',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      experiencia: 1,
      bio: '',
      disponibilidad: [],
      tarifa: null,
    };

    await expect(localV3.crearArbitro({ ...base, email: '', dni: '20555555' })).rejects.toThrow(/email/);
    await expect(localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '' })).rejects.toThrow(/DNI/);

    await localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555' });
    await expect(localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20666666' })).rejects.toThrow(/email/);
    await expect(localV3.crearArbitro({ ...base, email: 'otra@t.com', dni: '20555555' })).rejects.toThrow(/DNI/);
  });
});
