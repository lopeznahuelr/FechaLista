/**
 * Modelo 3.0 — propuestas (jornadas), árbitros, postulaciones, servicios,
 * calificaciones y árbitros fijos.
 *
 * La v3 convive con la POC 2.0: usa sus propias claves de localStorage y sus
 * propias tablas `v3_*` en Supabase. Así la demo anterior sigue funcionando
 * mientras construimos la plataforma.
 */

export type RolV3 = 'admin' | 'arbitro' | 'organizador';

export type EstadoJornada = 'publicada' | 'asignada' | 'confirmada' | 'realizada' | 'cancelada';

export type EstadoArbitro = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';

export type EstadoPostulacion = 'pendiente' | 'elegida' | 'descartada';

export type EstadoAsignacion = 'pendiente' | 'confirmada' | 'realizada' | 'ausente' | 'cancelada';

export type ResultadoCierre = 'realizada' | 'ausente' | 'cancelada';

export type AutorCalificacion = 'organizador' | 'arbitro';

/**
 * Perfil público del árbitro. Los datos sensibles (DNI, nacimiento) quedan
 * fuera de la POC: primero validamos el flujo.
 */
export interface ArbitroV3 {
  id: string;
  nombre: string;
  apellido: string;
  whatsapp: string;
  email: string;
  zona: string;
  zonasCobertura: string[];
  modalidades: string[];
  categorias: string[];
  experiencia: number;
  bio: string;
  disponibilidad: string[];
  tarifa: number | null;
  estado: EstadoArbitro;
  createdAt: string;
}

/**
 * Propuesta que el admin envía a la organización. Puede tener uno o varios
 * partidos en la misma fecha y lugar (una jornada).
 */
export interface Jornada {
  id: string;
  codigo: string;
  torneo: string;
  organizador: string;
  organizadorContacto: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  zona: string;
  cancha: string;
  modalidad: string;
  categoria: string;
  cantidadPartidos: number;
  duracionMin: number;
  honorarioArbitro: number;
  comisionFechaLisa: number;
  urgencia: boolean;
  observaciones: string;
  estado: EstadoJornada;
  createdAt: string;
}

export interface PostulacionV3 {
  id: string;
  jornadaId: string;
  arbitroId: string;
  mensaje: string;
  estado: EstadoPostulacion;
  createdAt: string;
}

export interface AsignacionV3 {
  id: string;
  jornadaId: string;
  arbitroId: string;
  estado: EstadoAsignacion;
  createdAt: string;
}

export interface Calificacion {
  id: string;
  jornadaId: string;
  autorRol: AutorCalificacion;
  autorNombre: string;
  receptorRol: AutorCalificacion;
  receptorId: string;
  puntaje: number;
  comentario: string;
  createdAt: string;
}

/** Relación de continuidad entre una organización/torneo y un árbitro. */
export interface Fijo {
  id: string;
  torneo: string;
  organizador: string;
  arbitroId: string;
  nota: string;
  createdAt: string;
}

export interface MetricasArbitro {
  promedio: number | null;
  calificaciones: number;
  jornadas: number;
  realizadas: number;
  cancelaciones: number;
  ausencias: number;
}

export interface SesionV3 {
  rol: RolV3 | null;
  adminNombre: string;
  arbitroId: string | null;
}

export type NuevaJornada = Omit<Jornada, 'id' | 'codigo' | 'estado' | 'createdAt'>;

export type NuevoArbitro = Omit<ArbitroV3, 'id' | 'createdAt' | 'estado'> & {
  estado?: EstadoArbitro;
};

export const NOMBRES_ESTADO_JORNADA: Record<EstadoJornada, string> = {
  publicada: 'Buscando árbitro',
  asignada: 'Árbitro elegido',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
};

export const NOMBRES_ESTADO_ARBITRO: Record<EstadoArbitro, string> = {
  pendiente: 'Pendiente de aprobación',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  suspendido: 'Suspendido',
};

export const MODALIDADES = ['Fútbol 5', 'Fútbol 6', 'Fútbol 7', 'Fútbol 8', 'Fútbol 9', 'Fútbol 11'];

export const CATEGORIAS = ['Mayores', 'Sub-20', 'Sub-18', 'Sub-16', 'Sub-14', 'Femenino', 'Mixto', 'Juvenil'];

export const ZONAS = ['CABA', 'Zona Norte', 'Zona Oeste', 'Zona Sur', 'La Plata', 'Costa'];

export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const FRANJAS = ['Mañanas', 'Tardes', 'Noches', 'Fines de semana'];

export const TORNEOS = [
  'La Organización',
  'Liga Castrol',
  'Exa Torneos',
  'Bonsái Fútbol',
  'Copa de las Estrellas',
  'Super League',
  'La Tropa Torneos',
  'Ciao Futsal',
  '9 de Área',
  'Panta League',
  'Inter School Liniers',
  'AM Kappa',
  'Copa Amistad',
  'Desafío Olimpia',
  'Torneo Almafuerte',
];

/** Total que paga la organización: honorario + comisión. */
export function totalJornada(jornada: Pick<Jornada, 'honorarioArbitro' | 'comisionFechaLisa'>): number {
  return jornada.honorarioArbitro + jornada.comisionFechaLisa;
}

export function formatearPesos(valor: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);
}

export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return fecha;
  return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio}`;
}

const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigo(): string {
  let cuerpo = '';
  for (let i = 0; i < 5; i += 1) {
    cuerpo += ALFABETO_CODIGO[Math.floor(Math.random() * ALFABETO_CODIGO.length)];
  }
  return `FL-${cuerpo}`;
}

export function metricasArbitro(
  arbitroId: string,
  asignaciones: AsignacionV3[],
  calificaciones: Calificacion[],
): MetricasArbitro {
  const propias = asignaciones.filter((asignacion) => asignacion.arbitroId === arbitroId);
  const recibidas = calificaciones.filter(
    (calificacion) => calificacion.receptorRol === 'arbitro' && calificacion.receptorId === arbitroId,
  );
  const suma = recibidas.reduce((total, calificacion) => total + calificacion.puntaje, 0);
  return {
    promedio: recibidas.length ? suma / recibidas.length : null,
    calificaciones: recibidas.length,
    jornadas: propias.filter((asignacion) => asignacion.estado !== 'cancelada').length,
    realizadas: propias.filter((asignacion) => asignacion.estado === 'realizada').length,
    cancelaciones: propias.filter((asignacion) => asignacion.estado === 'cancelada').length,
    ausencias: propias.filter((asignacion) => asignacion.estado === 'ausente').length,
  };
}
