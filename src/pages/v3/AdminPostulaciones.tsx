import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { NOMBRES_ESTADO_ARBITRO, formatearFecha, type EstadoPostulacion } from '../../lib/v3/types';

const TONO_POSTULACION: Record<EstadoPostulacion, string> = {
  pendiente: 'wait',
  elegida: 'ok',
  descartada: 'neutral',
};

const ETIQUETA_POSTULACION: Record<EstadoPostulacion, string> = {
  pendiente: 'Pendiente',
  elegida: 'Elegido',
  descartada: 'Descartado',
};

const AdminPostulaciones: React.FC = () => {
  const { session, postulaciones, jornadas, arbitros, listo } = useV3();

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando postulaciones.</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const ordenadas = [...postulaciones].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const estadoVisible = (postulacion: (typeof postulaciones)[number]) => {
    const jornada = jornadas.find((item) => item.id === postulacion.jornadaId);
    const abierta = Boolean(jornada && (jornada.estado === 'publicada' || jornada.estado === 'asignada'));
    if (postulacion.estado === 'pendiente' && !abierta) {
      return { etiqueta: 'Fuera de plazo', tono: 'neutral', cuentaPendiente: false };
    }
    return {
      etiqueta: ETIQUETA_POSTULACION[postulacion.estado],
      tono: TONO_POSTULACION[postulacion.estado],
      cuentaPendiente: postulacion.estado === 'pendiente',
    };
  };
  const pendientes = postulaciones.filter((item) => estadoVisible(item).cuentaPendiente).length;
  const elegidas = postulaciones.filter((item) => item.estado === 'elegida').length;
  const descartadas = postulaciones.filter((item) => item.estado === 'descartada').length;

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Postulaciones</h1>
          <p className="v3-card-sub">
            Todos los árbitros que se postularon, con el estado de su jornada y de la postulación.
          </p>
        </div>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{postulaciones.length}</strong>
          <small>postulaciones recibidas</small>
        </div>
        <div className="v3-kpi">
          <span>Pendientes</span>
          <strong>{pendientes}</strong>
          <small>en jornadas abiertas</small>
        </div>
        <div className="v3-kpi">
          <span>Elegidas</span>
          <strong>{elegidas}</strong>
          <small>árbitros seleccionados</small>
        </div>
        <div className="v3-kpi">
          <span>Descartadas</span>
          <strong>{descartadas}</strong>
          <small>fuera de la selección</small>
        </div>
      </div>

      <div className="v3-stack">
        {ordenadas.map((postulacion) => {
          const jornada = jornadas.find((item) => item.id === postulacion.jornadaId);
          const arbitro = arbitros.find((item) => item.id === postulacion.arbitroId);
          const estado = estadoVisible(postulacion);
          return (
            <article key={postulacion.id} className="v3-card">
              <div className="v3-arbitro-row">
                {arbitro ? (
                  <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} foto={arbitro.fotoUrl} />
                ) : (
                  <Avatar nombre="?" />
                )}
                <div className="v3-arbitro-info">
                  <strong>
                    {arbitro ? `${arbitro.nombre} ${arbitro.apellido}`.trim() : 'Árbitro no disponible'}
                    {arbitro ? (
                      <Pill tono={arbitro.estado === 'aprobado' ? 'ok' : 'wait'}>
                        {NOMBRES_ESTADO_ARBITRO[arbitro.estado]}
                      </Pill>
                    ) : null}
                  </strong>
                  <p>{arbitro?.email || 'Sin email'}</p>
                  {arbitro ? (
                    <p>
                      {arbitro.zona} · {arbitro.modalidades.join(', ') || 'Sin modalidades'}
                    </p>
                  ) : null}
                </div>
                <div className="v3-copy">
                  <Pill tono={estado.tono}>{estado.etiqueta}</Pill>
                </div>
              </div>

              <div className="v3-jornada-foot">
                <div>
                  <strong>{jornada ? jornada.torneo : 'Jornada no disponible'}</strong>
                  <p className="v3-small v3-muted">
                    {jornada
                      ? `${jornada.codigo} · ${formatearFecha(jornada.fecha)} ${jornada.hora} · ${jornada.organizador}`
                      : 'La jornada ya no existe.'}
                  </p>
                  {postulacion.mensaje ? <p className="v3-small">“{postulacion.mensaje}”</p> : null}
                </div>
                <div className="v3-copy">
                  {jornada ? <PillJornada estado={jornada.estado} /> : null}
                  {jornada ? (
                    <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/admin/jornada/${jornada.id}`}>
                      Ver jornada
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
        {!ordenadas.length ? (
          <Vacio titulo="Todavía no hay postulaciones">
            Cuando un árbitro se postule a una jornada, va a aparecer acá.
          </Vacio>
        ) : null}
      </div>
    </V3Shell>
  );
};

export default AdminPostulaciones;
