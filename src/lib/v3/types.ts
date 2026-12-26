/**
 * Modelo de datos (plataforma).
 */

export type Rol = 'admin' | 'arbitro' | 'organizador';

export type EstadoJornada = 'publicada' | 'asignada' | 'confirmada' | 'realizada' | 'cancelada' | 'rechazada';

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
  fechaNacimiento: string; // YYYY-MM-DD
  haceCuantoArbitra: string;
  tituloArbitro: string;
  torneosTrabajados: string;
  partidosPorMes: string;
  movilidad: string;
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

export interface Sede {
  id: string;
  nombre: string;
  direccion: string;
  pais: string;
  provincia: string;
  localidad: string;
  createdAt: string;
}

export type NuevaSede = Omit<Sede, 'id' | 'createdAt'>;

/** Arma la dirección completa de una sede para mostrarla o copiarla a la jornada. */
export function direccionCompleta(sede: Pick<Sede, 'direccion' | 'localidad' | 'provincia' | 'pais'>): string {
  return [sede.direccion, sede.localidad, sede.provincia, sede.pais]
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(', ');
}

/** Nombre visible de la sede de una jornada (catálogo o snapshot efímero). */
export function nombreSedeDeJornada(
  jornada: Pick<Jornada, 'sedeNombre' | 'cancha'>,
  sede?: Pick<Sede, 'nombre'> | null,
): string {
  return sede?.nombre || jornada.sedeNombre || jornada.cancha || 'Sin definir';
}

/**
 * Ubicación legible de la jornada: localidad y provincia de la sede del
 * catálogo. Si la sede fue efímera, usa la dirección completa guardada.
 */
export function ubicacionDeJornada(
  jornada: Pick<Jornada, 'sedeNombre' | 'direccion'>,
  sede?: Pick<Sede, 'localidad' | 'provincia'> | null,
): string {
  if (sede) {
    return [sede.localidad, sede.provincia]
      .map((parte) => parte.trim())
      .filter(Boolean)
      .join(', ');
  }
  return jornada.direccion || jornada.sedeNombre || '';
}

/**
 * Un partido siempre pertenece a una jornada. La jornada guarda los datos
 * comunes (fecha, sede, torneo, honorario) y cada partido su propio horario,
 * formato y cancha.
 */
export interface PartidoJornada {
  id: string;
  jornadaId: string;
  orden: number;
  hora: string; // HH:mm
  modalidad: string;
  tipoTorneo: string;
  categoria: string;
  cancha: string;
  duracionMin: number;
}

export type NuevoPartido = Omit<PartidoJornada, 'id' | 'jornadaId'>;

