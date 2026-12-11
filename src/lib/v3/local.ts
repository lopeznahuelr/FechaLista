import {
  ARBITROS_V3_DEMO,
  ASIGNACIONES_V3_DEMO,
  CALIFICACIONES_V3_DEMO,
  FIJOS_V3_DEMO,
  JORNADAS_V3_DEMO,
  POSTULACIONES_V3_DEMO,
} from './seed';
import {
  generarCodigo,
  type ArbitroV3,
  type AsignacionV3,
  type Calificacion,
  type EstadoArbitro,
  type Fijo,
  type Jornada,
  type NuevaJornada,
  type NuevoArbitro,
  type PostulacionV3,
  type ResultadoCierre,
  type SesionV3,
} from './types';

const DB_KEY = 'fechalista.v3.db.v1';
const SESSION_KEY = 'fechalista.v3.session.v1';

interface Db {
  arbitros: ArbitroV3[];
  jornadas: Jornada[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
}

function nuevoId(prefijo: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 12);
  return `${prefijo}-${random}`;
}

function clonar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

function seedDb(): Db {
  return {
    arbitros: clonar(ARBITROS_V3_DEMO),
    jornadas: clonar(JORNADAS_V3_DEMO),
    postulaciones: clonar(POSTULACIONES_V3_DEMO),
    asignaciones: clonar(ASIGNACIONES_V3_DEMO),
    calificaciones: clonar(CALIFICACIONES_V3_DEMO),
    fijos: clonar(FIJOS_V3_DEMO),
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
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      arbitros: parsed.arbitros ?? [],
      jornadas: parsed.jornadas ?? [],
      postulaciones: parsed.postulaciones ?? [],
      asignaciones: parsed.asignaciones ?? [],
      calificaciones: parsed.calificaciones ?? [],
      fijos: parsed.fijos ?? [],
    };
  } catch {
    return seedDb();
  }
}

function writeDb(db: Db): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function leerSesion(): SesionV3 {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return { adminNombre: '', arbitroId: null, rol: null, ...(JSON.parse(raw) as Partial<SesionV3>) };
  } catch {
    /* ignore */
  }
  return { rol: null, adminNombre: '', arbitroId: null };
}

function escribirSesion(sesion: SesionV3): SesionV3 {
  localStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
  return sesion;
}

function ordenarJornadas(jornadas: Jornada[]): Jornada[] {
  return [...jornadas].sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
}

function buscarJornada(db: Db, jornadaId: string): Jornada {
  const jornada = db.jornadas.find((item) => item.id === jornadaId);
  if (!jornada) throw new Error('La jornada no existe.');
  return jornada;
}

/**
 * Adaptador localStorage de la v3. Reproduce las mismas reglas que las RPC de
 * Supabase para que la demo funcione sin backend.
 */
