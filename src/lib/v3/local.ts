import { ADMIN_INICIAL } from './config';
import {
  CATEGORIAS,
  MAX_BIO_ARBITRO,
  TIPOS_TORNEO,
  TORNEOS,
  buscarTorneoDeJornada,
  direccionCompleta,
  edadDesde,
  generarCodigo,
  normalizarNombreTorneo,
  perteneceAOrganizacion,
  validarTorneoPublicacion,
  type AdministradorCuenta,
  type ArbitroV3,
  type AsignacionV3,
  type Calificacion,
  type CategoriaV3,
  type EstadoArbitro,
  type Fijo,
  type Jornada,
  type NuevaJornada,
  type NuevaSede,
  type NuevoAdministrador,
  type NuevoArbitro,
  type NuevoOrganizador,
  type OpcionCatalogo,
  type OrganizadorCuenta,
  type PartidoJornada,
  type PostulacionV3,
  type ResultadoCierre,
  type Sede,
  type SesionV3,
  type SolicitudTorneo,
  type TipoTorneoV3,
  type TorneoV3,
} from './types';

const DB_KEY = 'fechalista.v3.db.v1';
const SESSION_KEY = 'fechalista.v3.session.v1';

interface Db {
  administradores: AdministradorCuenta[];
  arbitros: ArbitroV3[];
  organizadores: OrganizadorCuenta[];
  jornadas: Jornada[];
  partidos: PartidoJornada[];
  sedes: Sede[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
  torneos: TorneoV3[];
  categorias: CategoriaV3[];
  tiposTorneo: TipoTorneoV3[];
  solicitudesTorneo: SolicitudTorneo[];
  migracionTorneosOrganizacion: boolean;
}

type Cuenta = { tipo: 'administrador' | 'arbitro' | 'organizador'; id: string };
type CampoCatalogo = 'torneos' | 'categorias' | 'tiposTorneo';

function nuevoId(prefijo: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 12);
  return `${prefijo}-${random}`;
}

function opcionesIniciales(prefijo: string, nombres: string[]): OpcionCatalogo[] {
  return nombres.map((nombre, indice) => ({
    id: `${prefijo}-inicial-${indice + 1}`,
    nombre,
    createdAt: new Date(0).toISOString(),
  }));
}

function torneosIniciales(): TorneoV3[] {
  return opcionesIniciales('torneo', TORNEOS).map((torneo) => ({
    ...torneo,
    organizadorId: null,
  }));
}

function normalizarTorneo(torneo: Partial<TorneoV3> & { id: string; nombre: string }): TorneoV3 {
  return {
    id: torneo.id,
    nombre: torneo.nombre,
    organizadorId: torneo.organizadorId ?? null,
    createdAt: torneo.createdAt ?? new Date().toISOString(),
  };
}

function categoriasIniciales(): CategoriaV3[] {
  return opcionesIniciales('categoria', CATEGORIAS);
}

function tiposTorneoIniciales(): TipoTorneoV3[] {
  return opcionesIniciales('tipo', TIPOS_TORNEO);
}

function crearOpcion(
  db: Db,
  campo: CampoCatalogo,
  prefijo: string,
  mensajeVacio: string,
  mensajeDuplicado: string,
  nombre: string,
): OpcionCatalogo {
  const limpio = nombre.trim();
  if (!limpio) throw new Error(mensajeVacio);
  const lista: OpcionCatalogo[] = db[campo];
  if (lista.some((item) => item.nombre.toLowerCase() === limpio.toLowerCase())) {
    throw new Error(mensajeDuplicado);
  }
  const item: OpcionCatalogo = {
    id: nuevoId(prefijo),
    nombre: limpio,
    createdAt: new Date().toISOString(),
  };
  lista.push(item);
  writeDb(db);
  return item;
}

