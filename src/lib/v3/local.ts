import { ADMIN_INICIAL } from './config';
import {
  TORNEOS,
  generarCodigo,
  type AdministradorCuenta,
  type ArbitroV3,
  type AsignacionV3,
  type Calificacion,
  type EstadoArbitro,
  type Fijo,
  type Jornada,
  type NuevaJornada,
  type NuevoAdministrador,
  type NuevoArbitro,
  type NuevoOrganizador,
  type OrganizadorCuenta,
  type PostulacionV3,
  type ResultadoCierre,
  type SesionV3,
  type TorneoV3,
} from './types';

const DB_KEY = 'fechalista.v3.db.v1';
const SESSION_KEY = 'fechalista.v3.session.v1';

interface Db {
  administradores: AdministradorCuenta[];
  arbitros: ArbitroV3[];
  organizadores: OrganizadorCuenta[];
  jornadas: Jornada[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
  torneos: TorneoV3[];
}

type Cuenta = { tipo: 'administrador' | 'arbitro' | 'organizador'; id: string };

function nuevoId(prefijo: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 12);
  return `${prefijo}-${random}`;
}

function torneosIniciales(): TorneoV3[] {
  return TORNEOS.map((nombre, indice) => ({
    id: `torneo-inicial-${indice + 1}`,
    nombre,
    createdAt: new Date(0).toISOString(),
  }));
}

function administradoresIniciales(): AdministradorCuenta[] {
  return [
    {
      ...ADMIN_INICIAL,
      fotoUrl: '',
      estado: 'activo',
      createdAt: new Date().toISOString(),
    },
  ];
}

function dbVacia(): Db {
  return {
    administradores: administradoresIniciales(),
    arbitros: [],
    organizadores: [],
    jornadas: [],
    postulaciones: [],
    asignaciones: [],
    calificaciones: [],
    fijos: [],
    torneos: torneosIniciales(),
  };
}

function normalizarAdministrador(
  administrador: Partial<AdministradorCuenta> & { id: string; nombre: string },
): AdministradorCuenta {
  return {
    email: '',
    clave: '',
    fotoUrl: '',
    estado: 'activo',
    createdAt: new Date().toISOString(),
    ...administrador,
  } as AdministradorCuenta;
}

function normalizarArbitro(arbitro: Partial<ArbitroV3> & { id: string; nombre: string }): ArbitroV3 {
  return {
    apellido: '',
    whatsapp: '',
    email: '',
    dni: '',
    clave: arbitro.clave ?? '',
    zona: '',
    zonasCobertura: [],
    modalidades: [],
    categorias: [],
    experiencia: 0,
    bio: '',
    disponibilidad: [],
    tarifa: null,
    fotoUrl: '',
    estado: 'pendiente',
    createdAt: new Date().toISOString(),
    ...arbitro,
  } as ArbitroV3;
}

function normalizarOrganizador(
  organizador: Partial<OrganizadorCuenta> & { id: string; nombre: string },
): OrganizadorCuenta {
  return {
    email: '',
    dni: '',
    clave: '',
    whatsapp: '',
    fotoUrl: '',
    estado: 'pendiente',
    createdAt: new Date().toISOString(),
    ...organizador,
  } as OrganizadorCuenta;
}

function normalizarJornada(jornada: Jornada): Jornada {
  return { ...jornada, organizadorId: jornada.organizadorId ?? null };
}

function readDb(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const fresh = dbVacia();
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<Db>;
    const administradores = (parsed.administradores ?? []).map((a) =>
      normalizarAdministrador(a as AdministradorCuenta),
    );
    return {
      administradores: administradores.length ? administradores : administradoresIniciales(),
      arbitros: (parsed.arbitros ?? []).map((a) => normalizarArbitro(a as ArbitroV3)),
      organizadores: (parsed.organizadores ?? []).map((o) => normalizarOrganizador(o as OrganizadorCuenta)),
      jornadas: (parsed.jornadas ?? []).map((j) => normalizarJornada(j as Jornada)),
      postulaciones: parsed.postulaciones ?? [],
      asignaciones: parsed.asignaciones ?? [],
      calificaciones: parsed.calificaciones ?? [],
      fijos: parsed.fijos ?? [],
      torneos: parsed.torneos ?? torneosIniciales(),
    };
  } catch {
    return dbVacia();
  }
}

function writeDb(db: Db): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function leerSesion(): SesionV3 {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw)
      return {
        rol: null,
        adminId: null,
        adminNombre: '',
        arbitroId: null,
        organizadorId: null,
        ...(JSON.parse(raw) as Partial<SesionV3>),
      };
  } catch {
    /* ignore */
  }
  return { rol: null, adminId: null, adminNombre: '', arbitroId: null, organizadorId: null };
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

