import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { PillJornada } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { formatearFecha, formatearPesos, totalJornada, type Jornada } from '../../lib/v3/types';

const JornadaCard: React.FC<{ jornada: Jornada; postulantes: number }> = ({ jornada, postulantes }) => {
  const [copiado, setCopiado] = useState(false);
  const link = `${window.location.origin}/v3/j/${jornada.codigo}`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el link de la organización:', link);
    }
  };

  return (
    <article className="v3-card">
      <div className="v3-jornada-top">
        <div>
          <h2>{jornada.torneo}</h2>
          <p>
            {jornada.organizador} · {formatearFecha(jornada.fecha)} {jornada.hora}
          </p>
        </div>
        <PillJornada estado={jornada.estado} />
      </div>

      <div className="v3-jornada-meta">
        <span>
          <span className="v3-muted">Lugar:</span> {jornada.cancha || 'Sin definir'} ({jornada.zona})
        </span>
        <span>
          <span className="v3-muted">Formato:</span> {jornada.modalidad} · {jornada.categoria}
        </span>
        <span>
          <span className="v3-muted">Partidos:</span> {jornada.cantidadPartidos}
        </span>
      </div>

      <div className="v3-tags">
        <span className="v3-tag">Árbitro: {formatearPesos(jornada.honorarioArbitro)}</span>
        <span className="v3-tag">
          Total organización: {formatearPesos(totalJornada(jornada))} (incl. {formatearPesos(jornada.comisionFechaLisa)}
          )
        </span>
        {jornada.urgencia ? <span className="v3-tag v3-tag--urgente">Urgente</span> : null}
        <span className="v3-code">{jornada.codigo}</span>
      </div>

      <div className="v3-jornada-foot">
        <span className="v3-muted v3-small">
          {postulantes === 0 ? 'Sin postulaciones' : `${postulantes} postulación${postulantes === 1 ? '' : 'es'}`}
        </span>
        <div className="v3-copy">
          <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={copiar}>
            {copiado ? 'Link copiado' : 'Copiar link organización'}
          </button>
          <Link className="v3-btn v3-btn--sm v3-btn--primary" to={`/v3/admin/jornada/${jornada.id}`}>
            Abrir
          </Link>
        </div>
      </div>
    </article>
  );
};

const AdminJornadas: React.FC = () => {
  const { session, jornadas, postulaciones, calificaciones, listo } = useV3();

  const promedio = useMemo(() => {
    const recibidas = calificaciones.filter((item) => item.receptorRol === 'arbitro');
    if (!recibidas.length) return null;
    return recibidas.reduce((total, item) => total + item.puntaje, 0) / recibidas.length;
  }, [calificaciones]);

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando plataforma…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/v3" replace />;

  const abiertas = jornadas.filter((jornada) => !['realizada', 'cancelada'].includes(jornada.estado));
  const cerradas = [...jornadas]
    .filter((jornada) => ['realizada', 'cancelada'].includes(jornada.estado))
    .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));

  const sinArbitro = jornadas.filter((jornada) => jornada.estado === 'publicada').length;
  const confirmadas = jornadas.filter((jornada) => jornada.estado === 'confirmada').length;

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Jornadas</h1>
          <p className="v3-card-sub">
            Hola, {session.adminNombre}. De acá salen las propuestas que recibe la organización.
          </p>
        </div>
        <Link className="v3-btn v3-btn--accent" to="/v3/admin/nueva">
          + Nueva jornada
        </Link>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Propuestas activas</span>
          <strong>{abiertas.length}</strong>
          <small>publicadas, asignadas o confirmadas</small>
        </div>
        <div className="v3-kpi">
          <span>Buscando árbitro</span>
          <strong>{sinArbitro}</strong>
          <small>esperando postulaciones</small>
        </div>
        <div className="v3-kpi">
          <span>Confirmadas</span>
          <strong>{confirmadas}</strong>
          <small>con árbitro confirmado</small>
        </div>
        <div className="v3-kpi">
          <span>Promedio de árbitros</span>
          <strong>{promedio === null ? '—' : promedio.toFixed(1)}</strong>
          <small>{promedio === null ? 'sin calificaciones' : 'sobre 5 puntos'}</small>
        </div>
      </div>

      <div className="v3-stack">
        {abiertas.map((jornada) => (
          <JornadaCard
            key={jornada.id}
            jornada={jornada}
            postulantes={
              postulaciones.filter(
                (postulacion) => postulacion.jornadaId === jornada.id && postulacion.estado !== 'descartada',
              ).length
            }
          />
        ))}
        {!abiertas.length ? (
          <div className="v3-vacio">
            <strong>No hay propuestas activas</strong>
            <p>Creá la primera jornada para empezar a recibir postulaciones.</p>
          </div>
        ) : null}
      </div>

      {cerradas.length ? (
        <>
          <h2 className="v3-card-title v3-mt">Jornadas cerradas</h2>
          <div className="v3-stack v3-mt">
            {cerradas.map((jornada) => (
              <JornadaCard
                key={jornada.id}
                jornada={jornada}
                postulantes={
                  postulaciones.filter(
                    (postulacion) => postulacion.jornadaId === jornada.id && postulacion.estado !== 'descartada',
                  ).length
                }
              />
            ))}
          </div>
        </>
      ) : null}
    </V3Shell>
  );
};

export default AdminJornadas;
