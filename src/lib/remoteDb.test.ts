import { beforeEach, describe, expect, it, vi } from 'vitest';

import { remoteDb } from '../lib/remoteDb';

type Row = Record<string, unknown>;
type Call = { kind: 'from' | 'rpc'; table?: string; payload?: unknown; args?: unknown };

const fake = vi.hoisted(() => {
  const calls: Call[] = [];
  const rows: Record<string, Row[]> = {
    arbitros_publicos: [
      {
        id: 'u-arb',
        nombre: 'Camila Duarte',
        zona: 'CABA',
        modalidades: ['Fútbol 5'],
        experiencia: 4,
        bio: 'Árbitra de futsal.',
      },
    ],
    partidos: [
      {
        id: 'p1',
        torneo: 'Liga Castrol',
        categoria: 'Mayores',
        modalidad: 'Fútbol 5',
        fecha: '2026-12-05',
        hora: '21:00:00',
        cancha: 'Panta Fútbol — Cancha 1',
        zona: 'Palermo, CABA',
        honorario: 32000,
        notas: null,
        organizador_nombre: 'La Organización',
        organizador_id: 'u-org',
        estado: 'publicado',
        created_at: '2026-11-30T00:00:00Z',
      },
    ],
    postulaciones: [
      {
        id: 'po1',
        partido_id: 'p1',
        arbitro_id: 'u-arb',
        mensaje: 'Disponible',
        estado: 'pendiente',
        created_at: '2026-11-30T00:00:00Z',
      },
    ],
    asignaciones: [
      {
        id: 'a1',
        partido_id: 'p1',
        arbitro_id: 'u-arb',
        estado: 'pendiente',
        created_at: '2026-11-30T00:00:00Z',
      },
    ],
    perfiles: [],
    usuarios_roles: [],
    perfiles_privados: [],
  };

  class Query {
    table: string;
    filters: [string, unknown][] = [];
    payload: Row | null = null;
    kind: 'select' | 'insert' | 'upsert' = 'select';

    constructor(table: string) {
      this.table = table;
    }

    select() {
      return this;
    }

    insert(payload: Row) {
      this.kind = 'insert';
      this.payload = payload;
      return this;
    }

    upsert(payload: Row) {
      this.kind = 'upsert';
      this.payload = payload;
      return this;
    }

    eq(column: string, value: unknown) {
      this.filters.push([column, value]);
      return this;
    }

    order() {
      return this;
    }

    private result(kind: 'many' | 'single' | 'maybe') {
      calls.push({ kind: 'from', table: this.table, payload: this.payload ?? undefined });

      if (this.kind === 'insert' || this.kind === 'upsert') {
        const inserted = { id: `new-${this.table}`, created_at: '2026-11-30T00:00:00Z', ...this.payload };
        if (kind === 'many') return { data: [inserted], error: null };
        return { data: inserted, error: null };
      }

      const found = (rows[this.table] ?? []).filter((row) =>
        this.filters.every(([column, value]) => row[column] === value),
      );
      if (kind === 'many') return { data: found, error: null };
      return { data: found[0] ?? null, error: null };
    }

    single() {
      return Promise.resolve(this.result('single'));
    }

    maybeSingle() {
      return Promise.resolve(this.result('maybe'));
    }

    then(resolve: (value: unknown) => unknown) {
      return Promise.resolve(this.result('many')).then(resolve);
    }
  }

  const client = {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: { session: { user: { id: 'u-arb' } } },
          error: null,
        }),
      signInAnonymously: () => Promise.resolve({ data: { user: { id: 'u-arb' } }, error: null }),
    },
    from: (table: string) => new Query(table),
    rpc: (name: string, args: unknown) => {
      calls.push({ kind: 'rpc', table: name, args });
      if (name === 'postularse') return Promise.resolve({ data: 'po1', error: null });
      if (name === 'elegir') return Promise.resolve({ data: 'a1', error: null });
      return Promise.resolve({ data: null, error: null });
    },
  };

  return { calls, rows, client };
});

vi.mock('../lib/supabase', () => ({ supabase: fake.client, isSupabaseConfigured: true }));

describe('remoteDb — adaptador Supabase', () => {
  beforeEach(() => {
    fake.calls.length = 0;
  });

  it('lee la red de árbitros sin exponer el teléfono', async () => {
    const arbitros = await remoteDb.listArbitros();

    expect(arbitros).toHaveLength(1);
    expect(arbitros[0]).toMatchObject({ id: 'u-arb', nombre: 'Camila Duarte', telefono: '' });
  });

  it('normaliza la hora de Postgres al formato HH:mm', async () => {
    const partidos = await remoteDb.listPartidos();

    expect(partidos[0]).toMatchObject({
      id: 'p1',
      hora: '21:00',
      organizadorId: 'u-org',
      estado: 'publicado',
    });
  });

  it('publica con el organizador anónimo como dueño', async () => {
    await remoteDb.crearPartido({
      torneo: 'Liga Castrol',
      categoria: 'Mayores',
      modalidad: 'Fútbol 5',
      fecha: '2026-12-05',
      hora: '21:00',
      cancha: 'Panta Fútbol',
      zona: 'Palermo',
      honorario: 32000,
      notas: '',
    });

    const insert = fake.calls.find((call) => call.kind === 'from' && call.table === 'partidos');
    expect(insert?.payload).toMatchObject({ organizador_id: 'u-arb', estado: 'publicado' });
  });

  it('postularse usa la RPC y devuelve la postulación guardada', async () => {
    const postulacion = await remoteDb.postularse('p1', 'u-arb', '  Disponible  ');

    const rpc = fake.calls.find((call) => call.kind === 'rpc' && call.table === 'postularse');
    expect(rpc?.args).toEqual({ p_partido: 'p1', p_mensaje: 'Disponible' });
    expect(postulacion).toMatchObject({ id: 'po1', partidoId: 'p1', estado: 'pendiente' });
  });

  it('elegir y confirmar pasan por las RPC del servidor', async () => {
    const asignacion = await remoteDb.elegir('p1', 'po1');
    expect(fake.calls.find((call) => call.table === 'elegir')?.args).toEqual({
      p_partido: 'p1',
      p_postulacion: 'po1',
    });
    expect(asignacion).toMatchObject({ id: 'a1', arbitroId: 'u-arb', estado: 'pendiente' });

    await remoteDb.confirmar('p1', 'u-arb');
    expect(fake.calls.find((call) => call.table === 'confirmar')?.args).toEqual({ p_partido: 'p1' });
  });

  it('crea el perfil público, el rol y el contacto privado en el mismo usuario', async () => {
    const arbitro = await remoteDb.crearArbitro({
      nombre: 'Nicolás Ferrer',
      zona: 'CABA',
      modalidades: ['Fútbol 5'],
      experiencia: 6,
      telefono: '+54 9 11 5555-0101',
      bio: 'Bio',
    });

    expect(arbitro.id).toBe('u-arb');
    const tablas = fake.calls.filter((call) => call.kind === 'from').map((call) => call.table);
    expect(tablas).toEqual(['perfiles', 'usuarios_roles', 'perfiles_privados']);
    expect(fake.calls[2]?.payload).toEqual({ id: 'u-arb', whatsapp: '+54 9 11 5555-0101' });
  });
});
