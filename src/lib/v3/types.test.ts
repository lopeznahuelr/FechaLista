import { describe, expect, test } from 'vitest';

import {
  calificacionesRecibidasArbitro,
  formatearMesAnio,
  perteneceAOrganizacion,
  torneoDisponibleParaPublicar,
  validarTorneoPublicacion,
  type Calificacion,
  type TorneoV3,
} from './types';

const org = { id: 'org-1' };
const torneos: TorneoV3[] = [
  { id: 't-1', nombre: 'Copa Amistad', organizadorId: 'org-1', createdAt: '' },
  { id: 't-2', nombre: 'Liga Otra', organizadorId: 'org-2', createdAt: '' },
  { id: 't-3', nombre: 'Torneo Libre', organizadorId: null, createdAt: '' },
];

describe('perteneceAOrganizacion', () => {
  test('reconoce la cuenta que creó la jornada aunque el torneo sea temporal', () => {
    expect(perteneceAOrganizacion({ torneoId: null, torneo: 'Temporal', organizadorId: 'org-1' }, org, torneos)).toBe(
      true,
    );
    expect(perteneceAOrganizacion({ torneoId: null, torneo: 'Temporal', organizadorId: 'org-2' }, org, torneos)).toBe(
      false,
    );
  });

  test('incluye jornadas de torneos asociados, incluso publicadas sin cuenta', () => {
    expect(perteneceAOrganizacion({ torneoId: 't-1', torneo: 'Copa Amistad', organizadorId: null }, org, torneos)).toBe(
      true,
    );
    expect(perteneceAOrganizacion({ torneoId: 't-2', torneo: 'Liga Otra', organizadorId: null }, org, torneos)).toBe(
      false,
    );
  });

  test('resuelve jornadas viejas por nombre normalizado', () => {
    expect(perteneceAOrganizacion({ torneoId: null, torneo: 'copa amistad', organizadorId: null }, org, torneos)).toBe(
      true,
    );
    expect(perteneceAOrganizacion({ torneoId: null, torneo: 'Otro club', organizadorId: null }, org, torneos)).toBe(
      false,
    );
  });

  test('un torneo sin cuenta no pertenece a la organización salvo que ella haya creado la jornada', () => {
    expect(perteneceAOrganizacion({ torneoId: 't-3', torneo: 'Torneo Libre', organizadorId: null }, org, torneos)).toBe(
      false,
    );
    expect(
      perteneceAOrganizacion({ torneoId: 't-3', torneo: 'Torneo Libre', organizadorId: 'org-1' }, org, torneos),
    ).toBe(true);
  });
});

describe('publicación de torneos asociados', () => {
  test('un torneo asociado solo lo puede usar su cuenta o un admin', () => {
    const asociado = torneos[0];
    expect(torneoDisponibleParaPublicar(asociado, 'anonimo')).toBe(false);
    expect(torneoDisponibleParaPublicar(asociado, 'organizacion', 'org-1')).toBe(true);
    expect(torneoDisponibleParaPublicar(asociado, 'organizacion', 'org-2')).toBe(false);
    expect(torneoDisponibleParaPublicar(asociado, 'admin')).toBe(true);
    expect(torneoDisponibleParaPublicar(torneos[2], 'anonimo')).toBe(true);
  });

  test('bloquea a anónimos con un mensaje de login si el torneo tiene cuenta aprobada', () => {
    const resultado = validarTorneoPublicacion({
      torneos,
      torneoId: 't-1',
      torneoNombre: 'Copa Amistad',
      rol: 'anonimo',
    });
    expect(resultado.ok).toBe(false);
    expect(resultado.error).toMatch(/Iniciá sesión/);
  });

  test('bloquea el nombre temporal si coincide con un torneo asociado', () => {
    const resultado = validarTorneoPublicacion({
      torneos,
      torneoId: null,
      torneoNombre: '  copa  amistad ',
      rol: 'anonimo',
    });
    expect(resultado.ok).toBe(false);
    expect(resultado.error).toMatch(/Iniciá sesión/);
  });

  test('permite torneos sin cuenta y textos temporales nuevos sin asociarlos', () => {
    const libre = validarTorneoPublicacion({
      torneos,
      torneoId: 't-3',
      torneoNombre: 'Torneo Libre',
      rol: 'anonimo',
    });
    expect(libre).toMatchObject({ ok: true, torneoId: 't-3', torneoNombre: 'Torneo Libre' });
    expect(libre.torneo?.organizadorId).toBeNull();

    const temporal = validarTorneoPublicacion({
      torneos,
      torneoId: null,
      torneoNombre: 'Liga del barrio',
      rol: 'organizacion',
      organizadorId: 'org-1',
    });
    expect(temporal).toMatchObject({ ok: true, torneoId: null, torneoNombre: 'Liga del barrio' });
  });

  test('una organización puede usar su torneo asociado pero no el de otra', () => {
    const propio = validarTorneoPublicacion({
      torneos,
      torneoId: 't-1',
      torneoNombre: 'Copa Amistad',
      rol: 'organizacion',
      organizadorId: 'org-1',
    });
    expect(propio.ok).toBe(true);
    const ajeno = validarTorneoPublicacion({
      torneos,
      torneoId: 't-2',
      torneoNombre: 'Liga Otra',
      rol: 'organizacion',
      organizadorId: 'org-1',
    });
    expect(ajeno.ok).toBe(false);
    expect(ajeno.error).toMatch(/otra cuenta/);
  });

  test('el admin puede publicar con cualquier torneo', () => {
    const resultado = validarTorneoPublicacion({
      torneos,
      torneoId: 't-2',
      torneoNombre: 'Liga Otra',
      rol: 'admin',
    });
    expect(resultado).toMatchObject({ ok: true, torneoId: 't-2' });
  });
});

function calificacion(overrides: Partial<Calificacion>): Calificacion {
  return {
    id: 'cal-1',
    jornadaId: 'j-1',
    autorRol: 'organizador',
    autorNombre: 'Organización',
    receptorRol: 'arbitro',
    receptorId: 'arb-1',
    puntaje: 5,
    comentario: 'Muy bien',
    createdAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  };
}

describe('calificacionesRecibidasArbitro', () => {
  test('trae solo las recibidas por el árbitro y las ordena de la más reciente a la más antigua', () => {
    const lista = [
      calificacion({ id: 'vieja', createdAt: '2026-12-18T10:00:00.000Z', comentario: 'Vieja' }),
      calificacion({ id: 'ajena', receptorId: 'arb-2', comentario: 'Ajena' }),
      calificacion({ id: 'propia', autorRol: 'arbitro', receptorRol: 'organizador', receptorId: 'org:1' }),
      calificacion({ id: 'nueva', createdAt: '2026-12-21T10:00:00.000Z', comentario: 'Nueva' }),
    ];

    expect(calificacionesRecibidasArbitro('arb-1', lista).map((item) => item.id)).toEqual(['nueva', 'vieja']);
  });

  test('devuelve una lista vacía si el árbitro no tiene calificaciones', () => {
    expect(calificacionesRecibidasArbitro('arb-1', [])).toEqual([]);
  });
});

describe('formatearMesAnio', () => {
  test('muestra solo mes y año en texto, sin día ni hora', () => {
    expect(formatearMesAnio('2026-12-17T14:35:00.000Z')).toBe('Diciembre de 2026');
    expect(formatearMesAnio('2026-01-03')).toBe('Enero de 2026');
  });

  test('devuelve el valor original si la fecha no es válida', () => {
    expect(formatearMesAnio('')).toBe('');
    expect(formatearMesAnio('texto')).toBe('texto');
  });
});