function validarEmailUnico(db: Db, email: string, excepto?: Cuenta): void {
  const normalizado = email.trim().toLowerCase();
  if (!normalizado) throw new Error('El email es obligatorio.');
  const repetido =
    db.administradores.some(
      (item) =>
        item.email.trim().toLowerCase() === normalizado &&
        !(excepto?.tipo === 'administrador' && item.id === excepto.id),
    ) ||
    db.arbitros.some(
      (item) =>
        item.email.trim().toLowerCase() === normalizado && !(excepto?.tipo === 'arbitro' && item.id === excepto.id),
    ) ||
    db.organizadores.some(
      (item) =>
        item.email.trim().toLowerCase() === normalizado && !(excepto?.tipo === 'organizador' && item.id === excepto.id),
    );
  if (repetido) throw new Error('Ya existe una cuenta con ese email.');
}

function validarDniUnico(db: Db, dni: string, excepto?: Cuenta): void {
  const normalizado = dni.trim();
  if (!normalizado) throw new Error('El DNI es obligatorio.');
  const repetido =
    db.arbitros.some(
      (item) => item.dni.trim() === normalizado && !(excepto?.tipo === 'arbitro' && item.id === excepto.id),
    ) ||
    db.organizadores.some(
      (item) => item.dni.trim() === normalizado && !(excepto?.tipo === 'organizador' && item.id === excepto.id),
    );
  if (repetido) throw new Error('Ya existe una cuenta con ese DNI.');
}

