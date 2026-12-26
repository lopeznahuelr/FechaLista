import { supabase } from '../supabase';

import { localV3 } from './local';
import type {
  AdministradorCuenta,
  ArbitroV3,
  AsignacionV3,
  Calificacion,
  CategoriaV3,
  EstadoArbitro,
  Fijo,
  Jornada,
  NuevaJornada,
  NuevaSede,
  NuevoAdministrador,
  NuevoArbitro,
  NuevoOrganizador,
  OrganizadorCuenta,
  PartidoJornada,
  PostulacionV3,
  ResultadoCierre,
  Sede,
  SesionV3,
  SolicitudTorneo,
  TipoTorneoV3,
  TorneoV3,
} from './types';
import { MAX_BIO_ARBITRO, direccionCompleta, generarCodigo, validarTorneoPublicacion } from './types';

/**
 * Adaptador Supabase de la plataforma.
 *
 * Las tablas `v3_*` son las tablas productivas del sistema. La escritura de
 * perfiles pasa por la API REST con la anon key; las operaciones de negocio
 * (postular, elegir, confirmar, cerrar y calificar) usan RPC.
 */

interface AdministradorRow {
  id: string;
  nombre: string;
  email: string;
  clave: string;
  foto_url?: string | null;
  estado: AdministradorCuenta['estado'];
  created_at: string;
}

interface ArbitroRow {
  id: string;
  nombre: string;
  apellido: string | null;
  whatsapp: string | null;
  email: string | null;
  dni: string | null;
  clave?: string | null;
  zona: string | null;
  zonas_cobertura: string[] | null;
  modalidades: string[] | null;
  categorias: string[] | null;
  fecha_nacimiento?: string | null;
  hace_cuanto_arbitra?: string | null;
  titulo_arbitro?: string | null;
  torneos_trabajados?: string | null;
  partidos_por_mes?: string | null;
  movilidad?: string | null;
  bio: string | null;
  disponibilidad: string[] | null;
  tarifa: number | null;
  foto_url?: string | null;
  estado: EstadoArbitro;
  created_at: string;
}

interface JornadaRow {
  id: string;
  codigo: string;
  torneo: string;
  torneo_id?: string | null;
  organizador_id?: string | null;
  fecha: string;
  hora: string;
  cancha: string;
  modalidad: string;
  tipo_torneo?: string | null;
  categoria: string;
  cantidad_partidos: number;
  duracion_min: number;
  sede_id?: string | null;
  sede_nombre?: string | null;
  direccion?: string | null;
  honorario_arbitro: number;
  comision_fechalista: number;
  urgencia: boolean;
  observaciones: string | null;
  estado: Jornada['estado'];
  motivo_rechazo?: string | null;
  created_at: string;
}

interface OrganizadorRow {
  id: string;
  nombre: string;
  email: string;
  dni: string | null;
  clave: string;
  whatsapp: string | null;
  foto_url?: string | null;
  estado: EstadoArbitro | null;
  created_at: string;
}

interface PostulacionRow {
  id: string;
  jornada_id: string;
  arbitro_id: string;
  mensaje: string | null;
  estado: PostulacionV3['estado'];
  created_at: string;
}

interface AsignacionRow {
  id: string;
  jornada_id: string;
  arbitro_id: string;
  estado: AsignacionV3['estado'];
  created_at: string;
}

interface CalificacionRow {
  id: string;
  jornada_id: string;
  autor_rol: Calificacion['autorRol'];
  autor_nombre: string | null;
  receptor_rol: Calificacion['receptorRol'];
  receptor_id: string;
  puntaje: number;
  comentario: string | null;
  created_at: string;
}

interface FijoRow {
  id: string;
  torneo: string;
  organizador: string | null;
  arbitro_id: string;
  nota: string | null;
  created_at: string;
}

interface TorneoRow {
  id: string;
  nombre: string;
  organizador_id?: string | null;
  created_at: string;
}

interface SolicitudTorneoRow {
  id: string;
  torneo_id: string;
  organizador_id: string;
  estado: SolicitudTorneo['estado'];
  created_at: string;
}

interface SedeRow {
  id: string;
  nombre: string;
  direccion: string;
  pais?: string | null;
  provincia?: string | null;
  localidad?: string | null;
  created_at: string;
}

interface PartidoRow {
  id: string;
  jornada_id: string;
  orden: number;
  hora: string;
  modalidad: string;
  tipo_torneo?: string | null;
  categoria: string;
  cancha: string;
  duracion_min: number;
}

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

function check(error: { message: string } | null, contexto: string): void {
  if (error) throw new Error(`${contexto}: ${error.message}`);
}

function checkEscritura(error: { code?: string; message: string } | null, contexto: string): void {
  if (!error) return;
  if (error.code === '23505') throw new Error('Ya existe una cuenta con ese email o DNI.');
  throw new Error(`${contexto}: ${error.message}`);
}

function mapAdministrador(row: AdministradorRow): AdministradorCuenta {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    clave: row.clave,
    fotoUrl: row.foto_url ?? '',
    estado: row.estado,
    createdAt: row.created_at,
  };
}

async function emailLibre(
  email: string,
  excepto?: { tabla: 'administradores' | 'organizadores' | 'arbitros'; id?: string },
): Promise<void> {
  const normalizado = email.trim().toLowerCase();
  if (!normalizado) throw new Error('El email es obligatorio.');
  const consultar = (tabla: 'administradores' | 'organizadores' | 'arbitros') => {
    const nombreTabla =
      tabla === 'administradores'
        ? 'v3_administradores'
        : tabla === 'organizadores'
          ? 'v3_organizadores'
          : 'v3_arbitros';
    let consulta = client().from(nombreTabla).select('id').eq('email', normalizado).limit(1);
    if (excepto?.tabla === tabla && excepto.id) consulta = consulta.neq('id', excepto.id);
    return consulta;
  };
  const resultados = await Promise.all([
    consultar('administradores'),
    consultar('organizadores'),
    consultar('arbitros'),
  ]);
  for (const resultado of resultados) check(resultado.error, 'No se pudo verificar el email');
  if (resultados.some((resultado) => (resultado.data ?? []).length > 0)) {
    throw new Error('Ya existe una cuenta con ese email.');
  }
}

