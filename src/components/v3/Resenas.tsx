import { formatearFecha, type AutorCalificacion } from '../../lib/v3/types';

import { Estrellas } from './ui';

export interface ResenaVista {
  id: string;
  puntaje: number;
  comentario: string;
  autorNombre: string;
  autorRol: AutorCalificacion;
  fecha: string;
  contexto?: string;
}

const ETIQUETA_AUTOR: Record<AutorCalificacion, string> = {
  organizador: 'Organización',
  arbitro: 'Árbitro',
};

export const ResenaCard: React.FC<{ resena: ResenaVista }> = ({ resena }) => (
  <article className="v3-resena">
    <div className="v3-resena-top">
      <div>
        <strong>{resena.autorNombre || 'Sin nombre'}</strong>
        <span className="v3-resena-rol">{ETIQUETA_AUTOR[resena.autorRol]}</span>
      </div>
      <Estrellas valor={resena.puntaje} />
    </div>
    <p className={resena.comentario ? 'v3-resena-texto' : 'v3-resena-texto v3-muted'}>
      {resena.comentario || 'Sin comentario.'}
    </p>
    <p className="v3-small v3-muted">
      {formatearFecha(resena.fecha.slice(0, 10))}
      {resena.contexto ? ` · ${resena.contexto}` : ''}
    </p>
  </article>
);

export const ListaResenas: React.FC<{
  resenas: ResenaVista[];
  vacio?: string;
  resumen?: boolean;
}> = ({ resenas, vacio = 'Todavía no hay reseñas.', resumen = true }) => {
  if (!resenas.length) {
    return <p className="v3-card-sub">{vacio}</p>;
  }
  const promedio = resenas.reduce((total, resena) => total + resena.puntaje, 0) / resenas.length;
  const ordenadas = [...resenas].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return (
    <div className="v3-resenas">
      {resumen ? (
        <div className="v3-resenas-resumen">
          <strong>{promedio.toFixed(1)}</strong>
          <div>
            <Estrellas valor={promedio} cantidad={resenas.length} />
            <span className="v3-small v3-muted">
              {resenas.length} reseña{resenas.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      ) : null}
      <div className="v3-resenas-lista">
        {ordenadas.map((resena) => (
          <ResenaCard key={resena.id} resena={resena} />
        ))}
      </div>
    </div>
  );
};
