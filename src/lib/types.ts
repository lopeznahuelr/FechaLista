export type Rol = 'organizador' | 'arbitro';

export type EstadoPartido = 'publicado' | 'asignado' | 'confirmado';

export type EstadoPostulacion = 'pendiente' | 'elegido' | 'descartado';

export type EstadoAsignacion = 'pendiente' | 'confirmada';

export interface Arbitro {
  id: string;
  nombre: string;
  zona: string;
  modalidades: string[];
  experiencia: number;
  telefono: string;
  bio: string;
}

export interface Partido {
  id: string;
  torneo: string;
  categoria: string;
  modalidad: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  cancha: string;
  zona: string;
  honorario: number;
  notas: string;
  organizador: string;
  organizadorId?: string | null;
  estado: EstadoPartido;
  createdAt: string;
}

export interface Postulacion {
  id: string;
  partidoId: string;
  arbitroId: string;
  mensaje: string;
  estado: EstadoPostulacion;
  createdAt: string;
}

export interface Asignacion {
  id: string;
  partidoId: string;
  arbitroId: string;
  estado: EstadoAsignacion;
  createdAt: string;
}

export interface Session {
  rol: Rol | null;
  arbitroId: string | null;
  organizador: string;
  userId?: string | null;
}