function mapArbitro(row: ArbitroRow): ArbitroV3 {
  return {
    id: row.id,
    nombre: row.nombre,
    apellido: row.apellido ?? '',
    whatsapp: row.whatsapp ?? '',
    email: row.email ?? '',
    dni: row.dni ?? '',
    clave: row.clave ?? '',
    zona: row.zona ?? '',
    zonasCobertura: row.zonas_cobertura ?? [],
    modalidades: row.modalidades ?? [],
    categorias: row.categorias ?? [],
    fechaNacimiento: row.fecha_nacimiento?.slice(0, 10) ?? '',
    haceCuantoArbitra: row.hace_cuanto_arbitra ?? '',
    tituloArbitro: row.titulo_arbitro ?? '',
    torneosTrabajados: row.torneos_trabajados ?? '',
    partidosPorMes: row.partidos_por_mes ?? '',
    movilidad: row.movilidad ?? '',
    bio: row.bio ?? '',
    disponibilidad: row.disponibilidad ?? [],
    tarifa: row.tarifa,
    fotoUrl: row.foto_url ?? '',
    estado: row.estado,
    createdAt: row.created_at,
  };
}

function mapJornada(row: JornadaRow): Jornada {
  return {
    id: row.id,
    codigo: row.codigo,
    torneoId: row.torneo_id ?? null,
    torneo: row.torneo,
    organizadorId: row.organizador_id ?? null,
    fecha: row.fecha,
    hora: row.hora.slice(0, 5),
    cancha: row.cancha,
    modalidad: row.modalidad,
    tipoTorneo: row.tipo_torneo ?? 'Libre',
    categoria: row.categoria,
    cantidadPartidos: row.cantidad_partidos,
    duracionMin: row.duracion_min,
    sedeId: row.sede_id ?? null,
    sedeNombre: row.sede_nombre ?? '',
    direccion: row.direccion ?? '',
    honorarioArbitro: row.honorario_arbitro,
    comisionFechaLisa: row.comision_fechalista,
    urgencia: row.urgencia,
    observaciones: row.observaciones ?? '',
    estado: row.estado,
    motivoRechazo: row.motivo_rechazo ?? '',
    createdAt: row.created_at,
  };
}

function mapOrganizador(row: OrganizadorRow): OrganizadorCuenta {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    dni: row.dni ?? '',
    clave: row.clave,
    whatsapp: row.whatsapp ?? '',
    fotoUrl: row.foto_url ?? '',
    estado: row.estado ?? 'pendiente',
    createdAt: row.created_at,
  };
}

function mapPostulacion(row: PostulacionRow): PostulacionV3 {
  return {
    id: row.id,
    jornadaId: row.jornada_id,
    arbitroId: row.arbitro_id,
    mensaje: row.mensaje ?? '',
    estado: row.estado,
    createdAt: row.created_at,
  };
}

function mapAsignacion(row: AsignacionRow): AsignacionV3 {
  return {
    id: row.id,
    jornadaId: row.jornada_id,
    arbitroId: row.arbitro_id,
    estado: row.estado,
    createdAt: row.created_at,
  };
}

function mapCalificacion(row: CalificacionRow): Calificacion {
  return {
    id: row.id,
    jornadaId: row.jornada_id,
    autorRol: row.autor_rol,
    autorNombre: row.autor_nombre ?? '',
    receptorRol: row.receptor_rol,
    receptorId: row.receptor_id,
    puntaje: row.puntaje,
    comentario: row.comentario ?? '',
    createdAt: row.created_at,
  };
}

function mapFijo(row: FijoRow): Fijo {
  return {
    id: row.id,
    torneo: row.torneo,
    organizador: row.organizador ?? '',
    arbitroId: row.arbitro_id,
    nota: row.nota ?? '',
    createdAt: row.created_at,
  };
}

function mapTorneo(row: TorneoRow): TorneoV3 {
  return {
    id: row.id,
    nombre: row.nombre,
    organizadorId: row.organizador_id ?? null,
    createdAt: row.created_at,
  };
}

function mapSolicitudTorneo(row: SolicitudTorneoRow): SolicitudTorneo {
  return {
    id: row.id,
    torneoId: row.torneo_id,
    organizadorId: row.organizador_id,
    estado: row.estado,
    createdAt: row.created_at,
  };
}

type TablaCatalogo = 'v3_torneos' | 'v3_categorias' | 'v3_tipos_torneo';

async function listarCatalogoRemoto(tabla: TablaCatalogo, contexto: string): Promise<TorneoV3[]> {
  const { data, error } = await client().from(tabla).select('*').order('nombre');
  check(error, contexto);
  return ((data ?? []) as TorneoRow[]).map(mapTorneo);
}

async function crearOpcionRemota(
  tabla: TablaCatalogo,
  nombre: string,
  mensajeVacio: string,
  mensajeDuplicado: string,
  contexto: string,
): Promise<TorneoV3> {
  const limpio = nombre.trim();
  if (!limpio) throw new Error(mensajeVacio);
  const { data, error } = await client().from(tabla).insert({ nombre: limpio }).select('*').single();
  if (error) {
    if (error.code === '23505') throw new Error(mensajeDuplicado);
    check(error, contexto);
  }
  return mapTorneo(data as TorneoRow);
}