export const localV3 = {
  getSession(): SesionV3 {
    return leerSesion();
  },

  setSession(patch: Partial<SesionV3>): SesionV3 {
    return escribirSesion({ ...leerSesion(), ...patch });
  },

  async listArbitros(): Promise<ArbitroV3[]> {
    return readDb().arbitros;
  },

  async crearArbitro(input: NuevoArbitro): Promise<ArbitroV3> {
    const db = readDb();
    const arbitro: ArbitroV3 = {
      ...input,
      id: nuevoId('arb'),
      estado: input.estado ?? 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.arbitros.push(arbitro);
    writeDb(db);
    return arbitro;
  },

  async actualizarArbitro(arbitroId: string, patch: Partial<ArbitroV3>): Promise<void> {
    const db = readDb();
    db.arbitros = db.arbitros.map((arbitro) =>
      arbitro.id === arbitroId ? { ...arbitro, ...patch, id: arbitro.id } : arbitro,
    );
    writeDb(db);
  },

  async cambiarEstadoArbitro(arbitroId: string, estado: EstadoArbitro): Promise<void> {
    await localV3.actualizarArbitro(arbitroId, { estado });
  },

  async listJornadas(): Promise<Jornada[]> {
    return ordenarJornadas(readDb().jornadas);
  },

  async crearJornada(input: NuevaJornada): Promise<Jornada> {
    const db = readDb();
    let codigo = generarCodigo();
    while (db.jornadas.some((jornada) => jornada.codigo === codigo)) codigo = generarCodigo();
    const jornada: Jornada = {
      ...input,
      id: nuevoId('jor'),
      codigo,
      estado: 'publicada',
      createdAt: new Date().toISOString(),
    };
    db.jornadas.push(jornada);
    writeDb(db);
    return jornada;
  },

  async actualizarJornada(jornadaId: string, patch: Partial<Jornada>): Promise<void> {
    const db = readDb();
    db.jornadas = db.jornadas.map((jornada) =>
      jornada.id === jornadaId ? { ...jornada, ...patch, id: jornada.id, codigo: jornada.codigo } : jornada,
    );
    writeDb(db);
  },

  async listPostulaciones(): Promise<PostulacionV3[]> {
    return readDb().postulaciones;
  },

  async postularse(jornadaId: string, arbitroId: string, mensaje: string): Promise<PostulacionV3> {
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    if (jornada.estado !== 'publicada' && jornada.estado !== 'asignada') {
      throw new Error('La jornada ya no recibe postulaciones.');
    }
    const existente = db.postulaciones.find(
      (postulacion) => postulacion.jornadaId === jornadaId && postulacion.arbitroId === arbitroId,
    );
    if (existente) {
      if (existente.estado === 'descartada') existente.estado = 'pendiente';
      existente.mensaje = mensaje.trim() || existente.mensaje;
      writeDb(db);
      return existente;
    }
    const postulacion: PostulacionV3 = {
      id: nuevoId('pos'),
      jornadaId,
      arbitroId,
      mensaje: mensaje.trim() || 'Disponible para la jornada.',
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.postulaciones.push(postulacion);
    writeDb(db);
    return postulacion;
  },

  async elegir(jornadaId: string, postulacionId: string): Promise<void> {
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    if (jornada.estado !== 'publicada' && jornada.estado !== 'asignada') {
      throw new Error('La jornada ya está cerrada.');
    }
    const postulacion = db.postulaciones.find((item) => item.id === postulacionId && item.jornadaId === jornadaId);
    if (!postulacion) throw new Error('La postulación no existe.');

    db.postulaciones = db.postulaciones.map((item) =>
      item.jornadaId === jornadaId ? { ...item, estado: item.id === postulacionId ? 'elegida' : 'descartada' } : item,
    );
    db.asignaciones = db.asignaciones.filter((item) => item.jornadaId !== jornadaId);
    db.asignaciones.push({
      id: nuevoId('asi'),
      jornadaId,
      arbitroId: postulacion.arbitroId,
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    });
    jornada.estado = 'asignada';
    writeDb(db);
  },

  async confirmar(jornadaId: string, arbitroId: string): Promise<void> {
    const db = readDb();
    const asignacion = db.asignaciones.find((item) => item.jornadaId === jornadaId);
    if (!asignacion) throw new Error('No hay una asignación para esa jornada.');
    if (asignacion.arbitroId !== arbitroId) throw new Error('Solo el árbitro elegido puede confirmar.');
    asignacion.estado = 'confirmada';
    buscarJornada(db, jornadaId).estado = 'confirmada';
    writeDb(db);
  },

  async cancelarAsignacion(jornadaId: string, arbitroId: string): Promise<void> {
    const db = readDb();
    const asignacion = db.asignaciones.find((item) => item.jornadaId === jornadaId);
    if (!asignacion || asignacion.arbitroId !== arbitroId) {
      throw new Error('Solo el árbitro elegido puede liberar la jornada.');
    }
    asignacion.estado = 'cancelada';
    db.postulaciones = db.postulaciones.map((item) =>
      item.jornadaId === jornadaId && item.arbitroId === arbitroId ? { ...item, estado: 'descartada' } : item,
    );
    buscarJornada(db, jornadaId).estado = 'publicada';
    writeDb(db);
  },

  async cerrarJornada(jornadaId: string, resultado: ResultadoCierre): Promise<void> {
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    db.asignaciones = db.asignaciones.map((asignacion) =>
      asignacion.jornadaId === jornadaId
        ? {
            ...asignacion,
            estado: resultado === 'realizada' ? 'realizada' : resultado === 'ausente' ? 'ausente' : 'cancelada',
          }
        : asignacion,
    );
    jornada.estado = resultado === 'cancelada' ? 'cancelada' : 'realizada';
    writeDb(db);
  },

  async listAsignaciones(): Promise<AsignacionV3[]> {
    return readDb().asignaciones;
  },

  async listCalificaciones(): Promise<Calificacion[]> {
    return readDb().calificaciones;
  },

  async calificarOrganizador(
    jornadaId: string,
    puntaje: number,
    comentario: string,
    autorNombre: string,
  ): Promise<void> {
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    const asignacion = db.asignaciones.find((item) => item.jornadaId === jornadaId);
    if (!asignacion) throw new Error('La jornada todavía no tiene árbitro asignado.');
    if (jornada.estado !== 'realizada' && jornada.estado !== 'cancelada') {
      throw new Error('Solo se puede calificar una jornada cerrada.');
    }
    db.calificaciones = db.calificaciones.filter(
      (item) => !(item.jornadaId === jornadaId && item.autorRol === 'organizador'),
    );
    db.calificaciones.push({
      id: nuevoId('cal'),
      jornadaId,
      autorRol: 'organizador',
      autorNombre: autorNombre.trim() || jornada.organizador,
      receptorRol: 'arbitro',
      receptorId: asignacion.arbitroId,
      puntaje,
      comentario: comentario.trim(),
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  async calificarArbitro(jornadaId: string, arbitroId: string, puntaje: number, comentario: string): Promise<void> {
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    const asignacion = db.asignaciones.find((item) => item.jornadaId === jornadaId && item.arbitroId === arbitroId);
    if (!asignacion) throw new Error('No participaste de esa jornada.');
    if (asignacion.estado !== 'realizada') throw new Error('Solo se puede calificar una jornada realizada.');
    const arbitro = db.arbitros.find((item) => item.id === arbitroId);
    db.calificaciones = db.calificaciones.filter(
      (item) => !(item.jornadaId === jornadaId && item.autorRol === 'arbitro'),
    );
    db.calificaciones.push({
      id: nuevoId('cal'),
      jornadaId,
      autorRol: 'arbitro',
      autorNombre: arbitro ? `${arbitro.nombre} ${arbitro.apellido}`.trim() : 'Árbitro',
      receptorRol: 'organizador',
      receptorId: `org:${jornada.torneo}`,
      puntaje,
      comentario: comentario.trim(),
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  async listFijos(): Promise<Fijo[]> {
    return readDb().fijos;
  },

  async alternarFijo(torneo: string, organizador: string, arbitroId: string, nota = ''): Promise<void> {
    const db = readDb();
    const existente = db.fijos.find((item) => item.torneo === torneo && item.arbitroId === arbitroId);
    if (existente) {
      db.fijos = db.fijos.filter((item) => item.id !== existente.id);
    } else {
      db.fijos.push({
        id: nuevoId('fijo'),
        torneo,
        organizador,
        arbitroId,
        nota: nota.trim(),
        createdAt: new Date().toISOString(),
      });
    }
    writeDb(db);
  },

  async reset(): Promise<void> {
    localStorage.setItem(DB_KEY, JSON.stringify(seedDb()));
    localStorage.removeItem(SESSION_KEY);
  },
};