export interface Jornada {
  id: string;
  codigo: string;
  torneoId: string | null;
  torneo: string;
  /** Cuenta de organización que creó la jornada (null si se publicó sin sesión). */
  organizadorId: string | null;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm (primer partido, se mantiene por compatibilidad)
  cancha: string; // cancha del primer partido (compatibilidad)
  modalidad: string; // modalidad del primer partido (compatibilidad)
  tipoTorneo: string; // tipo de torneo del primer partido (compatibilidad)
  categoria: string; // categoría del primer partido (compatibilidad)
  cantidadPartidos: number;
  duracionMin: number;
  sedeId: string | null;
  /** Nombre de la sede al momento de publicar (sirve también para sedes efímeras). */
  sedeNombre: string;
  direccion: string;
  honorarioArbitro: number;
  comisionFechaLisa: number;
  urgencia: boolean;
  observaciones: string;
  estado: EstadoJornada;
  motivoRechazo: string;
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

export interface OpcionCatalogo {
  id: string;
  nombre: string;
  createdAt: string;
}

export type TorneoV3 = OpcionCatalogo & {
  /** Cuenta de organización asociada y aprobada por un administrador. */
  organizadorId: string | null;
};

export type EstadoSolicitudTorneo = 'pendiente' | 'aprobada' | 'rechazada';

export interface SolicitudTorneo {
  id: string;
  torneoId: string;
  organizadorId: string;
  estado: EstadoSolicitudTorneo;
  createdAt: string;
}

export type CategoriaV3 = OpcionCatalogo;
export type TipoTorneoV3 = OpcionCatalogo;

export interface MetricasArbitro {
  promedio: number | null;
  calificaciones: number;
  jornadas: number;
  realizadas: number;
  cancelaciones: number;
  ausencias: number;
  dineroGanado: number;
}

export interface SesionV3 {
  rol: Rol | null;
  adminId: string | null;
  adminNombre: string;
  arbitroId: string | null;
  organizadorId: string | null;
}

export type NuevaJornada = Omit<Jornada, 'id' | 'codigo' | 'estado' | 'motivoRechazo' | 'createdAt'> & {
  partidos: NuevoPartido[];
};

/** Datos por defecto de un partido nuevo (la jornada puede tener uno o más). */
export function partidoNuevo(hora = '09:00', orden = 1): NuevoPartido {
  return {
    orden,
    hora,
    modalidad: 'Fútbol 5',
    tipoTorneo: 'Libre',
    categoria: 'Libre',
    cancha: '',
    duracionMin: 50,
  };
}

/**
 * Devuelve los partidos de una jornada. Las jornadas viejas cargadas antes de
 * existir la relación no tienen filas propias: se arma un partido con los
 * datos planos que ya estaban guardados para que la pantalla no quede vacía.
 */
export function partidosDeJornada(jornada: Jornada, partidos: PartidoJornada[]): PartidoJornada[] {
  const propios = partidos
    .filter((partido) => partido.jornadaId === jornada.id)
    .sort((a, b) => a.orden - b.orden || a.hora.localeCompare(b.hora));
  if (propios.length) return propios;
  if (!jornada.hora && !jornada.cancha) return [];
  return [
    {
      id: `jornada-${jornada.id}-partido-1`,
      jornadaId: jornada.id,
      orden: 1,
      hora: jornada.hora,
      modalidad: jornada.modalidad,
      tipoTorneo: jornada.tipoTorneo ?? 'Libre',
      categoria: jornada.categoria,
      cancha: jornada.cancha,
      duracionMin: jornada.duracionMin,
    },
  ];
}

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
  rechazada: 'Rechazada',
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

export const TIPOS_TORNEO = ['Libre', 'Mixto', 'Femenino', 'Senior'];

/** Opciones del perfil de árbitro. */
export const MAX_BIO_ARBITRO = 500;

export const HACE_CUANTO_ARBITRA = ['Menos de un año', '1 a 2 años', '3 a 5 años', 'Más de 5 años'];

export const TITULOS_ARBITRO = ['Sí', 'No', 'Estoy en formación'];

export const PARTIDOS_POR_MES = ['1 a 4', '5 a 8', '9 a 15', 'Más de 15'];

export const MOVILIDADES_ARBITRO = ['Transporte público', 'Auto', 'Moto'];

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

/** Normaliza el nombre de un torneo para comparar texto libre contra el catálogo. */
export function normalizarNombreTorneo(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/** Ubica el torneo del catálogo al que pertenece una jornada (por id o, en datos viejos, por nombre). */
export function buscarTorneoDeJornada(
  torneos: Pick<TorneoV3, 'id' | 'nombre' | 'organizadorId'>[],
  jornada: Pick<Jornada, 'torneoId' | 'torneo'>,
): Pick<TorneoV3, 'id' | 'nombre' | 'organizadorId'> | undefined {
  if (jornada.torneoId) {
    const porId = torneos.find((torneo) => torneo.id === jornada.torneoId);
    if (porId) return porId;
  }
  const clave = normalizarNombreTorneo(jornada.torneo);
  return torneos.find((torneo) => normalizarNombreTorneo(torneo.nombre) === clave);
}

/**
 * Una jornada pertenece a una organización si la creó esa cuenta o si su
 * torneo organizador está asociado a la cuenta. Las jornadas viejas sin
 * torneoId se comparan por nombre normalizado.
 */
export function perteneceAOrganizacion(
  jornada: Pick<Jornada, 'torneoId' | 'torneo' | 'organizadorId'>,
  organizador: Pick<OrganizadorCuenta, 'id'>,
  torneos: Pick<TorneoV3, 'id' | 'nombre' | 'organizadorId'>[] = [],
): boolean {
  if (jornada.organizadorId === organizador.id) return true;
  return buscarTorneoDeJornada(torneos, jornada)?.organizadorId === organizador.id;
}

export type RolPublicacionTorneo = 'anonimo' | 'organizacion' | 'admin';

export interface ResultadoTorneoPublicacion {
  ok: boolean;
  error?: string;
  torneoId: string | null;
  torneoNombre: string;
  torneo: Pick<TorneoV3, 'id' | 'nombre' | 'organizadorId'> | null;
}

/** Indica si una cuenta puede elegir un torneo del catálogo al publicar una jornada. */
export function torneoDisponibleParaPublicar(
  torneo: Pick<TorneoV3, 'organizadorId'>,
  rol: RolPublicacionTorneo,
  organizadorId?: string | null,
): boolean {
  if (!torneo.organizadorId) return true;
  if (rol === 'admin') return true;
  return rol === 'organizacion' && torneo.organizadorId === organizadorId;
}

/**
 * Valida el torneo organizador elegido (catálogo o texto libre) y devuelve el
 * torneo canónico a guardar. Un torneo asociado solo puede publicarlo su
 * cuenta o un administrador; las solicitudes pendientes no bloquean.
 */
export function validarTorneoPublicacion({
  torneos,
  torneoId,
  torneoNombre,
  rol,
  organizadorId,
}: {
  torneos: Pick<TorneoV3, 'id' | 'nombre' | 'organizadorId'>[];
  torneoId?: string | null;
  torneoNombre?: string;
  rol: RolPublicacionTorneo;
  organizadorId?: string | null;
}): ResultadoTorneoPublicacion {
  const texto = (torneoNombre ?? '').trim();
  const porId = torneoId ? torneos.find((torneo) => torneo.id === torneoId) : undefined;
  const clave = normalizarNombreTorneo(porId?.nombre ?? texto);
  const torneo = porId ?? (clave ? torneos.find((item) => normalizarNombreTorneo(item.nombre) === clave) : undefined);
  const torneoNombreFinal = torneo?.nombre ?? texto;

  if (!torneoNombreFinal) {
    return {
      ok: false,
      error: 'Elegí un torneo organizador o cargá su nombre.',
      torneoId: null,
      torneoNombre: '',
      torneo: null,
    };
  }

  if (torneo?.organizadorId && !torneoDisponibleParaPublicar(torneo, rol, organizadorId)) {
    const error =
      rol === 'organizacion'
        ? `${torneo.nombre} está asociado a otra cuenta de organización.`
        : `${torneo.nombre} ya tiene una cuenta de organización asociada. Iniciá sesión para publicar con este torneo organizador.`;
    return { ok: false, error, torneoId: torneo.id, torneoNombre: torneo.nombre, torneo };
  }

  return {
    ok: true,
    torneoId: torneo?.id ?? null,
    torneoNombre: torneoNombreFinal,
    torneo: torneo ?? null,
  };
}

/** Fecha local en formato YYYY-MM-DD para comparar jornadas sin desfase de zona horaria. */
export function fechaIsoLocal(fecha = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

interface JornadasDisponiblesArgs {
  jornadas: Jornada[];
  arbitroId: string;
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  hoy?: Date;
}

/**
 * Jornadas abiertas que un árbitro todavía puede tomar: publicadas, de hoy en
 * adelante, sin una postulación propia y sin una asignación activa. Se ordenan
 * de la más próxima a la más lejana.
 */
export function jornadasDisponiblesParaArbitro({
  jornadas,
  arbitroId,
  postulaciones,
  asignaciones,
  hoy = new Date(),
}: JornadasDisponiblesArgs): Jornada[] {
  const hoyIso = fechaIsoLocal(hoy);
  return jornadas
    .filter((jornada) => jornada.estado === 'publicada')
    .filter((jornada) => jornada.fecha.slice(0, 10) >= hoyIso)
    .filter((jornada) => !postulaciones.some((item) => item.jornadaId === jornada.id && item.arbitroId === arbitroId))
    .filter(
      (jornada) =>
        !asignaciones.some(
          (item) => item.jornadaId === jornada.id && item.arbitroId === arbitroId && item.estado !== 'cancelada',
        ),
    )
    .sort(
      (a, b) =>
        `${a.fecha.slice(0, 10)} ${a.hora}`.localeCompare(`${b.fecha.slice(0, 10)} ${b.hora}`) ||
        a.createdAt.localeCompare(b.createdAt),
    );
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

const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * Fecha aproximada para reseñas anónimas: solo mes y año en texto.
 * Así no se puede identificar una jornada concreta por su fecha exacta.
 */
export function formatearMesAnio(fecha: string): string {
  const [anio, mes] = fecha.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || mes < 1 || mes > 12) return fecha;
  const nombre = NOMBRES_MES[mes - 1];
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} de ${anio}`;
}

/** Edad cumplida a partir de una fecha YYYY-MM-DD; null si la fecha no es válida o es futura. */
export function edadDesde(fechaNacimiento: string, hoy = new Date()): number | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaNacimiento.trim());
  if (!partes) return null;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const nacimiento = new Date(anio, mes - 1, dia);
  if (nacimiento.getFullYear() !== anio || nacimiento.getMonth() !== mes - 1 || nacimiento.getDate() !== dia) {
    return null;
  }
  const referencia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  if (nacimiento > referencia) return null;
  let edad = referencia.getFullYear() - anio;
  const mesReferencia = referencia.getMonth() + 1;
  const diaReferencia = referencia.getDate();
  if (mesReferencia < mes || (mesReferencia === mes && diaReferencia < dia)) edad -= 1;
  return edad;
}

/** La plataforma exige ser mayor de edad (18 años cumplidos) para registrarse como árbitro. */
export function esMayorDeEdad(fechaNacimiento: string, hoy = new Date()): boolean {
  const edad = edadDesde(fechaNacimiento, hoy);
  return edad !== null && edad >= 18;
}

const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigo(): string {
  let cuerpo = '';
  for (let i = 0; i < 5; i += 1) {
    cuerpo += ALFABETO_CODIGO[Math.floor(Math.random() * ALFABETO_CODIGO.length)];
  }
  return `FL-${cuerpo}`;
}

/** Calificaciones que recibió un árbitro, de la más reciente a la más antigua. */
export function calificacionesRecibidasArbitro(arbitroId: string, calificaciones: Calificacion[]): Calificacion[] {
  return calificaciones
    .filter((calificacion) => calificacion.receptorRol === 'arbitro' && calificacion.receptorId === arbitroId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function metricasArbitro(
  arbitroId: string,
  asignaciones: AsignacionV3[],
  calificaciones: Calificacion[],
  jornadas: Jornada[] = [],
): MetricasArbitro {
  const propias = asignaciones.filter((asignacion) => asignacion.arbitroId === arbitroId);
  const recibidas = calificacionesRecibidasArbitro(arbitroId, calificaciones);
  const suma = recibidas.reduce((total, calificacion) => total + calificacion.puntaje, 0);
  const honorarios = new Map(jornadas.map((jornada) => [jornada.id, jornada.honorarioArbitro]));
  const dineroGanado = propias
    .filter((asignacion) => asignacion.estado === 'realizada')
    .reduce((total, asignacion) => total + (honorarios.get(asignacion.jornadaId) ?? 0), 0);
  return {
    promedio: recibidas.length ? suma / recibidas.length : null,
    calificaciones: recibidas.length,
    jornadas: propias.filter((asignacion) => asignacion.estado !== 'cancelada').length,
    realizadas: propias.filter((asignacion) => asignacion.estado === 'realizada').length,
    cancelaciones: propias.filter((asignacion) => asignacion.estado === 'cancelada').length,
    ausencias: propias.filter((asignacion) => asignacion.estado === 'ausente').length,
    dineroGanado,
  };
}
