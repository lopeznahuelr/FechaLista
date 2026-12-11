import type { Arbitro, Partido } from './types';

export const ORGANIZADOR_DEMO = 'La Organización';

export const ARBITROS_DEMO: Arbitro[] = [
  {
    id: 'arb-nico',
    nombre: 'Nicolás Ferrer',
    zona: 'CABA',
    modalidades: ['Fútbol 5', 'Fútbol 6', 'Fútbol 8'],
    experiencia: 6,
    telefono: '+54 9 11 5555-0101',
    bio: 'Árbitro de futsal y fútbol reducido. Trabaja en torneos de Villa Urquiza y Colegiales.',
  },
  {
    id: 'arb-cami',
    nombre: 'Camila Duarte',
    zona: 'Zona Norte',
    modalidades: ['Fútbol 7', 'Fútbol 8', 'Fútbol 11'],
    experiencia: 4,
    telefono: '+54 9 11 5555-0102',
    bio: 'Árbitra de campo con experiencia en ligas juveniles de Vicente López.',
  },
  {
    id: 'arb-mati',
    nombre: 'Matías Benítez',
    zona: 'Zona Sur',
    modalidades: ['Fútbol 5', 'Fútbol 9'],
    experiencia: 9,
    telefono: '+54 9 11 5555-0103',
    bio: 'Ex jugador convertido en árbitro. Conoce todas las canchas de Avellaneda y Lanús.',
  },
  {
    id: 'arb-lu',
    nombre: 'Lucía Sosa',
    zona: 'La Plata',
    modalidades: ['Fútbol 5', 'Fútbol 7'],
    experiencia: 3,
    telefono: '+54 9 221 555-0104',
    bio: 'Árbitra de fútbol femenino y mixto. Disponible los fines de semana.',
  },
  {
    id: 'arb-tomi',
    nombre: 'Tomás Iriarte',
    zona: 'Zona Oeste',
    modalidades: ['Fútbol 8', 'Fútbol 11'],
    experiencia: 7,
    telefono: '+54 9 11 5555-0105',
    bio: 'Dirige en Morón y Castelar. Especialista en partidos de mayores.',
  },
  {
    id: 'arb-abril',
    nombre: 'Abril Moreno',
    zona: 'CABA',
    modalidades: ['Fútbol 5', 'Fútbol 6'],
    experiencia: 5,
    telefono: '+54 9 11 5555-0106',
    bio: 'Árbitra de futsal en torneos de Palermo y Recoleta.',
  },
];

function fechaRelativa(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const PARTIDOS_DEMO: Partido[] = [
  {
    id: 'par-urquiza',
    torneo: 'La Organización',
    categoria: 'Sub-16',
    modalidad: 'Fútbol 8',
    fecha: fechaRelativa(5),
    hora: '10:00',
    cancha: 'Complejo El Potrero — Cancha 2',
    zona: 'Villa Urquiza, CABA',
    honorario: 28000,
    notas: 'Partido de ida de cuartos. Llegar 20 minutos antes.',
    organizador: ORGANIZADOR_DEMO,
    estado: 'publicado',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'par-palermo',
    torneo: 'Liga Castrol',
    categoria: 'Mayores',
    modalidad: 'Fútbol 5',
    fecha: fechaRelativa(6),
    hora: '21:00',
    cancha: 'Panta Fútbol — Cancha 1',
    zona: 'Palermo, CABA',
    honorario: 32000,
    notas: 'Partido de noche. Se juega con lluvia salvo tormenta eléctrica.',
    organizador: ORGANIZADOR_DEMO,
    estado: 'publicado',
    createdAt: new Date(Date.now() - 3600_000).toISOString(),
  },
];

export const TORNEOS_DEMO = [
  'La Organización',
  'Liga Castrol',
  'Exa Torneos',
  'Bonsái Fútbol',
  'Copa de las Estrellas',
  'La Tropa Torneos',
  'Ciao Futsal',
  'Panta League',
];

export function formatearFecha(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatearDinero(valor: number): string {
  return valor.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
}
