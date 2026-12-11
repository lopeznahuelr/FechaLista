import { localDb } from './localDb';
import { ORGANIZADOR_DEMO } from './seed';
import { supabase } from './supabase';
import type { Arbitro, Asignacion, Partido, Postulacion, Session } from './types';

/**
 * Adaptador de Supabase para la demo compartida (web + Android).
 *
 * Cada dispositivo abre una sesión anónima. El organizador publica partidos
 * con su `organizador_id` y el árbitro crea su perfil con el wizard; a partir
 * de ahí todo pasa por las RPC `postularse`, `elegir` y `confirmar`, que son
 * las que garantizan que elegir no confirme la fecha.
 *
 * Requiere haber ejecutado `supabase/schema.sql` y `supabase/seed.sql` y tener
 * habilitados los Anonymous sign-ins.
 */

interface ArbitroRow {
  id: string;
  nombre: string;
  zona: string | null;
  modalidades: string[] | null;
  experiencia: number | null;
  bio: string | null;
}

interface PartidoRow {
  id: string;
  torneo: string;
  categoria: string;
  modalidad: string;
  fecha: string;
  hora: string;
  cancha: string;
  zona: string;
  honorario: number;
  notas: string | null;
  organizador_nombre: string;
  organizador_id: string | null;
  estado: string;
  created_at: string;
}

interface PostulacionRow {
  id: string;
  partido_id: string;
  arbitro_id: string;
  mensaje: string | null;
  estado: string;
  created_at: string;
}

interface AsignacionRow {
  id: string;
  partido_id: string;
  arbitro_id: string;
  estado: string;
  created_at: string;
}

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

function check(error: { message: string } | null, context: string): void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

let authPromise: Promise<string> | null = null;

async function signIn(): Promise<string> {
  const sb = client();
  const { data: actual } = await sb.auth.getSession();
  if (actual.session?.user) return actual.session.user.id;

  const { data, error } = await sb.auth.signInAnonymously();
  if (error) {
    throw new Error(
      `No se pudo abrir la sesión anónima de Supabase (${error.message}). Revisá que "Anonymous sign-ins" esté habilitado.`,
    );
  }
  if (!data.user) throw new Error('Supabase no devolvió un usuario anónimo.');
  return data.user.id;
}

export async function ensureUserId(): Promise<string> {
  if (!authPromise) {
    authPromise = signIn().catch((error: unknown) => {
      authPromise = null;
      throw error;
    });
  }
  return authPromise;
}

function mapArbitro(row: ArbitroRow): Arbitro {
  return {
    id: row.id,
    nombre: row.nombre,
    zona: row.zona ?? 'CABA',
    modalidades: row.modalidades ?? [],
    experiencia: row.experiencia ?? 0,
    telefono: '',
    bio: row.bio ?? '',
  };
}

function mapPartido(row: PartidoRow): Partido {
  const estado = row.estado === 'cancelado' ? 'publicado' : row.estado;
  return {
    id: row.id,
    torneo: row.torneo,
    categoria: row.categoria,
    modalidad: row.modalidad,
    fecha: row.fecha,
    hora: row.hora.slice(0, 5),
    cancha: row.cancha,
    zona: row.zona,
    honorario: row.honorario,
    notas: row.notas ?? '',
    organizador: row.organizador_nombre,
    organizadorId: row.organizador_id,
    estado: estado as Partido['estado'],
    createdAt: row.created_at,
  };
}

function mapPostulacion(row: PostulacionRow): Postulacion {
  return {
    id: row.id,
    partidoId: row.partido_id,
    arbitroId: row.arbitro_id,
    mensaje: row.mensaje ?? '',
    estado: row.estado as Postulacion['estado'],
    createdAt: row.created_at,
  };
}

function mapAsignacion(row: AsignacionRow): Asignacion {
  return {
    id: row.id,
    partidoId: row.partido_id,
    arbitroId: row.arbitro_id,
    estado: row.estado as Asignacion['estado'],
    createdAt: row.created_at,
  };
}