async function actualizarOpcionRemota(
  tabla: TablaCatalogo,
  id: string,
  nombre: string,
  mensajeVacio: string,
  mensajeDuplicado: string,
  contexto: string,
): Promise<void> {
  const limpio = nombre.trim();
  if (!limpio) throw new Error(mensajeVacio);
  const { error } = await client().from(tabla).update({ nombre: limpio }).eq('id', id);
  if (error) {
    if (error.code === '23505') throw new Error(mensajeDuplicado);
    check(error, contexto);
  }
}

async function eliminarOpcionRemota(tabla: TablaCatalogo, id: string, contexto: string): Promise<void> {
  const { error } = await client().from(tabla).delete().eq('id', id);
  check(error, contexto);
}

function mapSede(row: SedeRow): Sede {
  return {
    id: row.id,
    nombre: row.nombre,
    direccion: row.direccion,
    pais: row.pais ?? '',
    provincia: row.provincia ?? '',
    localidad: row.localidad ?? '',
    createdAt: row.created_at,
  };
}

function mapPartido(row: PartidoRow): PartidoJornada {
  return {
    id: row.id,
    jornadaId: row.jornada_id,
    orden: row.orden,
    hora: row.hora.slice(0, 5),
    modalidad: row.modalidad,
    tipoTorneo: row.tipo_torneo ?? 'Libre',
    categoria: row.categoria,
    cancha: row.cancha,
    duracionMin: row.duracion_min,
  };
}

