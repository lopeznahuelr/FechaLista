import { ARBITROS_DEMO, ORGANIZADOR_DEMO, PARTIDOS_DEMO } from './seed';
import type { Arbitro, Asignacion, Partido, Postulacion, Session } from './types';

const DB_KEY = 'fechalista.db.v1';
const SESSION_KEY = 'fechalista.session.v1';

interface Db {
  arbitros: Arbitro[];
  partidos: Partido[];
  postulaciones: Postulacion[];
  asignaciones: Asignacion[];
}

function id(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function seedDb(): Db {
  const now = Date.now();
  return {
    arbitros: [...ARBITROS_DEMO],
    partidos: [...PARTIDOS_DEMO],
    postulaciones: [
      {
        id: 'pos-cami',
        partidoId: 'par-palermo',
        arbitroId: 'arb-cami',
        mensaje: 'Disponible, vivo cerca de la cancha.',
        estado: 'pendiente',
        createdAt: new Date(now - 50 * 60_000).toISOString(),
      },
      {
        id: 'pos-mati',
        partidoId: 'par-palermo',
        arbitroId: 'arb-mati',
        mensaje: 'Puedo cubrirlo. Tengo experiencia en mayores.',
        estado: 'pendiente',
        createdAt: new Date(now - 25 * 60_000).toISOString(),
      },
      {
        id: 'pos-tomi',
        partidoId: 'par-urquiza',
        arbitroId: 'arb-tomi',
        mensaje: 'Me queda de paso, puedo estar 9:30.',
        estado: 'pendiente',
        createdAt: new Date(now - 90 * 60_000).toISOString(),
      },
    ],
    asignaciones: [],
  };
}

function readDb(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const fresh = seedDb();
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as Db;
  } catch {
    return seedDb();
  }
}

function writeDb(db: Db): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function readSession(): Session {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Session;
  } catch {
    /* ignore */
  }
  return { rol: null, arbitroId: null, organizador: ORGANIZADOR_DEMO };
}

function writeSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export const localDb = {
  getSession(): Session {
    return readSession();
  },

  setSession(patch: Partial<Session>): Session {
    const next = { ...readSession(), ...patch };
    writeSession(next);
    return next;
  },

  async listArbitros(): Promise<Arbitro[]> {
    return readDb().arbitros;
  },

  async getArbitro(arbitroId: string): Promise<Arbitro | null> {
    return readDb().arbitros.find((a) => a.id === arbitroId) ?? null;
  },

  async crearArbitro(input: Omit<Arbitro, 'id'>): Promise<Arbitro> {
    const db = readDb();
    const arbitro: Arbitro = { ...input, id: id('arb') };
    db.arbitros.push(arbitro);
    writeDb(db);
    return arbitro;
  },

  async listPartidos(): Promise<Partido[]> {
    return [...readDb().partidos].sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  },

  async getPartido(partidoId: string): Promise<Partido | null> {
    return readDb().partidos.find((p) => p.id === partidoId) ?? null;
  },

  async crearPartido(input: Omit<Partido, 'id' | 'estado' | 'createdAt' | 'organizador'>): Promise<Partido> {
    const db = readDb();
    const partido: Partido = {
      ...input,
      id: id('par'),
      organizador: readSession().organizador,
      estado: 'publicado',
      createdAt: new Date().toISOString(),
    };
    db.partidos.push(partido);
    writeDb(db);
    return partido;
  },

  async listPostulaciones(partidoId?: string): Promise<Postulacion[]> {
    const db = readDb();
    return partidoId ? db.postulaciones.filter((p) => p.partidoId === partidoId) : db.postulaciones;
  },

  async postularse(partidoId: string, arbitroId: string, mensaje: string): Promise<Postulacion> {
    const db = readDb();
    const existente = db.postulaciones.find((p) => p.partidoId === partidoId && p.arbitroId === arbitroId);
    if (existente) {
      existente.mensaje = mensaje.trim() || existente.mensaje;
      writeDb(db);
      return existente;
    }

    const postulacion: Postulacion = {
      id: id('pos'),
      partidoId,
      arbitroId,
      mensaje: mensaje.trim() || 'Disponible para el partido.',
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.postulaciones.push(postulacion);
    writeDb(db);
    return postulacion;
  },

  async elegir(partidoId: string, postulacionId: string): Promise<Asignacion> {
    const db = readDb();
    const postulacion = db.postulaciones.find((p) => p.id === postulacionId);
    if (!postulacion) throw new Error('La postulación no existe.');

    db.postulaciones = db.postulaciones.map((p) => {
      if (p.partidoId !== partidoId) return p;
      return { ...p, estado: p.id === postulacionId ? 'elegido' : 'descartado' };
    });

    db.asignaciones = db.asignaciones.filter((a) => a.partidoId !== partidoId);
    const asignacion: Asignacion = {
      id: id('asi'),
      partidoId,
      arbitroId: postulacion.arbitroId,
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.asignaciones.push(asignacion);

    db.partidos = db.partidos.map((p) => (p.id === partidoId ? { ...p, estado: 'asignado' } : p));

    writeDb(db);
    return asignacion;
  },

  async confirmar(partidoId: string, arbitroId: string): Promise<void> {
    const db = readDb();
    db.asignaciones = db.asignaciones.map((a) =>
      a.partidoId === partidoId && a.arbitroId === arbitroId ? { ...a, estado: 'confirmada' } : a,
    );
    db.partidos = db.partidos.map((p) => (p.id === partidoId ? { ...p, estado: 'confirmado' } : p));
    writeDb(db);
  },

  async listAsignaciones(arbitroId?: string): Promise<Asignacion[]> {
    const db = readDb();
    return arbitroId ? db.asignaciones.filter((a) => a.arbitroId === arbitroId) : db.asignaciones;
  },

  async reset(): Promise<void> {
    localStorage.setItem(DB_KEY, JSON.stringify(seedDb()));
  },
};
