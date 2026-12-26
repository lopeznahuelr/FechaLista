import type { ReactNode } from 'react';

import type { EstadoJornada } from '../../lib/v3/types';
import { NOMBRES_ESTADO_JORNADA } from '../../lib/v3/types';

const TONO_JORNADA: Record<EstadoJornada, string> = {
  publicada: 'wait',
  asignada: 'info',
  confirmada: 'ok',
  realizada: 'neutral',
  cancelada: 'danger',
  rechazada: 'danger',
};

export const Pill: React.FC<{ children: ReactNode; tono?: string }> = ({ children, tono = 'neutral' }) => (
  <span className={`v3-pill v3-pill--${tono}`}>{children}</span>
);

export const PillJornada: React.FC<{ estado: EstadoJornada }> = ({ estado }) => (
  <Pill tono={TONO_JORNADA[estado]}>{NOMBRES_ESTADO_JORNADA[estado]}</Pill>
);

export const Avatar: React.FC<{ nombre: string; apellido?: string; foto?: string }> = ({
  nombre,
  apellido = '',
  foto,
}) => {
  const iniciales = `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase();
  if (foto) {
    return <img className="v3-avatar v3-avatar--foto" src={foto} alt={`Foto de ${nombre} ${apellido}`.trim()} />;
  }
  return <span className="v3-avatar">{iniciales || '?'}</span>;
};

export const Estrellas: React.FC<{ valor: number | null; cantidad?: number }> = ({ valor, cantidad }) => {
  if (valor === null) return <span className="v3-muted">Sin calificaciones</span>;
  const llenas = Math.round(valor);
  return (
    <span className="v3-stars" aria-label={`${valor.toFixed(1)} de 5`}>
      {[1, 2, 3, 4, 5].map((estrella) => (
        <span key={estrella} className={estrella <= llenas ? 'v3-star is-on' : 'v3-star'}>
          ★
        </span>
      ))}
      <strong>{valor.toFixed(1)}</strong>
      {typeof cantidad === 'number' ? <span className="v3-muted">({cantidad})</span> : null}
    </span>
  );
};

export const PuntajeInput: React.FC<{ valor: number; onChange: (valor: number) => void }> = ({ valor, onChange }) => (
  <div className="v3-puntaje" role="radiogroup" aria-label="Puntaje de 1 a 5">
    {[1, 2, 3, 4, 5].map((puntaje) => (
      <button
        key={puntaje}
        type="button"
        role="radio"
        aria-checked={valor === puntaje}
        aria-label={`${puntaje} de 5`}
        className={puntaje <= valor ? 'v3-puntaje-btn is-on' : 'v3-puntaje-btn'}
        onClick={() => onChange(puntaje)}
      >
        ★
      </button>
    ))}
    <span className="v3-muted">{valor ? `${valor} / 5` : 'Elegí un puntaje'}</span>
  </div>
);

export const Vacio: React.FC<{ titulo: string; children?: ReactNode }> = ({ titulo, children }) => (
  <div className="v3-vacio">
    <strong>{titulo}</strong>
    {children ? <p>{children}</p> : null}
  </div>
);

export const Dato: React.FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <div className="v3-dato">
    <span>{label}</span>
    <strong>{children}</strong>
  </div>
);