function actualizarOpcion(
  db: Db,
  campo: CampoCatalogo,
  id: string,
  mensajeNoExiste: string,
  mensajeVacio: string,
  mensajeDuplicado: string,
  nombre: string,
): void {
  const lista: OpcionCatalogo[] = db[campo];
  const actual = lista.find((item) => item.id === id);
  if (!actual) throw new Error(mensajeNoExiste);
  const limpio = nombre.trim();
  if (!limpio) throw new Error(mensajeVacio);
  const repetida = lista.some((item) => item.id !== id && item.nombre.toLowerCase() === limpio.toLowerCase());
  if (repetida) throw new Error(mensajeDuplicado);
  actual.nombre = limpio;
  writeDb(db);
}

function eliminarOpcion(db: Db, campo: CampoCatalogo, id: string, mensajeNoExiste: string): void {
  const lista: OpcionCatalogo[] = db[campo];
  if (!lista.some((item) => item.id === id)) throw new Error(mensajeNoExiste);
  const filtrada = lista.filter((item) => item.id !== id);
  if (campo === 'torneos') db.torneos = filtrada as TorneoV3[];
  else if (campo === 'categorias') db.categorias = filtrada;
  else db.tiposTorneo = filtrada;
  writeDb(db);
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
    partidos: [],
    sedes: [],
    postulaciones: [],
    asignaciones: [],
    calificaciones: [],
    fijos: [],
    torneos: torneosIniciales(),
    categorias: categoriasIniciales(),
    tiposTorneo: tiposTorneoIniciales(),
    solicitudesTorneo: [],
    migracionTorneosOrganizacion: true,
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
    fechaNacimiento: '',
    haceCuantoArbitra: '',
    tituloArbitro: '',
    torneosTrabajados: '',
    partidosPorMes: '',
    movilidad: '',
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

function normalizarJornada(jornada: Partial<Jornada> & { id: string }): Jornada {
  const normalizada = {
    torneoId: null,
    torneo: '',
    organizadorId: null,
    fecha: '',
    hora: '',
    zona: '',
    cancha: '',
    modalidad: '',
    tipoTorneo: 'Libre',
    categoria: '',
    cantidadPartidos: 0,
    duracionMin: 0,
    sedeId: null,
    sedeNombre: '',
    direccion: '',
    honorarioArbitro: 0,
    comisionFechaLisa: 0,
    urgencia: false,
    observaciones: '',
    estado: 'publicada',
    motivoRechazo: '',
    createdAt: new Date().toISOString(),
    ...jornada,
  } as Jornada & { organizador?: unknown; organizadorContacto?: unknown; zona?: unknown };
  // Estos campos viejos ya no forman parte del modelo.
  delete normalizada.organizador;
  delete normalizada.organizadorContacto;
  delete normalizada.zona;
  return normalizada;
}

function normalizarSede(sede: Partial<Sede> & { id: string; nombre: string }): Sede {
  return {
    direccion: '',
    pais: '',
    provincia: '',
    localidad: '',
    createdAt: new Date().toISOString(),
    ...sede,
  } as Sede;
}

function normalizarPartido(partido: Partial<PartidoJornada> & { id: string; jornadaId: string }): PartidoJornada {
  return {
    orden: 1,
    hora: '09:00',
    modalidad: 'Fútbol 5',
    tipoTorneo: 'Libre',
    categoria: 'Libre',
    cancha: '',
    duracionMin: 50,
    ...partido,
  } as PartidoJornada;
}

function normalizarSolicitudTorneo(
  solicitud: Partial<SolicitudTorneo> & { id: string; torneoId: string; organizadorId: string },
): SolicitudTorneo {
  return {
    id: solicitud.id,
    torneoId: solicitud.torneoId,
    organizadorId: solicitud.organizadorId,
    estado: solicitud.estado ?? 'pendiente',
    createdAt: solicitud.createdAt ?? new Date().toISOString(),
  };
}

/**
 * Migración de bases locales anteriores a la asociación torneo ↔ organización:
 * completa `torneoId` por nombre normalizado y asocia los torneos existentes
 * cuando el nombre coincide con una cuenta aprobada o cuando todas sus
 * jornadas pertenecen a una misma cuenta aprobada. Se ejecuta una sola vez
 * para que el administrador pueda deshacer la asociación después.
 */
function migrarTorneosOrganizacion(db: Db): void {
  const aprobados = db.organizadores.filter((org) => org.estado === 'aprobado');
  for (const torneo of db.torneos) {
    if (torneo.organizadorId) continue;
    const clave = normalizarNombreTorneo(torneo.nombre);
    const porNombre = aprobados.filter((org) => normalizarNombreTorneo(org.nombre) === clave);
    if (porNombre.length === 1) {
      torneo.organizadorId = porNombre[0].id;
      continue;
    }
    const cuentas = new Set(
      db.jornadas
        .filter((jornada) => jornada.torneoId === torneo.id && jornada.organizadorId)
        .map((jornada) => jornada.organizadorId as string),
    );
    if (cuentas.size === 1) {
      const [cuenta] = [...cuentas];
      if (aprobados.some((org) => org.id === cuenta)) torneo.organizadorId = cuenta;
    }
  }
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
    const torneos = (parsed.torneos ?? torneosIniciales()).map((t) =>
      normalizarTorneo(t as TorneoV3 & { id: string; nombre: string }),
    );
    const sedes = (parsed.sedes ?? []).map((s) => normalizarSede(s as Sede));
    const jornadas = (parsed.jornadas ?? [])
      .map((j) => normalizarJornada(j as Jornada))
      .map((jornada) => {
        const sede = jornada.sedeId ? sedes.find((item) => item.id === jornada.sedeId) : null;
        const conSede = !jornada.sedeNombre && sede ? { ...jornada, sedeNombre: sede.nombre } : jornada;
        if (conSede.torneoId) return conSede;
        const clave = normalizarNombreTorneo(conSede.torneo);
        const torneo = torneos.find((item) => normalizarNombreTorneo(item.nombre) === clave);
        return torneo ? { ...conSede, torneoId: torneo.id } : conSede;
      });
    const db: Db = {
      administradores: administradores.length ? administradores : administradoresIniciales(),
      arbitros: (parsed.arbitros ?? []).map((a) => normalizarArbitro(a as ArbitroV3)),
      organizadores: (parsed.organizadores ?? []).map((o) => normalizarOrganizador(o as OrganizadorCuenta)),
      jornadas,
      partidos: (parsed.partidos ?? []).map((p) => normalizarPartido(p as PartidoJornada)),
      sedes,
      postulaciones: parsed.postulaciones ?? [],
      asignaciones: parsed.asignaciones ?? [],
      calificaciones: parsed.calificaciones ?? [],
      fijos: parsed.fijos ?? [],
      torneos,
      categorias: parsed.categorias ?? categoriasIniciales(),
      tiposTorneo: parsed.tiposTorneo ?? tiposTorneoIniciales(),
      solicitudesTorneo: (parsed.solicitudesTorneo ?? []).map((s) =>
        normalizarSolicitudTorneo(
          s as Partial<SolicitudTorneo> & { id: string; torneoId: string; organizadorId: string },
        ),
      ),
      migracionTorneosOrganizacion: parsed.migracionTorneosOrganizacion === true,
    };
    if (!db.migracionTorneosOrganizacion) {
      migrarTorneosOrganizacion(db);
      db.migracionTorneosOrganizacion = true;
      writeDb(db);
    }
    return db;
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
    const fechaNacimiento = input.fechaNacimiento.trim();
    if (!fechaNacimiento) throw new Error('La fecha de nacimiento es obligatoria.');
    const edad = edadDesde(fechaNacimiento);
    if (edad === null) throw new Error('La fecha de nacimiento no es válida.');
    if (edad < 18) throw new Error('Tenés que ser mayor de 18 años para registrarte como árbitro.');
    const movilidad = input.movilidad.trim();
    if (!movilidad) throw new Error('Indicá cómo te movés normalmente.');
    const bio = (input.bio ?? '').trim();
    if (bio.length > MAX_BIO_ARBITRO) {
      throw new Error('La biografía no puede superar los 500 caracteres.');
    }
    validarEmailUnico(db, email);
    validarDniUnico(db, dni);
    const arbitro: ArbitroV3 = {
      ...input,
      id: nuevoId('arb'),
      email,
      dni,
      fechaNacimiento,
      haceCuantoArbitra: (input.haceCuantoArbitra ?? '').trim(),
      tituloArbitro: (input.tituloArbitro ?? '').trim(),
      torneosTrabajados: (input.torneosTrabajados ?? '').trim(),
      partidosPorMes: (input.partidosPorMes ?? '').trim(),
      movilidad,
      bio,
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
    const cambios: Partial<ArbitroV3> = { ...patch };
    if (patch.fechaNacimiento !== undefined) {
      const fechaNacimiento = patch.fechaNacimiento.trim();
      if (!fechaNacimiento) throw new Error('La fecha de nacimiento es obligatoria.');
      const edad = edadDesde(fechaNacimiento);
      if (edad === null) throw new Error('La fecha de nacimiento no es válida.');
      if (edad < 18) throw new Error('Tenés que ser mayor de 18 años para registrarte como árbitro.');
      cambios.fechaNacimiento = fechaNacimiento;
    }
    if (patch.movilidad !== undefined) {
      const movilidad = patch.movilidad.trim();
      if (!movilidad) throw new Error('Indicá cómo te movés normalmente.');
      cambios.movilidad = movilidad;
    }
    if (patch.bio !== undefined) {
      const bio = patch.bio.trim();
      if (bio.length > MAX_BIO_ARBITRO) {
        throw new Error('La biografía no puede superar los 500 caracteres.');
      }
      cambios.bio = bio;
    }
    validarEmailUnico(db, email, { tipo: 'arbitro', id: arbitroId });
    validarDniUnico(db, dni, { tipo: 'arbitro', id: arbitroId });
    db.arbitros = db.arbitros.map((arbitro) =>
      arbitro.id === arbitroId ? { ...arbitro, ...cambios, id: arbitro.id, email, dni } : arbitro,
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
    const db = readDb();
    const limpio = nombre.trim();
    if (!limpio) throw new Error('El nombre del torneo es obligatorio.');
    if (db.torneos.some((item) => item.nombre.toLowerCase() === limpio.toLowerCase())) {
      throw new Error('Ya existe un torneo con ese nombre.');
    }
    const torneo: TorneoV3 = {
      id: nuevoId('tor'),
      nombre: limpio,
      organizadorId: null,
      createdAt: new Date().toISOString(),
    };
    db.torneos.push(torneo);
    writeDb(db);
    return torneo;
  },

  async actualizarTorneo(torneoId: string, nombre: string): Promise<void> {
    actualizarOpcion(
      readDb(),
      'torneos',
      torneoId,
      'El torneo no existe.',
      'El nombre del torneo es obligatorio.',
      'Ya existe un torneo con ese nombre.',
      nombre,
    );
  },

  async eliminarTorneo(torneoId: string): Promise<void> {
    const db = readDb();
    const actual = db.torneos.find((item) => item.id === torneoId);
    if (!actual) throw new Error('El torneo no existe.');
    if (actual.organizadorId) throw new Error('Desasociá el torneo antes de eliminarlo.');
    db.torneos = db.torneos.filter((item) => item.id !== torneoId);
    db.solicitudesTorneo = db.solicitudesTorneo.filter((item) => item.torneoId !== torneoId);
    writeDb(db);
  },

  async listSolicitudesTorneo(): Promise<SolicitudTorneo[]> {
    return [...readDb().solicitudesTorneo].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async solicitarAsociacionTorneo(torneoId: string, organizadorId: string): Promise<SolicitudTorneo> {
    const db = readDb();
    const torneo = db.torneos.find((item) => item.id === torneoId);
    if (!torneo) throw new Error('El torneo no existe.');
    const org = db.organizadores.find((item) => item.id === organizadorId);
    if (!org) throw new Error('La organización no existe.');
    if (org.estado !== 'aprobado') {
      throw new Error('Tu cuenta de organización tiene que estar aprobada para asociar torneos.');
    }
    if (torneo.organizadorId === org.id) throw new Error('El torneo ya está asociado a tu organización.');
    if (torneo.organizadorId) throw new Error('El torneo ya está asociado a otra organización.');
    if (
      db.solicitudesTorneo.some(
        (item) => item.torneoId === torneoId && item.organizadorId === org.id && item.estado === 'pendiente',
      )
    ) {
      throw new Error('Ya enviaste una solicitud para este torneo.');
    }
    const solicitud: SolicitudTorneo = {
      id: nuevoId('sol'),
      torneoId,
      organizadorId: org.id,
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    db.solicitudesTorneo.push(solicitud);
    writeDb(db);
    return solicitud;
  },

  async cancelarSolicitudTorneo(solicitudId: string, organizadorId: string): Promise<void> {
    const db = readDb();
    const solicitud = db.solicitudesTorneo.find((item) => item.id === solicitudId);
    if (!solicitud) throw new Error('La solicitud no existe.');
    if (solicitud.organizadorId !== organizadorId) {
      throw new Error('La solicitud no pertenece a tu organización.');
    }
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    db.solicitudesTorneo = db.solicitudesTorneo.filter((item) => item.id !== solicitudId);
    writeDb(db);
  },

  async aprobarSolicitudTorneo(solicitudId: string): Promise<void> {
    const db = readDb();
    const solicitud = db.solicitudesTorneo.find((item) => item.id === solicitudId);
    if (!solicitud) throw new Error('La solicitud no existe.');
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    const torneo = db.torneos.find((item) => item.id === solicitud.torneoId);
    if (!torneo) throw new Error('El torneo no existe.');
    const org = db.organizadores.find((item) => item.id === solicitud.organizadorId);
    if (!org || org.estado !== 'aprobado') throw new Error('La organización no está aprobada.');
    if (torneo.organizadorId && torneo.organizadorId !== org.id) {
      throw new Error('El torneo ya está asociado a otra organización.');
    }
    torneo.organizadorId = org.id;
    db.solicitudesTorneo = db.solicitudesTorneo.map((item) => {
      if (item.id === solicitudId) return { ...item, estado: 'aprobada' };
      if (item.torneoId === torneo.id && item.estado === 'pendiente') return { ...item, estado: 'rechazada' };
      return item;
    });
    writeDb(db);
  },

  async rechazarSolicitudTorneo(solicitudId: string): Promise<void> {
    const db = readDb();
    const solicitud = db.solicitudesTorneo.find((item) => item.id === solicitudId);
    if (!solicitud) throw new Error('La solicitud no existe.');
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    db.solicitudesTorneo = db.solicitudesTorneo.map((item) =>
      item.id === solicitudId ? { ...item, estado: 'rechazada' } : item,
    );
    writeDb(db);
  },

  async asociarTorneoPorEmail(torneoId: string, email: string): Promise<void> {
    const db = readDb();
    const torneo = db.torneos.find((item) => item.id === torneoId);
    if (!torneo) throw new Error('El torneo no existe.');
    const clave = email.trim().toLowerCase();
    if (!clave) throw new Error('El email de la organización es obligatorio.');
    const org = db.organizadores.find((item) => item.email.trim().toLowerCase() === clave);
    if (!org) throw new Error('No existe una cuenta de organización con ese email.');
    if (org.estado !== 'aprobado') throw new Error('La organización no está aprobada.');
    if (torneo.organizadorId === org.id) throw new Error('El torneo ya está asociado a esa organización.');
    if (torneo.organizadorId) throw new Error('El torneo ya está asociado a otra organización.');
    torneo.organizadorId = org.id;
    db.solicitudesTorneo = db.solicitudesTorneo.map((item) =>
      item.torneoId === torneo.id && item.estado === 'pendiente' ? { ...item, estado: 'rechazada' } : item,
    );
    writeDb(db);
  },

  async desasociarTorneo(torneoId: string, organizadorId?: string): Promise<void> {
    const db = readDb();
    const torneo = db.torneos.find((item) => item.id === torneoId);
    if (!torneo) throw new Error('El torneo no existe.');
    if (organizadorId) {
      if (torneo.organizadorId !== organizadorId) throw new Error('El torneo no está asociado a tu organización.');
    } else if (!torneo.organizadorId) {
      throw new Error('El torneo no está asociado a ninguna organización.');
    }
    torneo.organizadorId = null;
    writeDb(db);
  },

  async listCategorias(): Promise<CategoriaV3[]> {
    return [...readDb().categorias].sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  async crearCategoria(nombre: string): Promise<CategoriaV3> {
    return crearOpcion(
      readDb(),
      'categorias',
      'cat',
      'El nombre de la categoría es obligatorio.',
      'Ya existe una categoría con ese nombre.',
      nombre,
    );
  },

  async actualizarCategoria(categoriaId: string, nombre: string): Promise<void> {
    actualizarOpcion(
      readDb(),
      'categorias',
      categoriaId,
      'La categoría no existe.',
      'El nombre de la categoría es obligatorio.',
      'Ya existe una categoría con ese nombre.',
      nombre,
    );
  },

  async eliminarCategoria(categoriaId: string): Promise<void> {
    eliminarOpcion(readDb(), 'categorias', categoriaId, 'La categoría no existe.');
  },

  async listTiposTorneo(): Promise<TipoTorneoV3[]> {
    return [...readDb().tiposTorneo].sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  async crearTipoTorneo(nombre: string): Promise<TipoTorneoV3> {
    return crearOpcion(
      readDb(),
      'tiposTorneo',
      'tipo',
      'El nombre del tipo de torneo es obligatorio.',
      'Ya existe un tipo de torneo con ese nombre.',
      nombre,
    );
  },

  async actualizarTipoTorneo(tipoId: string, nombre: string): Promise<void> {
    actualizarOpcion(
      readDb(),
      'tiposTorneo',
      tipoId,
      'El tipo de torneo no existe.',
      'El nombre del tipo de torneo es obligatorio.',
      'Ya existe un tipo de torneo con ese nombre.',
      nombre,
    );
  },

  async eliminarTipoTorneo(tipoId: string): Promise<void> {
    eliminarOpcion(readDb(), 'tiposTorneo', tipoId, 'El tipo de torneo no existe.');
  },

  async listSedes(): Promise<Sede[]> {
    return [...readDb().sedes].sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  async crearSede(input: NuevaSede): Promise<Sede> {
    if (leerSesion().rol !== 'admin') {
      throw new Error('Solo un administrador puede cargar sedes en el catálogo.');
    }
    const nombre = input.nombre.trim();
    const direccion = input.direccion.trim();
    const pais = input.pais.trim();
    const provincia = input.provincia.trim();
    const localidad = input.localidad.trim();
    if (!nombre) throw new Error('El nombre de la sede es obligatorio.');
    if (!direccion) throw new Error('La dirección de la sede es obligatoria.');
    if (!pais || !provincia || !localidad) throw new Error('Completá país, provincia y localidad de la sede.');
    const db = readDb();
    if (db.sedes.some((sede) => sede.nombre.toLowerCase() === nombre.toLowerCase())) {
      throw new Error('Ya existe una sede con ese nombre.');
    }
    const sede: Sede = {
      id: nuevoId('sede'),
      nombre,
      direccion,
      pais,
      provincia,
      localidad,
      createdAt: new Date().toISOString(),
    };
    db.sedes.push(sede);
    writeDb(db);
    return sede;
  },

  async actualizarSede(sedeId: string, patch: Partial<Sede>): Promise<void> {
    const db = readDb();
    const actual = db.sedes.find((sede) => sede.id === sedeId);
    if (!actual) throw new Error('La sede no existe.');
    const nombre = patch.nombre !== undefined ? patch.nombre.trim() : actual.nombre;
    const direccion = patch.direccion !== undefined ? patch.direccion.trim() : actual.direccion;
    const pais = patch.pais !== undefined ? patch.pais.trim() : actual.pais;
    const provincia = patch.provincia !== undefined ? patch.provincia.trim() : actual.provincia;
    const localidad = patch.localidad !== undefined ? patch.localidad.trim() : actual.localidad;
    if (!nombre) throw new Error('El nombre de la sede es obligatorio.');
    if (!direccion) throw new Error('La dirección de la sede es obligatoria.');
    if (!pais || !provincia || !localidad) throw new Error('Completá país, provincia y localidad de la sede.');
    const repetida = db.sedes.some((sede) => sede.id !== sedeId && sede.nombre.toLowerCase() === nombre.toLowerCase());
    if (repetida) throw new Error('Ya existe una sede con ese nombre.');
    const actualizada: Sede = { ...actual, nombre, direccion, pais, provincia, localidad };
    db.sedes = db.sedes.map((sede) => (sede.id === sedeId ? actualizada : sede));
    // La dirección de una sede es la fuente de verdad para las jornadas.
    db.jornadas = db.jornadas.map((jornada) =>
      jornada.sedeId === sedeId
        ? { ...jornada, sedeNombre: actualizada.nombre, direccion: direccionCompleta(actualizada) }
        : jornada,
    );
    writeDb(db);
  },

  async listPartidos(): Promise<PartidoJornada[]> {
    return readDb().partidos;
  },

  async listJornadas(): Promise<Jornada[]> {
    return ordenarJornadas(readDb().jornadas);
  },

  async crearJornada(input: NuevaJornada): Promise<Jornada> {
    const db = readDb();
    const { partidos, ...datos } = input;
    const lista = partidos.filter((partido) => partido.hora.trim());
    if (!lista.length) throw new Error('La jornada necesita al menos un partido.');
    const sesion = leerSesion();
    const rol = sesion.rol === 'admin' ? 'admin' : sesion.rol === 'organizador' ? 'organizacion' : 'anonimo';
    const resultado = validarTorneoPublicacion({
      torneos: db.torneos,
      torneoId: input.torneoId,
      torneoNombre: input.torneo,
      rol,
      organizadorId: sesion.rol === 'organizador' ? sesion.organizadorId : null,
    });
    if (!resultado.ok) throw new Error(resultado.error ?? 'El torneo organizador no es válido.');
    const descripcion = [...lista].sort((a, b) => a.hora.localeCompare(b.hora))[0];
    const sede = datos.sedeId ? db.sedes.find((item) => item.id === datos.sedeId) : null;
    if (datos.sedeId && !sede) throw new Error('La sede elegida no existe.');
    const sedeNombre = sede ? sede.nombre : (datos.sedeNombre ?? '').trim();
    const direccion = sede ? direccionCompleta(sede) : (datos.direccion ?? '').trim();
    if (!sedeNombre) throw new Error('Indicá el nombre de la sede.');
    if (!direccion) throw new Error('Indicá la dirección de la sede.');
    let codigo = generarCodigo();
    while (db.jornadas.some((jornada) => jornada.codigo === codigo)) codigo = generarCodigo();
    const jornadaId = nuevoId('jor');
    const jornada: Jornada = {
      ...datos,
      id: jornadaId,
      codigo,
      torneoId: resultado.torneoId,
      torneo: resultado.torneoNombre,
      organizadorId: sesion.rol === 'organizador' ? sesion.organizadorId : null,
      sedeId: sede?.id ?? null,
      sedeNombre,
      direccion,
      hora: descripcion.hora,
      cancha: descripcion.cancha,
      modalidad: descripcion.modalidad,
      tipoTorneo: descripcion.tipoTorneo,
      categoria: descripcion.categoria,
      cantidadPartidos: lista.length,
      duracionMin: descripcion.duracionMin,
      estado: 'publicada',
      motivoRechazo: '',
      createdAt: new Date().toISOString(),
    };
    db.jornadas.push(jornada);
    db.partidos.push(
      ...lista.map((partido, indice) => ({
        ...partido,
        id: nuevoId('par'),
        jornadaId,
        orden: indice + 1,
        cancha: partido.cancha.trim(),
      })),
    );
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

  async rechazarJornada(jornadaId: string, motivo: string): Promise<void> {
    if (leerSesion().rol !== 'admin') {
      throw new Error('Solo un administrador puede rechazar jornadas.');
    }
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    if (['realizada', 'cancelada', 'rechazada'].includes(jornada.estado)) {
      throw new Error('La jornada ya está cerrada.');
    }
    jornada.estado = 'rechazada';
    jornada.motivoRechazo = motivo.trim();
    db.postulaciones = db.postulaciones.map((postulacion) =>
      postulacion.jornadaId === jornadaId ? { ...postulacion, estado: 'descartada' } : postulacion,
    );
    db.asignaciones = db.asignaciones.filter((asignacion) => asignacion.jornadaId !== jornadaId);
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

  async asignarArbitro(jornadaId: string, arbitroId: string): Promise<void> {
    if (leerSesion().rol !== 'admin') {
      throw new Error('Solo un administrador puede asignar árbitros.');
    }
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    if (jornada.estado !== 'publicada' && jornada.estado !== 'asignada') {
      throw new Error('La jornada ya está cerrada.');
    }
    const arbitro = db.arbitros.find((item) => item.id === arbitroId);
    if (!arbitro) throw new Error('El árbitro no existe.');
    if (arbitro.estado !== 'aprobado') {
      throw new Error('El árbitro tiene que estar aprobado para asignarlo.');
    }
    db.asignaciones = db.asignaciones.filter((item) => item.jornadaId !== jornadaId);
    db.asignaciones.push({
      id: nuevoId('asi'),
      jornadaId,
      arbitroId,
      estado: 'pendiente',
      createdAt: new Date().toISOString(),
    });
    db.postulaciones = db.postulaciones.map((postulacion) =>
      postulacion.jornadaId === jornadaId && postulacion.arbitroId === arbitroId
        ? { ...postulacion, estado: 'elegida' }
        : postulacion,
    );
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
    if (resultado === 'cancelada') {
      db.postulaciones = db.postulaciones.map((postulacion) =>
        postulacion.jornadaId === jornadaId ? { ...postulacion, estado: 'descartada' } : postulacion,
      );
    }
    jornada.estado = resultado === 'cancelada' ? 'cancelada' : 'realizada';
    writeDb(db);
  },

  async cancelarJornadaOrganizador(jornadaId: string): Promise<void> {
    const sesion = leerSesion();
    if (sesion.rol !== 'organizador' || !sesion.organizadorId) {
      throw new Error('Iniciá sesión como organización para cancelar la jornada.');
    }
    const db = readDb();
    const jornada = buscarJornada(db, jornadaId);
    const organizador = db.organizadores.find((item) => item.id === sesion.organizadorId);
    if (!organizador) throw new Error('La organización no existe.');
    if (!perteneceAOrganizacion(jornada, organizador, db.torneos)) {
      throw new Error('Solo la organización dueña puede cancelar esta jornada.');
    }
    if (['realizada', 'cancelada', 'rechazada'].includes(jornada.estado)) {
      throw new Error('La jornada ya está cerrada.');
    }
    jornada.estado = 'cancelada';
    db.asignaciones = db.asignaciones.map((asignacion) =>
      asignacion.jornadaId === jornadaId ? { ...asignacion, estado: 'cancelada' } : asignacion,
    );
    db.postulaciones = db.postulaciones.map((postulacion) =>
      postulacion.jornadaId === jornadaId ? { ...postulacion, estado: 'descartada' } : postulacion,
    );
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
    const torneo = buscarTorneoDeJornada(db.torneos, jornada);
    const organizadorId = torneo?.organizadorId ?? jornada.organizadorId ?? null;
    const organizador = organizadorId ? db.organizadores.find((item) => item.id === organizadorId) : undefined;
    db.calificaciones = db.calificaciones.filter(
      (item) => !(item.jornadaId === jornadaId && item.autorRol === 'organizador'),
    );
    db.calificaciones.push({
      id: nuevoId('cal'),
      jornadaId,
      autorRol: 'organizador',
      autorNombre: autorNombre.trim() || organizador?.nombre || jornada.torneo,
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
    const torneo = buscarTorneoDeJornada(db.torneos, jornada);
    const organizadorId = torneo?.organizadorId ?? jornada.organizadorId ?? null;
    db.calificaciones = db.calificaciones.filter(
      (item) => !(item.jornadaId === jornadaId && item.autorRol === 'arbitro'),
    );
    db.calificaciones.push({
      id: nuevoId('cal'),
      jornadaId,
      autorRol: 'arbitro',
      autorNombre: arbitro ? `${arbitro.nombre} ${arbitro.apellido}`.trim() : 'Árbitro',
      receptorRol: 'organizador',
      receptorId: organizadorId ? `org:${organizadorId}` : `org:${jornada.torneo}`,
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
