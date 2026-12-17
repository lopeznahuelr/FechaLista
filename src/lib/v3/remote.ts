import { supabase } from '../supabase';

import type {
  AdministradorCuenta,
  ArbitroV3,
  AsignacionV3,
  Calificacion,
  EstadoArbitro,
  Fijo,
  Jornada,
  NuevaJornada,
  NuevoAdministrador,
  NuevoArbitro,
  NuevoOrganizador,
  OrganizadorCuenta,
  PostulacionV3,
  ResultadoCierre,
  SesionV3,
  TorneoV3,
} from './types';
import { generarCodigo } from './types';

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
  experiencia: number | null;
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
  organizador: string;
  organizador_contacto: string | null;
  organizador_id?: string | null;
  fecha: string;
  hora: string;
  zona: string;
  cancha: string;
  modalidad: string;
  categoria: string;
  cantidad_partidos: number;
  duracion_min: number;
  honorario_arbitro: number;
  comision_fechalista: number;
  urgencia: boolean;
  observaciones: string | null;
  estado: Jornada['estado'];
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
  created_at: string;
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
    experiencia: row.experiencia ?? 0,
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
    torneo: row.torneo,
    organizador: row.organizador,
    organizadorContacto: row.organizador_contacto ?? '',
    organizadorId: row.organizador_id ?? null,
    fecha: row.fecha,
    hora: row.hora.slice(0, 5),
    zona: row.zona,
    cancha: row.cancha,
    modalidad: row.modalidad,
    categoria: row.categoria,
    cantidadPartidos: row.cantidad_partidos,
    duracionMin: row.duracion_min,
    honorarioArbitro: row.honorario_arbitro,
    comisionFechaLisa: row.comision_fechalista,
    urgencia: row.urgencia,
    observaciones: row.observaciones ?? '',
    estado: row.estado,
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
    createdAt: row.created_at,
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
        experiencia: input.experiencia,
        bio: input.bio || null,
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
    if (patch.experiencia !== undefined) cambios.experiencia = patch.experiencia;
    if (patch.bio !== undefined) cambios.bio = patch.bio || null;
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

  async listJornadas(): Promise<Jornada[]> {
    const { data, error } = await client().from('v3_jornadas').select('*').order('fecha').order('hora');
    check(error, 'No se pudieron leer las jornadas');
    return ((data ?? []) as JornadaRow[]).map(mapJornada);
  },

  async crearJornada(input: NuevaJornada): Promise<Jornada> {
    const sb = client();
    for (let intento = 0; intento < 3; intento += 1) {
      const { data, error } = await sb
        .from('v3_jornadas')
        .insert({
          codigo: generarCodigo(),
          torneo: input.torneo,
          organizador: input.organizador,
          organizador_contacto: input.organizadorContacto || null,
          organizador_id: input.organizadorId || null,
          fecha: input.fecha,
          hora: input.hora,
          zona: input.zona,
          cancha: input.cancha,
          modalidad: input.modalidad,
          categoria: input.categoria,
          cantidad_partidos: input.cantidadPartidos,
          duracion_min: input.duracionMin,
          honorario_arbitro: input.honorarioArbitro,
          comision_fechalista: input.comisionFechaLisa,
          urgencia: input.urgencia,
          observaciones: input.observaciones || null,
          estado: 'publicada',
        })
        .select('*')
        .single();
      if (!error && data) return mapJornada(data as JornadaRow);
      if (error && error.code !== '23505') check(error, 'No se pudo crear la jornada');
    }
    throw new Error('No se pudo generar un código único para la jornada.');
  },

  async actualizarJornada(jornadaId: string, patch: Partial<Jornada>): Promise<void> {
    const cambios: Record<string, unknown> = {};
    if (patch.fecha !== undefined) cambios.fecha = patch.fecha;
    if (patch.hora !== undefined) cambios.hora = patch.hora;
    if (patch.estado !== undefined) cambios.estado = patch.estado;
    const { error } = await client().from('v3_jornadas').update(cambios).eq('id', jornadaId);
    check(error, 'No se pudo actualizar la jornada');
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
    const { data, error } = await client().from('v3_torneos').select('*').order('nombre');
    check(error, 'No se pudieron leer los torneos');
    return ((data ?? []) as TorneoRow[]).map(mapTorneo);
  },

  async crearTorneo(nombre: string): Promise<TorneoV3> {
    const limpio = nombre.trim();
    if (!limpio) throw new Error('El nombre del torneo es obligatorio.');
    const { data, error } = await client().from('v3_torneos').insert({ nombre: limpio }).select('*').single();
    if (error) {
      if (error.code === '23505') throw new Error('Ya existe un torneo con ese nombre.');
      check(error, 'No se pudo crear el torneo');
    }
    return mapTorneo(data as TorneoRow);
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