export const remoteV3 = {
  getSession(): SesionV3 {
    return { rol: null, adminId: null, adminNombre: '', arbitroId: null, organizadorId: null };
  },

  setSession(_patch: Partial<SesionV3>): SesionV3 {
    throw new Error('La sesión se guarda en el dispositivo.');
  },

  async listAdministradores(): Promise<AdministradorCuenta[]> {
    const { data, error } = await client().from('v3_administradores').select('*').order('created_at');
    check(error, 'No se pudieron leer los administradores');
    return ((data ?? []) as AdministradorRow[]).map(mapAdministrador);
  },

  async crearAdministrador(input: NuevoAdministrador): Promise<AdministradorCuenta> {
    const nombre = input.nombre.trim();
    if (!nombre) throw new Error('El nombre es obligatorio.');
    if (!input.clave) throw new Error('La contraseña es obligatoria.');
    await emailLibre(input.email);
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const { data, error } = await client()
      .from('v3_administradores')
      .insert({
        id,
        nombre,
        email: input.email.trim().toLowerCase(),
        clave: input.clave,
        ...(input.fotoUrl ? { foto_url: input.fotoUrl } : {}),
        ...(input.estado ? { estado: input.estado } : {}),
      })
      .select('*')
      .single();
    checkEscritura(error, 'No se pudo crear el administrador');
    return mapAdministrador(data as AdministradorRow);
  },

  async actualizarAdministrador(administradorId: string, patch: Partial<AdministradorCuenta>): Promise<void> {
    const cambios: Record<string, unknown> = {};
    if (patch.nombre !== undefined) {
      const nombre = patch.nombre.trim();
      if (!nombre) throw new Error('El nombre es obligatorio.');
      cambios.nombre = nombre;
    }
    if (patch.email !== undefined) {
      await emailLibre(patch.email, { tabla: 'administradores', id: administradorId });
      cambios.email = patch.email.trim().toLowerCase();
    }
    if (patch.clave !== undefined) {
      if (!patch.clave) throw new Error('La contraseña es obligatoria.');
      cambios.clave = patch.clave;
    }
    if (patch.fotoUrl !== undefined) cambios.foto_url = patch.fotoUrl || null;
    if (patch.estado !== undefined) cambios.estado = patch.estado;
    const { error } = await client().from('v3_administradores').update(cambios).eq('id', administradorId);
    checkEscritura(error, 'No se pudo actualizar el administrador');
  },

  async listArbitros(): Promise<ArbitroV3[]> {
    const { data, error } = await client().from('v3_arbitros').select('*').order('nombre');
    check(error, 'No se pudo leer la red de árbitros');
    return ((data ?? []) as ArbitroRow[]).map(mapArbitro);
  },

  async crearArbitro(input: NuevoArbitro): Promise<ArbitroV3> {
    const bio = (input.bio ?? '').trim();
    if (bio.length > MAX_BIO_ARBITRO) {
      throw new Error('La biografía no puede superar los 500 caracteres.');
    }
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const { data, error } = await client()
      .from('v3_arbitros')
      .insert({
        id,
        nombre: input.nombre,
        apellido: input.apellido,
        whatsapp: input.whatsapp || null,
        email: input.email.trim().toLowerCase(),
        dni: input.dni.trim(),
        clave: input.clave || null,
        zona: input.zona,
        zonas_cobertura: input.zonasCobertura,
        modalidades: input.modalidades,
        categorias: input.categorias,
        fecha_nacimiento: input.fechaNacimiento || null,
        hace_cuanto_arbitra: input.haceCuantoArbitra || null,
        titulo_arbitro: input.tituloArbitro || null,
        torneos_trabajados: input.torneosTrabajados || null,
        partidos_por_mes: input.partidosPorMes || null,
        movilidad: input.movilidad || null,
        bio: bio || null,
        disponibilidad: input.disponibilidad,
        tarifa: input.tarifa,
        ...(input.fotoUrl ? { foto_url: input.fotoUrl } : {}),
        ...(input.estado ? { estado: input.estado } : {}),
      })
      .select('*')
      .single();
    checkEscritura(error, 'No se pudo crear el perfil del árbitro');
    return mapArbitro(data as ArbitroRow);
  },

  async actualizarArbitro(arbitroId: string, patch: Partial<ArbitroV3>): Promise<void> {
    const cambios: Record<string, unknown> = {};
    if (patch.nombre !== undefined) cambios.nombre = patch.nombre;
    if (patch.apellido !== undefined) cambios.apellido = patch.apellido;
    if (patch.whatsapp !== undefined) cambios.whatsapp = patch.whatsapp || null;
    if (patch.email !== undefined) cambios.email = patch.email.trim().toLowerCase();
    if (patch.dni !== undefined) cambios.dni = patch.dni.trim();
    if (patch.clave !== undefined) cambios.clave = patch.clave || null;
    if (patch.zona !== undefined) cambios.zona = patch.zona;
    if (patch.zonasCobertura !== undefined) cambios.zonas_cobertura = patch.zonasCobertura;
    if (patch.modalidades !== undefined) cambios.modalidades = patch.modalidades;
    if (patch.categorias !== undefined) cambios.categorias = patch.categorias;
    if (patch.fechaNacimiento !== undefined) cambios.fecha_nacimiento = patch.fechaNacimiento || null;
    if (patch.haceCuantoArbitra !== undefined) cambios.hace_cuanto_arbitra = patch.haceCuantoArbitra || null;
    if (patch.tituloArbitro !== undefined) cambios.titulo_arbitro = patch.tituloArbitro || null;
    if (patch.torneosTrabajados !== undefined) cambios.torneos_trabajados = patch.torneosTrabajados || null;
    if (patch.partidosPorMes !== undefined) cambios.partidos_por_mes = patch.partidosPorMes || null;
    if (patch.movilidad !== undefined) cambios.movilidad = patch.movilidad || null;
    if (patch.bio !== undefined) {
      const bio = patch.bio.trim();
      if (bio.length > MAX_BIO_ARBITRO) {
        throw new Error('La biografía no puede superar los 500 caracteres.');
      }
      cambios.bio = bio || null;
    }
    if (patch.disponibilidad !== undefined) cambios.disponibilidad = patch.disponibilidad;
    if (patch.tarifa !== undefined) cambios.tarifa = patch.tarifa;
    if (patch.fotoUrl !== undefined) cambios.foto_url = patch.fotoUrl || null;
    if (patch.estado !== undefined) cambios.estado = patch.estado;
    const { error } = await client().from('v3_arbitros').update(cambios).eq('id', arbitroId);
    checkEscritura(error, 'No se pudo actualizar el perfil del árbitro');
  },

  async cambiarEstadoArbitro(arbitroId: string, estado: EstadoArbitro): Promise<void> {
    await remoteV3.actualizarArbitro(arbitroId, { estado });
  },

  async listSedes(): Promise<Sede[]> {
    const { data, error } = await client().from('v3_sedes').select('*').order('nombre');
    check(error, 'No se pudieron leer las sedes');
    return ((data ?? []) as SedeRow[]).map(mapSede);
  },

  async crearSede(input: NuevaSede): Promise<Sede> {
    if (localV3.getSession().rol !== 'admin') {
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
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const { data, error } = await client()
      .from('v3_sedes')
      .insert({ id, nombre, direccion, pais, provincia, localidad })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new Error('Ya existe una sede con ese nombre.');
      check(error, 'No se pudo crear la sede');
    }
    return mapSede(data as SedeRow);
  },

  async actualizarSede(sedeId: string, patch: Partial<Sede>): Promise<void> {
    const { data: actualData, error: errorLectura } = await client()
      .from('v3_sedes')
      .select('*')
      .eq('id', sedeId)
      .single();
    check(errorLectura, 'No se pudo leer la sede');
    const actual = mapSede(actualData as SedeRow);
    const nombre = patch.nombre !== undefined ? patch.nombre.trim() : actual.nombre;
    const direccion = patch.direccion !== undefined ? patch.direccion.trim() : actual.direccion;
    const pais = patch.pais !== undefined ? patch.pais.trim() : actual.pais;
    const provincia = patch.provincia !== undefined ? patch.provincia.trim() : actual.provincia;
    const localidad = patch.localidad !== undefined ? patch.localidad.trim() : actual.localidad;
    if (!nombre) throw new Error('El nombre de la sede es obligatorio.');
    if (!direccion) throw new Error('La dirección de la sede es obligatoria.');
    if (!pais || !provincia || !localidad) throw new Error('Completá país, provincia y localidad de la sede.');

    const { error } = await client()
      .from('v3_sedes')
      .update({ nombre, direccion, pais, provincia, localidad })
      .eq('id', sedeId);
    check(error, 'No se pudo actualizar la sede');

    // La dirección completa de la sede es la fuente de verdad para sus jornadas.
    const { error: errorJornadas } = await client()
      .from('v3_jornadas')
      .update({ sede_nombre: nombre, direccion: direccionCompleta({ direccion, pais, provincia, localidad }) })
      .eq('sede_id', sedeId);
    check(errorJornadas, 'No se pudo actualizar la dirección en las jornadas');
  },

  async listPartidos(): Promise<PartidoJornada[]> {
    const { data, error } = await client().from('v3_partidos').select('*').order('orden');
    check(error, 'No se pudieron leer los partidos');
    return ((data ?? []) as PartidoRow[]).map(mapPartido);
  },

  async listJornadas(): Promise<Jornada[]> {
    const { data, error } = await client().from('v3_jornadas').select('*').order('fecha').order('hora');
    check(error, 'No se pudieron leer las jornadas');
    return ((data ?? []) as JornadaRow[]).map(mapJornada);
  },

  async crearJornada(input: NuevaJornada): Promise<Jornada> {
    const sb = client();
    const { partidos, ...datos } = input;
    const lista = partidos.filter((partido) => partido.hora.trim());
    if (!lista.length) throw new Error('La jornada necesita al menos un partido.');
    const sesion = localV3.getSession();
    const rol = sesion.rol === 'admin' ? 'admin' : sesion.rol === 'organizador' ? 'organizacion' : 'anonimo';
    const { data: filasTorneos, error: errorTorneos } = await sb.from('v3_torneos').select('*');
    check(errorTorneos, 'No se pudieron leer los torneos');
    const torneos = ((filasTorneos ?? []) as TorneoRow[]).map(mapTorneo);
    const resultado = validarTorneoPublicacion({
      torneos,
      torneoId: datos.torneoId,
      torneoNombre: datos.torneo,
      rol,
      organizadorId: sesion.rol === 'organizador' ? sesion.organizadorId : null,
    });
    if (!resultado.ok) throw new Error(resultado.error ?? 'El torneo organizador no es válido.');
    const descripcion = [...lista].sort((a, b) => a.hora.localeCompare(b.hora))[0];
    for (let intento = 0; intento < 3; intento += 1) {
      const { data, error } = await sb
        .from('v3_jornadas')
        .insert({
          codigo: generarCodigo(),
          torneo: resultado.torneoNombre,
          torneo_id: resultado.torneoId,
          organizador_id: sesion.rol === 'organizador' ? sesion.organizadorId : null,
          fecha: datos.fecha,
          hora: descripcion.hora,
          cancha: descripcion.cancha,
          modalidad: descripcion.modalidad,
          tipo_torneo: descripcion.tipoTorneo,
          categoria: descripcion.categoria,
          cantidad_partidos: lista.length,
          duracion_min: descripcion.duracionMin,
          sede_id: datos.sedeId || null,
          sede_nombre: datos.sedeNombre || null,
          direccion: datos.direccion || null,
          honorario_arbitro: datos.honorarioArbitro,
          comision_fechalista: datos.comisionFechaLisa,
          urgencia: datos.urgencia,
          observaciones: datos.observaciones || null,
          estado: 'publicada',
        })
        .select('*')
        .single();
      if (!error && data) {
        const jornada = mapJornada(data as JornadaRow);
        const { error: errorPartidos } = await sb.from('v3_partidos').insert(
          lista.map((partido, indice) => ({
            jornada_id: jornada.id,
            orden: indice + 1,
            hora: partido.hora,
            modalidad: partido.modalidad,
            tipo_torneo: partido.tipoTorneo,
            categoria: partido.categoria,
            cancha: partido.cancha.trim(),
            duracion_min: partido.duracionMin,
          })),
        );
        check(errorPartidos, 'No se pudieron guardar los partidos de la jornada');
        return jornada;
      }
      if (error && error.code !== '23505') check(error, 'No se pudo crear la jornada');
    }
    throw new Error('No se pudo generar un código único para la jornada.');
  },

  async actualizarJornada(jornadaId: string, patch: Partial<Jornada>): Promise<void> {
    const cambios: Record<string, unknown> = {};
    if (patch.fecha !== undefined) cambios.fecha = patch.fecha;
    if (patch.hora !== undefined) cambios.hora = patch.hora;
    if (patch.estado !== undefined) cambios.estado = patch.estado;
    if (patch.sedeNombre !== undefined) cambios.sede_nombre = patch.sedeNombre;
    if (patch.direccion !== undefined) cambios.direccion = patch.direccion;
    if (patch.motivoRechazo !== undefined) cambios.motivo_rechazo = patch.motivoRechazo || null;
    const { error } = await client().from('v3_jornadas').update(cambios).eq('id', jornadaId);
    check(error, 'No se pudo actualizar la jornada');
  },

  async rechazarJornada(jornadaId: string, motivo: string): Promise<void> {
    if (localV3.getSession().rol !== 'admin') {
      throw new Error('Solo un administrador puede rechazar jornadas.');
    }
    const { error } = await client().rpc('v3_rechazar_jornada', {
      p_jornada: jornadaId,
      p_motivo: motivo.trim() || null,
    });
    check(error, 'No se pudo rechazar la jornada');
  },

  async listPostulaciones(): Promise<PostulacionV3[]> {
    const { data, error } = await client().from('v3_postulaciones').select('*').order('created_at');
    check(error, 'No se pudieron leer las postulaciones');
    return ((data ?? []) as PostulacionRow[]).map(mapPostulacion);
  },

  async postularse(jornadaId: string, arbitroId: string, mensaje: string): Promise<PostulacionV3> {
    const sb = client();
    const { data, error } = await sb.rpc('v3_postularse', {
      p_jornada: jornadaId,
      p_arbitro: arbitroId,
      p_mensaje: mensaje.trim() || null,
    });
    check(error, 'No se pudo enviar la postulación');
    const { data: row, error: readError } = await sb
      .from('v3_postulaciones')
      .select('*')
      .eq('id', data as string)
      .single();
    check(readError, 'No se pudo leer la postulación');
    return mapPostulacion(row as PostulacionRow);
  },

  async elegir(jornadaId: string, postulacionId: string): Promise<void> {
    const { error } = await client().rpc('v3_elegir', {
      p_jornada: jornadaId,
      p_postulacion: postulacionId,
    });
    check(error, 'No se pudo elegir al árbitro');
  },

  async asignarArbitro(jornadaId: string, arbitroId: string): Promise<void> {
    if (localV3.getSession().rol !== 'admin') {
      throw new Error('Solo un administrador puede asignar árbitros.');
    }
    const { error } = await client().rpc('v3_asignar_arbitro', {
      p_jornada: jornadaId,
      p_arbitro: arbitroId,
    });
    check(error, 'No se pudo asignar al árbitro');
  },

  async confirmar(jornadaId: string, arbitroId: string): Promise<void> {
    const { error } = await client().rpc('v3_confirmar', {
      p_jornada: jornadaId,
      p_arbitro: arbitroId,
    });
    check(error, 'No se pudo confirmar la jornada');
  },

  async cancelarAsignacion(jornadaId: string, arbitroId: string): Promise<void> {
    const { error } = await client().rpc('v3_cancelar_asignacion', {
      p_jornada: jornadaId,
      p_arbitro: arbitroId,
    });
    check(error, 'No se pudo liberar la jornada');
  },

  async cerrarJornada(jornadaId: string, resultado: ResultadoCierre): Promise<void> {
    const { error } = await client().rpc('v3_cerrar', {
      p_jornada: jornadaId,
      p_resultado: resultado,
    });
    check(error, 'No se pudo cerrar la jornada');
  },

  async cancelarJornadaOrganizador(jornadaId: string): Promise<void> {
    const sesion = localV3.getSession();
    if (sesion.rol !== 'organizador' || !sesion.organizadorId) {
      throw new Error('Iniciá sesión como organización para cancelar la jornada.');
    }
    const { error } = await client().rpc('v3_cancelar_jornada_organizador', {
      p_jornada: jornadaId,
      p_organizador: sesion.organizadorId,
    });
    check(error, 'No se pudo cancelar la jornada');
  },

  async listAsignaciones(): Promise<AsignacionV3[]> {
    const { data, error } = await client().from('v3_asignaciones').select('*').order('created_at');
    check(error, 'No se pudieron leer las asignaciones');
    return ((data ?? []) as AsignacionRow[]).map(mapAsignacion);
  },

  async listCalificaciones(): Promise<Calificacion[]> {
    const { data, error } = await client().from('v3_calificaciones').select('*').order('created_at');
    check(error, 'No se pudieron leer las calificaciones');
    return ((data ?? []) as CalificacionRow[]).map(mapCalificacion);
  },

  async calificarOrganizador(
    jornadaId: string,
    puntaje: number,
    comentario: string,
    autorNombre: string,
  ): Promise<void> {
    const { error } = await client().rpc('v3_calificar_organizador', {
      p_jornada: jornadaId,
      p_puntaje: puntaje,
      p_comentario: comentario.trim() || null,
      p_autor: autorNombre.trim() || null,
    });
    check(error, 'No se pudo enviar la calificación');
  },

  async calificarArbitro(jornadaId: string, arbitroId: string, puntaje: number, comentario: string): Promise<void> {
    const { error } = await client().rpc('v3_calificar_arbitro', {
      p_jornada: jornadaId,
      p_arbitro: arbitroId,
      p_puntaje: puntaje,
      p_comentario: comentario.trim() || null,
    });
    check(error, 'No se pudo enviar la calificación');
  },

  async listTorneos(): Promise<TorneoV3[]> {
    return listarCatalogoRemoto('v3_torneos', 'No se pudieron leer los torneos');
  },

  async crearTorneo(nombre: string): Promise<TorneoV3> {
    return crearOpcionRemota(
      'v3_torneos',
      nombre,
      'El nombre del torneo es obligatorio.',
      'Ya existe un torneo con ese nombre.',
      'No se pudo crear el torneo',
    );
  },

  async actualizarTorneo(torneoId: string, nombre: string): Promise<void> {
    await actualizarOpcionRemota(
      'v3_torneos',
      torneoId,
      nombre,
      'El nombre del torneo es obligatorio.',
      'Ya existe un torneo con ese nombre.',
      'No se pudo actualizar el torneo',
    );
  },

  async eliminarTorneo(torneoId: string): Promise<void> {
    const { data: actual, error: errorLectura } = await client()
      .from('v3_torneos')
      .select('*')
      .eq('id', torneoId)
      .single();
    check(errorLectura, 'No se pudo leer el torneo');
    if ((actual as TorneoRow).organizador_id) throw new Error('Desasociá el torneo antes de eliminarlo.');
    await eliminarOpcionRemota('v3_torneos', torneoId, 'No se pudo eliminar el torneo');
  },

  async listSolicitudesTorneo(): Promise<SolicitudTorneo[]> {
    const { data, error } = await client().from('v3_solicitudes_torneo').select('*').order('created_at');
    check(error, 'No se pudieron leer las solicitudes de torneo');
    return ((data ?? []) as SolicitudTorneoRow[]).map(mapSolicitudTorneo);
  },

  async solicitarAsociacionTorneo(torneoId: string, organizadorId: string): Promise<SolicitudTorneo> {
    const sb = client();
    const { data: torneoData, error: errorTorneo } = await sb
      .from('v3_torneos')
      .select('*')
      .eq('id', torneoId)
      .single();
    check(errorTorneo, 'No se pudo leer el torneo');
    const torneo = mapTorneo(torneoData as TorneoRow);
    if (!torneo) throw new Error('El torneo no existe.');
    const { data: orgData, error: errorOrg } = await sb
      .from('v3_organizadores')
      .select('*')
      .eq('id', organizadorId)
      .single();
    check(errorOrg, 'No se pudo leer la organización');
    const org = mapOrganizador(orgData as OrganizadorRow);
    if (!org) throw new Error('La organización no existe.');
    if (org.estado !== 'aprobado') {
      throw new Error('Tu cuenta de organización tiene que estar aprobada para asociar torneos.');
    }
    if (torneo.organizadorId === org.id) throw new Error('El torneo ya está asociado a tu organización.');
    if (torneo.organizadorId) throw new Error('El torneo ya está asociado a otra organización.');
    const { data: pendientes, error: errorPendientes } = await sb
      .from('v3_solicitudes_torneo')
      .select('id')
      .eq('torneo_id', torneoId)
      .eq('organizador_id', org.id)
      .eq('estado', 'pendiente')
      .limit(1);
    check(errorPendientes, 'No se pudieron leer las solicitudes de torneo');
    if ((pendientes ?? []).length) throw new Error('Ya enviaste una solicitud para este torneo.');
    const { data, error } = await sb
      .from('v3_solicitudes_torneo')
      .insert({ torneo_id: torneoId, organizador_id: org.id, estado: 'pendiente' })
      .select('*')
      .single();
    if (error?.code === '23505') throw new Error('Ya enviaste una solicitud para este torneo.');
    check(error, 'No se pudo enviar la solicitud');
    return mapSolicitudTorneo(data as SolicitudTorneoRow);
  },

  async cancelarSolicitudTorneo(solicitudId: string, organizadorId: string): Promise<void> {
    const sb = client();
    const { data, error: errorLectura } = await sb
      .from('v3_solicitudes_torneo')
      .select('*')
      .eq('id', solicitudId)
      .single();
    check(errorLectura, 'No se pudo leer la solicitud');
    const solicitud = mapSolicitudTorneo(data as SolicitudTorneoRow);
    if (solicitud.organizadorId !== organizadorId) throw new Error('La solicitud no pertenece a tu organización.');
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    const { error } = await sb.from('v3_solicitudes_torneo').delete().eq('id', solicitudId);
    check(error, 'No se pudo cancelar la solicitud');
  },

  async aprobarSolicitudTorneo(solicitudId: string): Promise<void> {
    const sb = client();
    const { data, error: errorLectura } = await sb
      .from('v3_solicitudes_torneo')
      .select('*')
      .eq('id', solicitudId)
      .single();
    check(errorLectura, 'No se pudo leer la solicitud');
    const solicitud = mapSolicitudTorneo(data as SolicitudTorneoRow);
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    const { data: torneoData, error: errorTorneo } = await sb
      .from('v3_torneos')
      .select('*')
      .eq('id', solicitud.torneoId)
      .single();
    check(errorTorneo, 'No se pudo leer el torneo');
    const torneo = mapTorneo(torneoData as TorneoRow);
    if (!torneo) throw new Error('El torneo no existe.');
    const { data: orgData, error: errorOrg } = await sb
      .from('v3_organizadores')
      .select('*')
      .eq('id', solicitud.organizadorId)
      .single();
    check(errorOrg, 'No se pudo leer la organización');
    const org = mapOrganizador(orgData as OrganizadorRow);
    if (!org || org.estado !== 'aprobado') throw new Error('La organización no está aprobada.');
    if (torneo.organizadorId && torneo.organizadorId !== org.id) {
      throw new Error('El torneo ya está asociado a otra organización.');
    }
    const { error: errorAsociar } = await sb.from('v3_torneos').update({ organizador_id: org.id }).eq('id', torneo.id);
    check(errorAsociar, 'No se pudo asociar el torneo');
    const { error: errorSolicitud } = await sb
      .from('v3_solicitudes_torneo')
      .update({ estado: 'aprobada' })
      .eq('id', solicitudId);
    check(errorSolicitud, 'No se pudo aprobar la solicitud');
    const { error: errorOtras } = await sb
      .from('v3_solicitudes_torneo')
      .update({ estado: 'rechazada' })
      .eq('torneo_id', torneo.id)
      .eq('estado', 'pendiente')
      .neq('id', solicitudId);
    check(errorOtras, 'No se pudieron actualizar las otras solicitudes');
  },

  async rechazarSolicitudTorneo(solicitudId: string): Promise<void> {
    const sb = client();
    const { data, error: errorLectura } = await sb
      .from('v3_solicitudes_torneo')
      .select('*')
      .eq('id', solicitudId)
      .single();
    check(errorLectura, 'No se pudo leer la solicitud');
    const solicitud = mapSolicitudTorneo(data as SolicitudTorneoRow);
    if (solicitud.estado !== 'pendiente') throw new Error('La solicitud ya fue revisada.');
    const { error } = await sb.from('v3_solicitudes_torneo').update({ estado: 'rechazada' }).eq('id', solicitudId);
    check(error, 'No se pudo rechazar la solicitud');
  },

  async asociarTorneoPorEmail(torneoId: string, email: string): Promise<void> {
    const sb = client();
    const clave = email.trim().toLowerCase();
    if (!clave) throw new Error('El email de la organización es obligatorio.');
    const { data: torneoData, error: errorTorneo } = await sb
      .from('v3_torneos')
      .select('*')
      .eq('id', torneoId)
      .single();
    check(errorTorneo, 'No se pudo leer el torneo');
    const torneo = mapTorneo(torneoData as TorneoRow);
    if (!torneo) throw new Error('El torneo no existe.');
    const { data: orgData, error: errorOrg } = await sb
      .from('v3_organizadores')
      .select('*')
      .eq('email', clave)
      .maybeSingle();
    check(errorOrg, 'No se pudo leer la organización');
    if (!orgData) throw new Error('No existe una cuenta de organización con ese email.');
    const org = mapOrganizador(orgData as OrganizadorRow);
    if (org.estado !== 'aprobado') throw new Error('La organización no está aprobada.');
    if (torneo.organizadorId === org.id) throw new Error('El torneo ya está asociado a esa organización.');
    if (torneo.organizadorId) throw new Error('El torneo ya está asociado a otra organización.');
    const { error: errorAsociar } = await sb.from('v3_torneos').update({ organizador_id: org.id }).eq('id', torneo.id);
    check(errorAsociar, 'No se pudo asociar el torneo');
    const { error: errorSolicitudes } = await sb
      .from('v3_solicitudes_torneo')
      .update({ estado: 'rechazada' })
      .eq('torneo_id', torneo.id)
      .eq('estado', 'pendiente');
    check(errorSolicitudes, 'No se pudieron actualizar las solicitudes');
  },

  async desasociarTorneo(torneoId: string, organizadorId?: string): Promise<void> {
    const sb = client();
    const { data: torneoData, error: errorTorneo } = await sb
      .from('v3_torneos')
      .select('*')
      .eq('id', torneoId)
      .single();
    check(errorTorneo, 'No se pudo leer el torneo');
    const torneo = mapTorneo(torneoData as TorneoRow);
    if (!torneo) throw new Error('El torneo no existe.');
    if (organizadorId) {
      if (torneo.organizadorId !== organizadorId) throw new Error('El torneo no está asociado a tu organización.');
    } else if (!torneo.organizadorId) {
      throw new Error('El torneo no está asociado a ninguna organización.');
    }
    const { error } = await sb.from('v3_torneos').update({ organizador_id: null }).eq('id', torneoId);
    check(error, 'No se pudo desasociar el torneo');
  },

  async listCategorias(): Promise<CategoriaV3[]> {
    return listarCatalogoRemoto('v3_categorias', 'No se pudieron leer las categorías');
  },

  async crearCategoria(nombre: string): Promise<CategoriaV3> {
    return crearOpcionRemota(
      'v3_categorias',
      nombre,
      'El nombre de la categoría es obligatorio.',
      'Ya existe una categoría con ese nombre.',
      'No se pudo crear la categoría',
    );
  },

  async actualizarCategoria(categoriaId: string, nombre: string): Promise<void> {
    await actualizarOpcionRemota(
      'v3_categorias',
      categoriaId,
      nombre,
      'El nombre de la categoría es obligatorio.',
      'Ya existe una categoría con ese nombre.',
      'No se pudo actualizar la categoría',
    );
  },

  async eliminarCategoria(categoriaId: string): Promise<void> {
    await eliminarOpcionRemota('v3_categorias', categoriaId, 'No se pudo eliminar la categoría');
  },

  async listTiposTorneo(): Promise<TipoTorneoV3[]> {
    return listarCatalogoRemoto('v3_tipos_torneo', 'No se pudieron leer los tipos de torneo');
  },

  async crearTipoTorneo(nombre: string): Promise<TipoTorneoV3> {
    return crearOpcionRemota(
      'v3_tipos_torneo',
      nombre,
      'El nombre del tipo de torneo es obligatorio.',
      'Ya existe un tipo de torneo con ese nombre.',
      'No se pudo crear el tipo de torneo',
    );
  },

  async actualizarTipoTorneo(tipoId: string, nombre: string): Promise<void> {
    await actualizarOpcionRemota(
      'v3_tipos_torneo',
      tipoId,
      nombre,
      'El nombre del tipo de torneo es obligatorio.',
      'Ya existe un tipo de torneo con ese nombre.',
      'No se pudo actualizar el tipo de torneo',
    );
  },

  async eliminarTipoTorneo(tipoId: string): Promise<void> {
    await eliminarOpcionRemota('v3_tipos_torneo', tipoId, 'No se pudo eliminar el tipo de torneo');
  },

  async listOrganizadores(): Promise<OrganizadorCuenta[]> {
    const { data, error } = await client().from('v3_organizadores').select('*').order('created_at');
    check(error, 'No se pudieron leer las organizaciones');
    return ((data ?? []) as OrganizadorRow[]).map(mapOrganizador);
  },

  async crearOrganizador(input: NuevoOrganizador): Promise<OrganizadorCuenta> {
    const { data, error } = await client()
      .from('v3_organizadores')
      .insert({
        nombre: input.nombre.trim(),
        email: input.email.trim().toLowerCase(),
        dni: input.dni.trim(),
        clave: input.clave,
        whatsapp: input.whatsapp?.trim() || null,
        ...(input.fotoUrl ? { foto_url: input.fotoUrl } : {}),
      })
      .select('*')
      .single();
    checkEscritura(error, 'No se pudo crear la cuenta de organización');
    return mapOrganizador(data as OrganizadorRow);
  },

  async actualizarOrganizador(organizadorId: string, patch: Partial<OrganizadorCuenta>): Promise<void> {
    const cambios: Record<string, unknown> = {};
    if (patch.nombre !== undefined) cambios.nombre = patch.nombre.trim();
    if (patch.email !== undefined) cambios.email = patch.email.trim().toLowerCase();
    if (patch.dni !== undefined) cambios.dni = patch.dni.trim();
    if (patch.clave !== undefined) cambios.clave = patch.clave;
    if (patch.whatsapp !== undefined) cambios.whatsapp = patch.whatsapp.trim() || null;
    if (patch.fotoUrl !== undefined) cambios.foto_url = patch.fotoUrl || null;
    if (patch.estado !== undefined) cambios.estado = patch.estado;

    const { error } = await client().from('v3_organizadores').update(cambios).eq('id', organizadorId);
    checkEscritura(error, 'No se pudo actualizar la organización');
  },

  async cambiarEstadoOrganizador(organizadorId: string, estado: EstadoArbitro): Promise<void> {
    const { error } = await client().from('v3_organizadores').update({ estado }).eq('id', organizadorId);
    checkEscritura(error, 'No se pudo actualizar el estado de la organización');
  },

  async listFijos(): Promise<Fijo[]> {
    const { data, error } = await client().from('v3_fijos').select('*').order('created_at');
    check(error, 'No se pudieron leer los árbitros fijos');
    return ((data ?? []) as FijoRow[]).map(mapFijo);
  },

  async alternarFijo(torneo: string, organizador: string, arbitroId: string, nota = ''): Promise<void> {
    const { error } = await client().rpc('v3_alternar_fijo', {
      p_torneo: torneo,
      p_organizador: organizador,
      p_arbitro: arbitroId,
      p_nota: nota.trim() || null,
    });
    check(error, 'No se pudo actualizar el árbitro fijo');
  },
};
