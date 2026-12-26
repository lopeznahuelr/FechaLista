import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Estrellas, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { calificacionesRecibidasArbitro, formatearMesAnio } from '../../lib/v3/types';

const ArbitroCalificaciones: React.FC = () => {
  const { session, arbitros, calificaciones, listo } = useV3();

  if (!listo) {
    return (
      <V3Shell rol="arbitro" compacto>
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }

  const arbitro = arbitros.find((item) => item.id === session.arbitroId);
  if (session.rol !== 'arbitro' || !arbitro) return <Navigate to="/" replace />;

  const recibidas = calificacionesRecibidasArbitro(arbitro.id, calificaciones);
  const promedio = recibidas.length
    ? recibidas.reduce((total, calificacion) => total + calificacion.puntaje, 0) / recibidas.length
    : null;

  return (
    <V3Shell rol="arbitro" compacto>
      <Link to="/arbitro" className="v3-link">
        ← Volver a mi panel
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">Calificaciones</h1>
          <p className="v3-card-sub">
            Promedio de las calificaciones que recibiste de las organizaciones con las que trabajaste.
          </p>
        </div>
      </div>

      <section className="v3-card">
        <div className="v3-resenas-resumen">
          <strong>{promedio === null ? '—' : promedio.toFixed(1)}</strong>
          <div>
            <Estrellas valor={promedio} cantidad={recibidas.length} />
            <span className="v3-small v3-muted">
              {recibidas.length} calificación{recibidas.length === 1 ? '' : 'es'}
            </span>
          </div>
        </div>

        {recibidas.length ? (
          <div className="v3-resenas-lista v3-mt">
            {recibidas.map((calificacion) => (
              <article key={calificacion.id} className="v3-resena v3-resena--compacta">
                <div className="v3-resena-top v3-resena-top--sin-autor">
                  <Estrellas valor={calificacion.puntaje} />
                </div>
                <p className={calificacion.comentario ? 'v3-resena-texto' : 'v3-resena-texto v3-muted'}>
                  {calificacion.comentario || 'Sin comentario.'}
                </p>
                <p className="v3-small v3-muted">{formatearMesAnio(calificacion.createdAt)}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="v3-mt">
            <Vacio titulo="Todavía no tenés calificaciones">
              Cuando una organización califique una jornada realizada, va a aparecer acá.
            </Vacio>
          </div>
        )}
      </section>
    </V3Shell>
  );
};

export default ArbitroCalificaciones;
