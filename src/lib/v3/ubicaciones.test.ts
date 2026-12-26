import { describe, expect, test } from 'vitest';

import {
  PAISES,
  PROVINCIAS_ARGENTINA,
  esArgentina,
  normalizarProvincia,
  normalizarProvinciaArgentina,
} from './ubicaciones';

describe('ubicaciones', () => {
  test('ofrece países generales con Argentina incluida', () => {
    expect(PAISES).toContain('Argentina');
    expect(PAISES).toContain('Brasil');
    expect(PAISES).toContain('España');
    expect(PAISES).toContain('Estados Unidos');
    expect(PAISES.length).toBeGreaterThan(100);
  });

  test('incluye todas las provincias argentinas y Capital Federal', () => {
    expect(PROVINCIAS_ARGENTINA).toHaveLength(24);
    expect(PROVINCIAS_ARGENTINA).toContain('Capital Federal');
    expect(PROVINCIAS_ARGENTINA).toContain('Buenos Aires');
    expect(PROVINCIAS_ARGENTINA).toContain('Tierra del Fuego, Antártida e Islas del Atlántico Sur');
    expect(PROVINCIAS_ARGENTINA).toContain('Tucumán');
  });

  test('normaliza alias de Capital Federal solo para Argentina', () => {
    expect(esArgentina('Argentina')).toBe(true);
    expect(esArgentina('argentina')).toBe(true);
    expect(esArgentina('Chile')).toBe(false);
    expect(normalizarProvinciaArgentina('CABA')).toBe('Capital Federal');
    expect(normalizarProvinciaArgentina('Ciudad Autónoma de Buenos Aires')).toBe('Capital Federal');
    expect(normalizarProvincia('Argentina', 'caba')).toBe('Capital Federal');
    expect(normalizarProvincia('Chile', '  Región Metropolitana  ')).toBe('Región Metropolitana');
  });
});
