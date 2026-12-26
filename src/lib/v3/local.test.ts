import { beforeEach, describe, expect, test } from 'vitest';

import { localV3 } from './local';
import {
  jornadasDisponiblesParaArbitro,
  metricasArbitro,
  nombreSedeDeJornada,
  perteneceAOrganizacion,
  ubicacionDeJornada,
  type AsignacionV3,
  type Jornada,
  type PostulacionV3,
} from './types';

describe('local (plataforma)', () => {
  const sesionAdmin = {
    rol: 'admin' as const,
    adminId: 'admin-test',
    adminNombre: 'Admin',
    arbitroId: null,
    organizadorId: null,
  };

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
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '3 a 5 años',
      tituloArbitro: 'Sí',
      torneosTrabajados: 'Liga Castrol',
      partidosPorMes: '5 a 8',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
    });
    expect(arbitro.estado).toBe('pendiente');

    localV3.setSession(sesionAdmin);
    const sede = await localV3.crearSede({
      nombre: 'Ciao Futsal',
      direccion: 'Av. Rivadavia 1234',
      localidad: 'CABA',
      provincia: 'CABA',
      pais: 'Argentina',
    });
    const jornada = await localV3.crearJornada({
      torneo: 'Ciao Futsal',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-20',
      hora: '20:00',
      cancha: 'Cancha 2',
      modalidad: 'Fútbol 8',
      tipoTorneo: 'Libre',
      categoria: 'Mayores',
      cantidadPartidos: 2,
      duracionMin: 50,
      sedeId: sede.id,
      sedeNombre: '',
      direccion: '',
      honorarioArbitro: 60000,
      comisionFechaLisa: 4000,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 8',
          tipoTorneo: 'Libre',
          categoria: 'Mayores',
          cancha: 'Cancha 2',
          duracionMin: 50,
        },
        {
          orden: 2,
          hora: '21:00',
          modalidad: 'Fútbol 8',
          tipoTorneo: 'Libre',
          categoria: 'Mayores',
          cancha: 'Cancha 3',
          duracionMin: 50,
        },
      ],
    });
    expect(jornada.direccion).toBe('Av. Rivadavia 1234, CABA, CABA, Argentina');

    const partidos = await localV3.listPartidos();
    expect(partidos.filter((partido) => partido.jornadaId === jornada.id)).toHaveLength(2);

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

    const metricas = metricasArbitro(
      arbitro.id,
      await localV3.listAsignaciones(),
      calificaciones,
      await localV3.listJornadas(),
    );
    expect(metricas.promedio).toBe(5);
    expect(metricas.realizadas).toBe(1);
    expect(metricas.dineroGanado).toBe(60000);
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
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Transporte público',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    localV3.setSession(sesionAdmin);
    const sede = await localV3.crearSede({
      nombre: 'Club Test',
      direccion: 'Calle 1',
      localidad: 'Localidad',
      provincia: 'Provincia',
      pais: 'Argentina',
    });
    const jornada = await localV3.crearJornada({
      torneo: 'T',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-20',
      hora: '20:00',
      cancha: 'C1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Mayores',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: sede.id,
      sedeNombre: '',
      direccion: '',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Mayores',
          cancha: 'C1',
          duracionMin: 50,
        },
      ],
    });
    await localV3.postularse(jornada.id, arbitro.id, 'Primera');
    await localV3.postularse(jornada.id, arbitro.id, 'Segunda');
    const postulaciones = await localV3.listPostulaciones();
    expect(postulaciones.filter((p) => p.jornadaId === jornada.id && p.arbitroId === arbitro.id)).toHaveLength(1);
  });

  test('una sede guarda su dirección y una jornada puede tener varios partidos', async () => {
    const nuevaSede = {
      nombre: 'Complejo Sur',
      direccion: 'Av. Siempre Viva 742',
      localidad: 'Springfield',
      provincia: 'Buenos Aires',
      pais: 'Argentina',
    };
    await expect(localV3.crearSede(nuevaSede)).rejects.toThrow(/administrador/);
    localV3.setSession(sesionAdmin);
    const sede = await localV3.crearSede(nuevaSede);
    await expect(
      localV3.crearSede({
        nombre: 'Complejo Sur',
        direccion: 'Otra',
        localidad: 'Springfield',
        provincia: 'Buenos Aires',
        pais: 'Argentina',
      }),
    ).rejects.toThrow(/Ya existe/);
    await expect(
      localV3.crearSede({ nombre: 'Sin dirección', direccion: '', localidad: 'X', provincia: 'X', pais: 'X' }),
    ).rejects.toThrow(/dirección/);
    await expect(
      localV3.crearSede({ nombre: 'Sin localidad', direccion: 'Calle 1', localidad: '', provincia: 'X', pais: 'X' }),
    ).rejects.toThrow(/localidad/);

    const jornada = await localV3.crearJornada({
      torneo: 'Liga',
      torneoId: null,
      organizadorId: null,
      fecha: '2026-12-21',
      hora: '09:00',
      cancha: '',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: sede.id,
      sedeNombre: '',
      direccion: 'Dato viejo',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '09:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
        {
          orden: 2,
          hora: '10:00',
          modalidad: 'Fútbol 7',
          tipoTorneo: 'Mixto',
          categoria: 'Mayores',
          cancha: 'Cancha 2',
          duracionMin: 60,
        },
      ],
    });
    expect(jornada.direccion).toBe('Av. Siempre Viva 742, Springfield, Buenos Aires, Argentina');
    expect(jornada.cantidadPartidos).toBe(2);
    const partidos = (await localV3.listPartidos()).filter((p) => p.jornadaId === jornada.id);
    expect(partidos.map((p) => p.hora)).toEqual(['09:00', '10:00']);
    expect(partidos.find((p) => p.hora === '09:00')?.tipoTorneo).toBe('Libre');
    expect(partidos.find((p) => p.hora === '10:00')?.tipoTorneo).toBe('Mixto');
    expect(jornada.tipoTorneo).toBe('Libre');

    await localV3.actualizarSede(sede.id, { direccion: 'Nueva dirección 100', localidad: 'Otro pueblo' });
    const actualizada = (await localV3.listJornadas()).find((j) => j.id === jornada.id);
    expect(actualizada?.direccion).toBe('Nueva dirección 100, Otro pueblo, Buenos Aires, Argentina');
    expect(actualizada?.sedeNombre).toBe('Complejo Sur');
    const sedeActualizada = (await localV3.listSedes()).find((item) => item.id === sede.id)!;
    expect(nombreSedeDeJornada(actualizada!, sedeActualizada)).toBe('Complejo Sur');
    expect(ubicacionDeJornada(actualizada!, sedeActualizada)).toBe('Otro pueblo, Buenos Aires');
  });

  test('una sede efímera queda solo en la jornada y no se guarda en el catálogo', async () => {
    const jornada = await localV3.crearJornada({
      torneo: 'Liga Efímera',
      torneoId: null,
      organizadorId: null,
      fecha: '2026-12-22',
      hora: '20:00',
      cancha: 'Cancha 1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: 'Club Efímero',
      direccion: 'Av. Corrientes 1234, Villa Crespo, Capital Federal, Argentina',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
      ],
    });

    expect(jornada.sedeId).toBeNull();
    expect(jornada.sedeNombre).toBe('Club Efímero');
    expect(jornada.direccion).toBe('Av. Corrientes 1234, Villa Crespo, Capital Federal, Argentina');
    expect(await localV3.listSedes()).toHaveLength(0);
    expect(nombreSedeDeJornada(jornada)).toBe('Club Efímero');
    expect(ubicacionDeJornada(jornada)).toBe('Av. Corrientes 1234, Villa Crespo, Capital Federal, Argentina');

    await expect(
      localV3.crearJornada({
        torneo: 'Liga Efímera',
        torneoId: null,
        organizadorId: null,
        fecha: '2026-12-22',
        hora: '20:00',
        cancha: 'Cancha 1',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Libre',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: '',
        direccion: '',
        honorarioArbitro: 1000,
        comisionFechaLisa: 0,
        urgencia: false,
        observaciones: '',
        partidos: [
          {
            orden: 1,
            hora: '20:00',
            modalidad: 'Fútbol 5',
            tipoTorneo: 'Libre',
            categoria: 'Libre',
            cancha: 'Cancha 1',
            duracionMin: 50,
          },
        ],
      }),
    ).rejects.toThrow(/sede/i);
  });

  test('solo el admin rechaza una jornada, descarta postulaciones y elimina la asignación', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Org Rechazo',
      email: 'rechazo@t.com',
      dni: '27111222',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const arbitro = await localV3.crearArbitro({
      nombre: 'Ari',
      apellido: 'Rechazo',
      whatsapp: '',
      email: 'ari.rechazo@t.com',
      dni: '28111222',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    localV3.setSession({
      rol: 'organizador',
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: org.id,
    });
    const jornada = await localV3.crearJornada({
      torneo: 'Liga a Rechazar',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-23',
      hora: '20:00',
      cancha: 'Cancha 1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: 'Club Rechazo',
      direccion: 'Calle 1, CABA, CABA, Argentina',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
      ],
    });
    await localV3.postularse(jornada.id, arbitro.id, 'Voy');
    const postulacion = (await localV3.listPostulaciones()).find((p) => p.jornadaId === jornada.id)!;

    localV3.setSession(sesionAdmin);
    await localV3.elegir(jornada.id, postulacion.id);
    expect((await localV3.listAsignaciones()).some((a) => a.jornadaId === jornada.id)).toBe(true);

    localV3.setSession({
      rol: 'organizador',
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: org.id,
    });
    await expect(localV3.rechazarJornada(jornada.id, 'Duplicada')).rejects.toThrow(/administrador/);
    localV3.setSession({
      rol: 'arbitro',
      adminId: null,
      adminNombre: '',
      arbitroId: arbitro.id,
      organizadorId: null,
    });
    await expect(localV3.rechazarJornada(jornada.id, 'Duplicada')).rejects.toThrow(/administrador/);

    localV3.setSession(sesionAdmin);
    await localV3.rechazarJornada(jornada.id, '  Jornada duplicada  ');
    const rechazada = (await localV3.listJornadas()).find((j) => j.id === jornada.id)!;
    expect(rechazada.estado).toBe('rechazada');
    expect(rechazada.motivoRechazo).toBe('Jornada duplicada');
    expect((await localV3.listAsignaciones()).some((a) => a.jornadaId === jornada.id)).toBe(false);
    expect((await localV3.listPostulaciones()).find((p) => p.jornadaId === jornada.id)?.estado).toBe('descartada');
    expect(
      jornadasDisponiblesParaArbitro({
        jornadas: [rechazada],
        arbitroId: arbitro.id,
        postulaciones: [],
        asignaciones: [],
      }),
    ).toHaveLength(0);
    await expect(localV3.postularse(jornada.id, arbitro.id, 'Otra vez')).rejects.toThrow(/postulaciones/);
    await expect(localV3.rechazarJornada(jornada.id, 'Otra vez')).rejects.toThrow(/cerrada/);
  });

  test('el admin asigna un árbitro aprobado a mano y puede reasignarlo', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Org Manual',
      email: 'manual@t.com',
      dni: '27111333',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const aprobado = await localV3.crearArbitro({
      nombre: 'Ari',
      apellido: 'Aprobado',
      whatsapp: '',
      email: 'ari.aprobado@t.com',
      dni: '28111333',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    const otroAprobado = await localV3.crearArbitro({
      nombre: 'Nico',
      apellido: 'También',
      whatsapp: '',
      email: 'nico.tambien@t.com',
      dni: '28111444',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    const pendiente = await localV3.crearArbitro({
      nombre: 'Pepe',
      apellido: 'Pendiente',
      whatsapp: '',
      email: 'pepe.pendiente@t.com',
      dni: '28111555',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
    });
    const sesionOrg = {
      rol: 'organizador' as const,
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: org.id,
    };
    localV3.setSession(sesionOrg);
    const jornada = await localV3.crearJornada({
      torneo: 'Liga Manual',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-24',
      hora: '20:00',
      cancha: 'Cancha 1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: 'Club Manual',
      direccion: 'Calle 1, CABA, CABA, Argentina',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
      ],
    });

    await expect(localV3.asignarArbitro(jornada.id, aprobado.id)).rejects.toThrow(/administrador/);

    localV3.setSession(sesionAdmin);
    await expect(localV3.asignarArbitro(jornada.id, pendiente.id)).rejects.toThrow(/aprobado/);

    await localV3.asignarArbitro(jornada.id, aprobado.id);
    let asignacion = (await localV3.listAsignaciones()).find((a) => a.jornadaId === jornada.id)!;
    expect(asignacion.arbitroId).toBe(aprobado.id);
    expect(asignacion.estado).toBe('pendiente');
    expect((await localV3.listJornadas()).find((j) => j.id === jornada.id)?.estado).toBe('asignada');

    await localV3.asignarArbitro(jornada.id, otroAprobado.id);
    asignacion = (await localV3.listAsignaciones()).find((a) => a.jornadaId === jornada.id)!;
    expect(asignacion.arbitroId).toBe(otroAprobado.id);
    expect(asignacion.estado).toBe('pendiente');
    expect((await localV3.listAsignaciones()).filter((a) => a.jornadaId === jornada.id)).toHaveLength(1);
  });

  test('la organización cancela solo sus jornadas y se descartan postulaciones y asignación', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Org Dueña',
      email: 'duena@t.com',
      dni: '27111555',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const otraOrg = await localV3.crearOrganizador({
      nombre: 'Org Ajena',
      email: 'ajena@t.com',
      dni: '27111666',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const arbitro = await localV3.crearArbitro({
      nombre: 'Ari',
      apellido: 'Cancelación',
      whatsapp: '',
      email: 'ari.cancelacion@t.com',
      dni: '28111666',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    const sesionOrg = {
      rol: 'organizador' as const,
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: org.id,
    };
    localV3.setSession(sesionOrg);
    const jornada = await localV3.crearJornada({
      torneo: 'Liga Cancelable',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-25',
      hora: '20:00',
      cancha: 'Cancha 1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: 'Club Cancelable',
      direccion: 'Calle 1, CABA, CABA, Argentina',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
      ],
    });
    localV3.setSession({
      rol: 'arbitro',
      adminId: null,
      adminNombre: '',
      arbitroId: arbitro.id,
      organizadorId: null,
    });
    await localV3.postularse(jornada.id, arbitro.id, 'Voy');
    const postulacion = (await localV3.listPostulaciones()).find((p) => p.jornadaId === jornada.id)!;

    localV3.setSession(sesionAdmin);
    await localV3.elegir(jornada.id, postulacion.id);

    localV3.setSession({
      rol: 'organizador',
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: otraOrg.id,
    });
    await expect(localV3.cancelarJornadaOrganizador(jornada.id)).rejects.toThrow(/dueña/);

    localV3.setSession(sesionOrg);
    await localV3.cancelarJornadaOrganizador(jornada.id);
    expect((await localV3.listJornadas()).find((j) => j.id === jornada.id)?.estado).toBe('cancelada');
    expect((await localV3.listAsignaciones()).find((a) => a.jornadaId === jornada.id)?.estado).toBe('cancelada');
    expect((await localV3.listPostulaciones()).find((p) => p.id === postulacion.id)?.estado).toBe('descartada');
    await expect(localV3.cancelarJornadaOrganizador(jornada.id)).rejects.toThrow(/cerrada/);
  });

  test('cerrar una jornada como cancelada descarta las postulaciones', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Org Cierre',
      email: 'cierre@t.com',
      dni: '27111777',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const arbitro = await localV3.crearArbitro({
      nombre: 'Ari',
      apellido: 'Cierre',
      whatsapp: '',
      email: 'ari.cierre@t.com',
      dni: '28111777',
      clave: 'secreto1',
      zona: 'CABA',
      zonasCobertura: ['CABA'],
      modalidades: ['Fútbol 5'],
      categorias: ['Mayores'],
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Auto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
      estado: 'aprobado',
    });
    localV3.setSession({
      rol: 'organizador',
      adminId: null,
      adminNombre: '',
      arbitroId: null,
      organizadorId: org.id,
    });
    const jornada = await localV3.crearJornada({
      torneo: 'Liga Cierre',
      torneoId: null,
      organizadorId: org.id,
      fecha: '2026-12-26',
      hora: '20:00',
      cancha: 'Cancha 1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: 'Club Cierre',
      direccion: 'Calle 1, CABA, CABA, Argentina',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'Cancha 1',
          duracionMin: 50,
        },
      ],
    });
    localV3.setSession({
      rol: 'arbitro',
      adminId: null,
      adminNombre: '',
      arbitroId: arbitro.id,
      organizadorId: null,
    });
    await localV3.postularse(jornada.id, arbitro.id, 'Voy');
    localV3.setSession(sesionAdmin);
    await localV3.cerrarJornada(jornada.id, 'cancelada');
    expect((await localV3.listJornadas()).find((j) => j.id === jornada.id)?.estado).toBe('cancelada');
    expect((await localV3.listPostulaciones()).filter((p) => p.jornadaId === jornada.id).map((p) => p.estado)).toEqual([
      'descartada',
    ]);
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
      fechaNacimiento: '1990-05-10',
      haceCuantoArbitra: '',
      tituloArbitro: '',
      torneosTrabajados: '',
      partidosPorMes: '',
      movilidad: 'Moto',
      bio: '',
      disponibilidad: [],
      tarifa: null,
    };

    await expect(localV3.crearArbitro({ ...base, email: '', dni: '20555555' })).rejects.toThrow(/email/);
    await expect(localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '' })).rejects.toThrow(/DNI/);
    await expect(
      localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555', fechaNacimiento: '' }),
    ).rejects.toThrow(/nacimiento/);
    await expect(
      localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555', fechaNacimiento: '2012-01-01' }),
    ).rejects.toThrow(/18 años/);
    await expect(localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555', movilidad: '' })).rejects.toThrow(
      /movés/,
    );
    await expect(
      localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555', bio: 'x'.repeat(501) }),
    ).rejects.toThrow(/500/);

    await localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20555555' });
    await expect(localV3.crearArbitro({ ...base, email: 'ana@t.com', dni: '20666666' })).rejects.toThrow(/email/);
    await expect(localV3.crearArbitro({ ...base, email: 'otra@t.com', dni: '20555555' })).rejects.toThrow(/DNI/);
  });

  test('una organización actualiza sus propios datos de perfil', async () => {
    const org = await localV3.crearOrganizador({
      nombre: 'Liga Original',
      email: 'org@t.com',
      dni: '30111222',
      clave: 'secreto1',
      whatsapp: '',
    });
    await localV3.actualizarOrganizador(org.id, {
      nombre: 'Liga Renovada',
      email: 'nueva@t.com',
      dni: '30111223',
      whatsapp: '+54 9 11 5555 0000',
    });
    const actualizada = (await localV3.listOrganizadores()).find((item) => item.id === org.id);
    expect(actualizada?.nombre).toBe('Liga Renovada');
    expect(actualizada?.email).toBe('nueva@t.com');
    expect(actualizada?.dni).toBe('30111223');
    expect(actualizada?.whatsapp).toBe('+54 9 11 5555 0000');
  });

  test('el admin administra torneos, categorías y tipos de torneo del catálogo', async () => {
    expect((await localV3.listCategorias()).map((c) => c.nombre)).toContain('Sub-20');
    expect((await localV3.listTiposTorneo()).map((t) => t.nombre)).toEqual(['Femenino', 'Libre', 'Mixto', 'Senior']);
    expect((await localV3.listTorneos()).map((t) => t.nombre)).toContain('Ciao Futsal');

    const torneo = await localV3.crearTorneo('Liga Nueva');
    await localV3.actualizarTorneo(torneo.id, 'Liga Renovada');
    expect((await localV3.listTorneos()).some((t) => t.nombre === 'Liga Renovada')).toBe(true);
    await expect(localV3.crearTorneo('Liga Renovada')).rejects.toThrow(/Ya existe/);
    await localV3.eliminarTorneo(torneo.id);
    expect((await localV3.listTorneos()).some((t) => t.id === torneo.id)).toBe(false);

    const categoria = await localV3.crearCategoria('Sub-12');
    await localV3.actualizarCategoria(categoria.id, 'Sub-13');
    expect((await localV3.listCategorias()).some((c) => c.nombre === 'Sub-13')).toBe(true);
    await expect(localV3.crearCategoria('Sub-13')).rejects.toThrow(/Ya existe/);
    await localV3.eliminarCategoria(categoria.id);
    expect((await localV3.listCategorias()).some((c) => c.id === categoria.id)).toBe(false);

    const tipo = await localV3.crearTipoTorneo('Femenino Senior');
    await localV3.actualizarTipoTorneo(tipo.id, 'Senior Femenino');
    expect((await localV3.listTiposTorneo()).some((t) => t.nombre === 'Senior Femenino')).toBe(true);
    await expect(localV3.crearTipoTorneo('Senior Femenino')).rejects.toThrow(/Ya existe/);
    await localV3.eliminarTipoTorneo(tipo.id);
    expect((await localV3.listTiposTorneo()).some((t) => t.id === tipo.id)).toBe(false);
    await expect(localV3.crearTipoTorneo('   ')).rejects.toThrow(/obligatorio/);
  });

  test('las jornadas disponibles se filtran y se ordenan por fecha y hora', () => {
    const jornadaBase = (id: string, fecha: string, extra: Partial<Jornada> = {}): Jornada => ({
      id,
      codigo: `FL-${id}`,
      torneo: `Torneo ${id}`,
      torneoId: null,
      organizadorId: null,
      fecha,
      hora: '20:00',
      cancha: 'C1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: '',
      direccion: '',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      estado: 'publicada',
      motivoRechazo: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      ...extra,
    });

    const jornadas: Jornada[] = [
      jornadaBase('lejana', '2026-12-27', { hora: '09:00' }),
      jornadaBase('tarde', '2026-12-21', { hora: '21:00' }),
      jornadaBase('temprana', '2026-12-21', { hora: '09:00' }),
      jornadaBase('hoy', '2026-12-20', { hora: '21:00' }),
      jornadaBase('ayer', '2026-12-19'),
      jornadaBase('postulada', '2026-12-22'),
      jornadaBase('con-asignacion', '2026-12-24'),
      jornadaBase('ya-asignada', '2026-12-23', { estado: 'asignada' }),
      jornadaBase('realizada', '2026-12-25', { estado: 'realizada' }),
    ];
    const postulaciones: PostulacionV3[] = [
      {
        id: 'p1',
        jornadaId: 'postulada',
        arbitroId: 'a1',
        mensaje: '',
        estado: 'pendiente',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const asignaciones: AsignacionV3[] = [
      {
        id: 'as1',
        jornadaId: 'con-asignacion',
        arbitroId: 'a1',
        estado: 'pendiente',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'as2',
        jornadaId: 'temprana',
        arbitroId: 'a1',
        estado: 'cancelada',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    const disponibles = jornadasDisponiblesParaArbitro({
      jornadas,
      arbitroId: 'a1',
      postulaciones,
      asignaciones,
      hoy: new Date(2026, 11, 20, 12, 0, 0),
    });

    expect(disponibles.map((jornada) => jornada.id)).toEqual(['hoy', 'temprana', 'tarde', 'lejana']);
  });

  test('el dinero ganado suma solo las jornadas realizadas del árbitro', () => {
    const jornada = (id: string, honorarioArbitro: number, estado: Jornada['estado'] = 'realizada'): Jornada => ({
      id,
      codigo: `FL-${id}`,
      torneo: `Torneo ${id}`,
      torneoId: null,
      organizadorId: null,
      fecha: '2026-12-20',
      hora: '20:00',
      cancha: 'C1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: null,
      sedeNombre: '',
      direccion: '',
      honorarioArbitro,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      estado,
      motivoRechazo: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const asignacion = (
      id: string,
      jornadaId: string,
      estado: AsignacionV3['estado'],
      arbitroId = 'a1',
    ): AsignacionV3 => ({
      id,
      jornadaId,
      arbitroId,
      estado,
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    const metricas = metricasArbitro(
      'a1',
      [
        asignacion('as1', 'j1', 'realizada'),
        asignacion('as2', 'j2', 'realizada'),
        asignacion('as3', 'j3', 'ausente'),
        asignacion('as4', 'j4', 'cancelada'),
        asignacion('as5', 'j5', 'realizada', 'a2'),
        asignacion('as6', 'j6', 'pendiente'),
      ],
      [],
      [
        jornada('j1', 50000),
        jornada('j2', 35000),
        jornada('j3', 20000),
        jornada('j4', 10000, 'cancelada'),
        jornada('j5', 70000),
        jornada('j6', 15000, 'asignada'),
      ],
    );

    expect(metricas.realizadas).toBe(2);
    expect(metricas.dineroGanado).toBe(85000);
  });

  test('asocia torneos a cuentas aprobadas, bloquea a anónimos y mantiene el historial por asociación', async () => {
    const org1 = await localV3.crearOrganizador({
      nombre: 'Cuenta Uno',
      email: 'uno@t.com',
      dni: '31111222',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    const org2 = await localV3.crearOrganizador({
      nombre: 'Cuenta Dos',
      email: 'dos@t.com',
      dni: '31111223',
      clave: 'secreto1',
      whatsapp: '',
      estado: 'aprobado',
    });
    localV3.setSession(sesionAdmin);
    const sede = await localV3.crearSede({
      nombre: 'Sede Asociación',
      direccion: 'Calle 1',
      localidad: 'CABA',
      provincia: 'CABA',
      pais: 'Argentina',
    });
    const copa = (await localV3.listTorneos()).find((torneo) => torneo.nombre === 'Copa Amistad')!;
    expect(copa.organizadorId).toBeNull();

    const jornadaBase = (torneoId: string | null, torneo: string) => ({
      torneoId,
      torneo,
      organizadorId: null,
      fecha: '2026-12-22',
      hora: '20:00',
      cancha: 'C1',
      modalidad: 'Fútbol 5',
      tipoTorneo: 'Libre',
      categoria: 'Libre',
      cantidadPartidos: 1,
      duracionMin: 50,
      sedeId: sede.id,
      sedeNombre: '',
      direccion: '',
      honorarioArbitro: 1000,
      comisionFechaLisa: 0,
      urgencia: false,
      observaciones: '',
      partidos: [
        {
          orden: 1,
          hora: '20:00',
          modalidad: 'Fútbol 5',
          tipoTorneo: 'Libre',
          categoria: 'Libre',
          cancha: 'C1',
          duracionMin: 50,
        },
      ],
    });

    const sesionAnonima = { rol: null, adminId: null, adminNombre: '', arbitroId: null, organizadorId: null } as const;
    localV3.setSession(sesionAnonima);

    const solicitud = await localV3.solicitarAsociacionTorneo(copa.id, org1.id);
    expect(solicitud.estado).toBe('pendiente');
    // Una solicitud pendiente no bloquea la publicación anónima.
    const previa = await localV3.crearJornada(jornadaBase(copa.id, copa.nombre));
    expect(previa.torneoId).toBe(copa.id);
    expect(previa.organizadorId).toBeNull();

    await localV3.aprobarSolicitudTorneo(solicitud.id);
    expect((await localV3.listTorneos()).find((torneo) => torneo.id === copa.id)?.organizadorId).toBe(org1.id);

    // Ya asociado: anónimos y otras cuentas no pueden usarlo.
    await expect(localV3.crearJornada(jornadaBase(copa.id, copa.nombre))).rejects.toThrow(/Iniciá sesión/);
    await expect(localV3.crearJornada(jornadaBase(null, 'copa  amistad'))).rejects.toThrow(/Iniciá sesión/);
    localV3.setSession({ ...sesionAnonima, rol: 'organizador', organizadorId: org2.id });
    await expect(localV3.crearJornada(jornadaBase(copa.id, copa.nombre))).rejects.toThrow(/otra cuenta/);

    localV3.setSession({ ...sesionAnonima, rol: 'organizador', organizadorId: org1.id });
    const propia = await localV3.crearJornada(jornadaBase(copa.id, copa.nombre));
    expect(propia.organizadorId).toBe(org1.id);
    const temporal = await localV3.crearJornada(jornadaBase(null, 'Liga Temporal'));
    expect(temporal.torneoId).toBeNull();

    const historial = await localV3.listJornadas();
    const torneos = await localV3.listTorneos();
    expect(perteneceAOrganizacion(previa, org1, torneos)).toBe(true);
    expect(perteneceAOrganizacion(propia, org1, torneos)).toBe(true);
    expect(perteneceAOrganizacion(temporal, org1, torneos)).toBe(true);
    expect(historial.filter((jornada) => perteneceAOrganizacion(jornada, org1, torneos))).toHaveLength(3);
    expect(perteneceAOrganizacion(propia, org2, torneos)).toBe(false);

    // Desasociar desde la cuenta vuelve a habilitar la publicación anónima.
    await localV3.desasociarTorneo(copa.id, org1.id);
    localV3.setSession(sesionAnonima);
    const liberada = await localV3.crearJornada(jornadaBase(copa.id, copa.nombre));
    expect(liberada.torneoId).toBe(copa.id);

    // Solicitudes: cancelar y luego asociación manual del admin por email.
    const paraCancelar = await localV3.solicitarAsociacionTorneo(copa.id, org2.id);
    await localV3.cancelarSolicitudTorneo(paraCancelar.id, org2.id);
    expect((await localV3.listSolicitudesTorneo()).some((item) => item.id === paraCancelar.id)).toBe(false);

    const paraAprobar = await localV3.solicitarAsociacionTorneo(copa.id, org2.id);
    await localV3.asociarTorneoPorEmail(copa.id, org2.email);
    expect((await localV3.listTorneos()).find((torneo) => torneo.id === copa.id)?.organizadorId).toBe(org2.id);
    expect((await localV3.listSolicitudesTorneo()).find((item) => item.id === paraAprobar.id)?.estado).toBe(
      'rechazada',
    );
    await expect(localV3.asociarTorneoPorEmail(copa.id, org1.email)).rejects.toThrow(/otra organización/);
    await expect(localV3.solicitarAsociacionTorneo(copa.id, org1.id)).rejects.toThrow(/otra organización/);

    await localV3.desasociarTorneo(copa.id);
    expect((await localV3.listTorneos()).find((torneo) => torneo.id === copa.id)?.organizadorId).toBeNull();
  });
});