export const localV3 = {
  getSession(): SesionV3 {
    return leerSesion();
  },

  setSession(patch: Partial<SesionV3>): SesionV3 {
    return escribirSesion({ ...leerSesion(), ...patch });
  },

  async listAdministradores(): Promise<AdministradorCuenta[]> {
    return readDb().administradores;
  },

  async crearAdministrador(input: NuevoAdministrador): Promise<AdministradorCuenta> {
    const db = readDb();
    const nombre = input.nombre.trim();
    if (!nombre) throw new Error('El nombre es obligatorio.');
    const email = input.email.trim().toLowerCase();
    if (!email) throw new Error('El email es obligatorio.');
    if (!input.clave) throw new Error('La contraseña es obligatoria.');
    validarEmailUnico(db, email);
    const administrador: AdministradorCuenta = {
      id: nuevoId('adm'),
      nombre,
      email,
      clave: input.clave,
      fotoUrl: input.fotoUrl ?? '',
      estado: input.estado ?? 'activo',
      createdAt: new Date().toISOString(),
    };
    db.administradores.push(administrador);
    writeDb(db);
    return administrador;
  },

  async actualizarAdministrador(administradorId: string, patch: Partial<AdministradorCuenta>): Promise<void> {
    const db = readDb();
    const actual = db.administradores.find((administrador) => administrador.id === administradorId);
    if (!actual) throw new Error('El administrador no existe.');
    const nombre = patch.nombre !== undefined ? patch.nombre.trim() : actual.nombre;
    if (!nombre) throw new Error('El nombre es obligatorio.');
    const email = patch.email !== undefined ? patch.email.trim().toLowerCase() : actual.email;
    if (!email) throw new Error('El email es obligatorio.');
    const clave = patch.clave !== undefined ? patch.clave : actual.clave;
    if (!clave) throw new Error('La contraseña es obligatoria.');
    validarEmailUnico(db, email, { tipo: 'administrador', id: administradorId });
    if (patch.estado === 'suspendido' && actual.estado === 'activo') {
      const activos = db.administradores.filter((administrador) => administrador.estado === 'activo');
      if (activos.length <= 1) throw new Error('Tiene que quedar al menos un administrador activo.');
    }
    db.administradores = db.administradores.map((administrador) =>
      administrador.id === administradorId
        ? {
            ...administrador,
            ...patch,
            id: administrador.id,
            nombre,
            email,
            clave,
            fotoUrl: patch.fotoUrl !== undefined ? patch.fotoUrl : administrador.fotoUrl,
            estado: patch.estado ?? administrador.estado,
          }
        : administrador,
    );
    writeDb(db);
  },

  async listArbitros(): Promise<ArbitroV3[]> {
    return readDb().arbitros;
  },

  async crearArbitro(input: NuevoArbitro): Promise<ArbitroV3> {
    const db = readDb();
    const email = input.email.trim().toLowerCase();
    const dni = input.dni.trim();
    validarEmailUnico(db, email);
    validarDniUnico(db, dni);
    const arbitro: ArbitroV3 = {
      ...input,
      id: nuevoId('arb'),
      email,
      dni,
      clave: input.clave ?? '',
      fotoUrl: input.fotoUrl ?? '',
      estado: input.estado ?? 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.arbitros.push(arbitro);
    writeDb(db);
    return arbitro;
  },

  async actualizarArbitro(arbitroId: string, patch: Partial<ArbitroV3>): Promise<void> {
    const db = readDb();
    const actual = db.arbitros.find((arbitro) => arbitro.id === arbitroId);
    if (!actual) throw new Error('El árbitro no existe.');
    const email = patch.email !== undefined ? patch.email.trim().toLowerCase() : actual.email;
    const dni = patch.dni !== undefined ? patch.dni.trim() : actual.dni;
    validarEmailUnico(db, email, { tipo: 'arbitro', id: arbitroId });
    validarDniUnico(db, dni, { tipo: 'arbitro', id: arbitroId });
    db.arbitros = db.arbitros.map((arbitro) =>
      arbitro.id === arbitroId ? { ...arbitro, ...patch, id: arbitro.id, email, dni } : arbitro,
    );
    writeDb(db);
  },

  async cambiarEstadoArbitro(arbitroId: string, estado: EstadoArbitro): Promise<void> {
    await localV3.actualizarArbitro(arbitroId, { estado });
  },

  async listOrganizadores(): Promise<OrganizadorCuenta[]> {
    return readDb().organizadores;
  },

  async crearOrganizador(input: NuevoOrganizador): Promise<OrganizadorCuenta> {
    const db = readDb();
    const email = input.email.trim().toLowerCase();
    const dni = input.dni.trim();
    validarEmailUnico(db, email);
    validarDniUnico(db, dni);
    const organizador: OrganizadorCuenta = {
      id: nuevoId('org'),
      nombre: input.nombre.trim(),
      email,
      dni,
      clave: input.clave,
      whatsapp: input.whatsapp?.trim() ?? '',
      fotoUrl: input.fotoUrl ?? '',
      estado: input.estado ?? 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.organizadores.push(organizador);
    writeDb(db);
    return organizador;
  },

  async actualizarOrganizador(organizadorId: string, patch: Partial<OrganizadorCuenta>): Promise<void> {
    const db = readDb();
    const actual = db.organizadores.find((organizador) => organizador.id === organizadorId);
    if (!actual) throw new Error('La organización no existe.');
    const email = patch.email !== undefined ? patch.email.trim().toLowerCase() : actual.email;
    const dni = patch.dni !== undefined ? patch.dni.trim() : actual.dni;
    validarEmailUnico(db, email, { tipo: 'organizador', id: organizadorId });
    validarDniUnico(db, dni, { tipo: 'organizador', id: organizadorId });
    db.organizadores = db.organizadores.map((organizador) =>
      organizador.id === organizadorId ? { ...organizador, ...patch, id: organizador.id, email, dni } : organizador,
    );
    writeDb(db);
  },

  async cambiarEstadoOrganizador(organizadorId: string, estado: EstadoArbitro): Promise<void> {
    await localV3.actualizarOrganizador(organizadorId, { estado });
  },

  async listTorneos(): Promise<TorneoV3[]> {
    return [...readDb().torneos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  async crearTorneo(nombre: string): Promise<TorneoV3> {
    const limpio = nombre.trim();
    if (!limpio) throw new Error('El nombre del torneo es obligatorio.');
    const db = readDb();
    const repetido = db.torneos.some((torneo) => torneo.nombre.toLowerCase() === limpio.toLowerCase());
    if (repetido) throw new Error('Ya existe un torneo con ese nombre.');
    const torneo: TorneoV3 = {
      id: nuevoId('tor'),
      nombre: limpio,
      createdAt: new Date().toISOString(),
    };
    db.torneos.push(torneo);
    writeDb(db);
    return torneo;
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
      organizadorId: input.organizadorId ?? null,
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
    const arbitro = db.arbitros.find((a) => a.id === arbitroId);
    if (!arbitro) throw new Error('El árbitro no existe.');
    if (arbitro.estado !== 'aprobado') {
      throw new Error('Tu perfil tiene que estar aprobado para postularte.');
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
      receptorId: jornada.organizadorId ? `org:${jornada.organizadorId}` : `org:${jornada.torneo}`,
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
    localStorage.setItem(DB_KEY, JSON.stringify(dbVacia()));
    localStorage.removeItem(SESSION_KEY);
  },
};
