/**
 * Modelo de datos (plataforma).
 */

export type Rol = 'admin' | 'arbitro' | 'organizador';

export type EstadoJornada = 'publicada' | 'asignada' | 'confirmada' | 'realizada' | 'cancelada';

export type EstadoArbitro = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';

export type EstadoAdministrador = 'activo' | 'suspendido';

export type EstadoPostulacion = 'pendiente' | 'elegida' | 'descartada';

export type EstadoAsignacion = 'pendiente' | 'confirmada' | 'realizada' | 'ausente' | 'cancelada';

export type ResultadoCierre = 'realizada' | 'ausente' | 'cancelada';

export type AutorCalificacion = 'organizador' | 'arbitro';

export interface ArbitroV3 {
  id: string;
  nombre: string;
  apellido: string;
  whatsapp: string;
  email: string;
  dni: string;
  clave: string;
  zona: string;
  zonasCobertura: string[];
  modalidades: string[];
  categorias: string[];
  experiencia: number;
  bio: string;
  disponibilidad: string[];
  tarifa: number | null;
  fotoUrl: string;
  estado: EstadoArbitro;
  createdAt: string;
}

export interface OrganizadorCuenta {
  id: string;
  nombre: string;
  email: string;
  dni: string;
  clave: string;
  whatsapp: string;
  fotoUrl: string;
  estado: EstadoArbitro;
  createdAt: string;
}

export interface AdministradorCuenta {
  id: string;
  nombre: string;
  email: string;
  clave: string;
  fotoUrl: string;
  estado: EstadoAdministrador;
  createdAt: string;
}

export interface Jornada {
  id: string;
  codigo: string;
  torneo: string;
  organizador: string;
  organizadorContacto: string;
  organizadorId: string | null;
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

export interface Fijo {
  id: string;
  torneo: string;
  organizador: string;
  arbitroId: string;
  nota: string;
  createdAt: string;
}

export interface TorneoV3 {
  id: string;
  nombre: string;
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
  rol: Rol | null;
  adminId: string | null;
  adminNombre: string;
  arbitroId: string | null;
  organizadorId: string | null;
}

export type NuevaJornada = Omit<Jornada, 'id' | 'codigo' | 'estado' | 'createdAt'>;

export type NuevoArbitro = Omit<ArbitroV3, 'id' | 'createdAt' | 'estado' | 'fotoUrl'> & {
  estado?: EstadoArbitro;
  fotoUrl?: string;
};

export type NuevoOrganizador = Omit<OrganizadorCuenta, 'id' | 'createdAt' | 'estado' | 'fotoUrl'> & {
  estado?: EstadoArbitro;
  fotoUrl?: string;
};

export type NuevoAdministrador = Omit<AdministradorCuenta, 'id' | 'createdAt' | 'estado' | 'fotoUrl'> & {
  estado?: EstadoAdministrador;
  fotoUrl?: string;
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

export const NOMBRES_ESTADO_ADMINISTRADOR: Record<EstadoAdministrador, string> = {
  activo: 'Activo',
  suspendido: 'Suspendido',
};

export const MODALIDADES = ['Fútbol 5', 'Fútbol 6', 'Fútbol 7', 'Fútbol 8', 'Fútbol 9', 'Fútbol 11'];

export const CATEGORIAS = ['Libre', 'Mayores', 'Sub-20', 'Sub-18', 'Sub-16', 'Sub-14', 'Femenino', 'Mixto', 'Juvenil'];

export const ZONAS = ['CABA', 'Zona Norte', 'Zona Oeste', 'Zona Sur', 'La Plata', 'Costa'];

export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const FRANJAS = ['Mañanas', 'Tardes', 'Noches', 'Fines de semana'];

export const TORNEOS = [
  'La Organización',
  'Liga Castrol',
  'Exa Torneos',
  'Bonsaí Fútbol',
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

/** Valor interno del selector para cargar un torneo temporal sin guardarlo. */
export const TORNEO_OTRO = '__otro__';

export function totalJornada(jornada: Pick<Jornada, 'honorarioArbitro' | 'comisionFechaLisa'>): number {
  return jornada.honorarioArbitro + jornada.comisionFechaLisa;
}

/**
 * Una jornada pertenece a una organización si quedó vinculada por id o, en
 * jornadas viejas cargadas antes de esa vinculación, si coinciden el nombre o
 * el WhatsApp de contacto. Así el panel y las reseñas no quedan desfasados.
 */
export function perteneceAOrganizacion(
  jornada: Pick<Jornada, 'organizadorId' | 'organizador' | 'organizadorContacto'>,
  organizador: Pick<OrganizadorCuenta, 'id' | 'nombre' | 'whatsapp'>,
): boolean {
  if (jornada.organizadorId) return jornada.organizadorId === organizador.id;
  const normalizar = (valor: string) => valor.trim().toLowerCase();
  if (normalizar(jornada.organizador) === normalizar(organizador.nombre)) return true;
  const contacto = jornada.organizadorContacto.trim();
  const whatsapp = organizador.whatsapp.trim();
  return Boolean(contacto && whatsapp && contacto === whatsapp);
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