export const remoteDb = {
  async getUserId(): Promise<string> {
    return ensureUserId();
  },

  getSession(): Session {
    return localDb.getSession();
  },

  setSession(patch: Partial<Session>): Session {
    return localDb.setSession(patch);
  },

  async listArbitros(): Promise<Arbitro[]> {
    await ensureUserId();
    const { data, error } = await client().from('arbitros_publicos').select('*').order('nombre');
    check(error, 'No se pudo leer la red de árbitros');
    return ((data ?? []) as ArbitroRow[]).map(mapArbitro);
  },

  async getArbitro(arbitroId: string): Promise<Arbitro | null> {
    await ensureUserId();
    const { data, error } = await client().from('arbitros_publicos').select('*').eq('id', arbitroId).maybeSingle();
    check(error, 'No se pudo leer el perfil del árbitro');
    return data ? mapArbitro(data as ArbitroRow) : null;
  },

  async crearArbitro(input: Omit<Arbitro, 'id'>): Promise<Arbitro> {
    const uid = await ensureUserId();
    const sb = client();

    const { error: perfilError } = await sb.from('perfiles').upsert({
      id: uid,
      nombre: input.nombre,
      zona: input.zona,
      modalidades: input.modalidades,
      experiencia: input.experiencia,
      bio: input.bio,
    });
    check(perfilError, 'No se pudo crear el perfil');

    const { error: rolError } = await sb
      .from('usuarios_roles')
      .upsert({ user_id: uid, rol_id: 2 }, { onConflict: 'user_id,rol_id' });
    check(rolError, 'No se pudo asignar el rol de árbitro');

    const { error: privadoError } = await sb
      .from('perfiles_privados')
      .upsert({ id: uid, whatsapp: input.telefono || null });
    check(privadoError, 'No se pudo guardar el contacto privado');

    return { ...input, id: uid };
  },

  async listPartidos(): Promise<Partido[]> {
    await ensureUserId();
    const { data, error } = await client().from('partidos').select('*').order('fecha').order('hora');
    check(error, 'No se pudieron leer los partidos');
    return ((data ?? []) as PartidoRow[]).map(mapPartido);
  },

  async getPartido(partidoId: string): Promise<Partido | null> {
    await ensureUserId();
    const { data, error } = await client().from('partidos').select('*').eq('id', partidoId).maybeSingle();
    check(error, 'No se pudo leer el partido');
    return data ? mapPartido(data as PartidoRow) : null;
  },

  async crearPartido(input: Omit<Partido, 'id' | 'estado' | 'createdAt' | 'organizador'>): Promise<Partido> {
    const uid = await ensureUserId();
    const organizador = localDb.getSession().organizador || ORGANIZADOR_DEMO;
    const { data, error } = await client()
      .from('partidos')
      .insert({
        organizador_id: uid,
        organizador_nombre: organizador,
        torneo: input.torneo,
        categoria: input.categoria,
        modalidad: input.modalidad,
        fecha: input.fecha,
        hora: input.hora,
        cancha: input.cancha,
        zona: input.zona,
        honorario: input.honorario,
        notas: input.notas || null,
        estado: 'publicado',
      })
      .select('*')
      .single();
    check(error, 'No se pudo publicar el partido');
    return mapPartido(data as PartidoRow);
  },

  async listPostulaciones(partidoId?: string): Promise<Postulacion[]> {
    await ensureUserId();
    let query = client().from('postulaciones').select('*').order('created_at');
    if (partidoId) query = query.eq('partido_id', partidoId);
    const { data, error } = await query;
    check(error, 'No se pudieron leer las postulaciones');
    return ((data ?? []) as PostulacionRow[]).map(mapPostulacion);
  },

  async postularse(partidoId: string, _arbitroId: string, mensaje: string): Promise<Postulacion> {
    await ensureUserId();
    const sb = client();
    const { data, error } = await sb.rpc('postularse', {
      p_partido: partidoId,
      p_mensaje: mensaje.trim() || null,
    });
    check(error, 'No se pudo enviar la postulación');

    const { data: row, error: readError } = await sb
      .from('postulaciones')
      .select('*')
      .eq('id', data as string)
      .single();
    check(readError, 'No se pudo leer la postulación');
    return mapPostulacion(row as PostulacionRow);
  },

  async elegir(partidoId: string, postulacionId: string): Promise<Asignacion> {
    await ensureUserId();
    const sb = client();
    const { error } = await sb.rpc('elegir', {
      p_partido: partidoId,
      p_postulacion: postulacionId,
    });
    check(error, 'No se pudo elegir al árbitro');

    const { data, error: readError } = await sb.from('asignaciones').select('*').eq('partido_id', partidoId).single();
    check(readError, 'No se pudo leer la asignación');
    return mapAsignacion(data as AsignacionRow);
  },

  async confirmar(partidoId: string, _arbitroId: string): Promise<void> {
    await ensureUserId();
    const { error } = await client().rpc('confirmar', { p_partido: partidoId });
    check(error, 'No se pudo confirmar la asistencia');
  },

  async listAsignaciones(arbitroId?: string): Promise<Asignacion[]> {
    await ensureUserId();
    let query = client().from('asignaciones').select('*').order('created_at');
    if (arbitroId) query = query.eq('arbitro_id', arbitroId);
    const { data, error } = await query;
    check(error, 'No se pudieron leer las asignaciones');
    return ((data ?? []) as AsignacionRow[]).map(mapAsignacion);
  },

  async reset(): Promise<void> {
    await ensureUserId();
    const { error } = await client().rpc('reiniciar_demo');
    check(error, 'No se pudo reiniciar la demo');
  },
};
