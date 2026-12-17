import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { PillJornada } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { formatearFecha, formatearPesos, totalJornada, type Jornada } from '../../lib/v3/types';

const JornadaCard: React.FC<{ jornada: Jornada; postulantes: number }> = ({ jornada, postulantes }) => {
  const [copiado, setCopiado] = useState(false);
  const link = `${window.location.origin}/j/${jornada.codigo}`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el link:', link);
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
        <span className="v3-tag">Total: {formatearPesos(totalJornada(jornada))}</span>
        {jornada.urgencia ? <span className="v3-tag v3-tag--urgente">Urgente</span> : null}
        <span className="v3-code">{jornada.codigo}</span>
      </div>

      <div className="v3-jornada-foot">
        <span className="v3-muted v3-small">
          {postulantes === 0 ? 'Sin postulaciones' : `${postulantes} postulación${postulantes === 1 ? '' : 'es'}`}
        </span>
        <div className="v3-copy">
          <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={copiar}>
            {copiado ? 'Copiado' : 'Copiar link'}
          </button>
          <Link className="v3-btn v3-btn--sm v3-btn--primary" to={`/admin/jornada/${jornada.id}`}>
            Abrir
          </Link>
        </div>
      </div>
    </article>
  );
};

const AdminJornadas: React.FC = () => {
  const { session, jornadas, postulaciones, calificaciones, arbitros, listo } = useV3();

  const promedio = useMemo(() => {
    if (!calificaciones.length) return null;
    return calificaciones.reduce((total, item) => total + item.puntaje, 0) / calificaciones.length;
  }, [calificaciones]);

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const abiertas = jornadas.filter((jornada) => !['realizada', 'cancelada'].includes(jornada.estado));
  const cerradas = [...jornadas]
    .filter((jornada) => ['realizada', 'cancelada'].includes(jornada.estado))
    .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));

  const buscando = jornadas.filter((jornada) => jornada.estado === 'publicada').length;
  const porConfirmar = jornadas.filter((jornada) => jornada.estado === 'asignada').length;
  const confirmadas = jornadas.filter((jornada) => jornada.estado === 'confirmada').length;
  const realizadas = jornadas.filter((jornada) => jornada.estado === 'realizada').length;
  const pendientesAprobar = arbitros.filter((a) => a.estado === 'pendiente').length;
  const aprobados = arbitros.filter((a) => a.estado === 'aprobado').length;
  const postulacionesPendientes = postulaciones.filter((p) => {
    if (p.estado !== 'pendiente') return false;
    const j = jornadas.find((x) => x.id === p.jornadaId);
    return j && (j.estado === 'publicada' || j.estado === 'asignada');
  }).length;

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Panel</h1>
          <p className="v3-card-sub">Hola, {session.adminNombre || 'Administrador'}. Resumen de la operación.</p>
        </div>
        <Link className="v3-btn v3-btn--accent" to="/admin/nueva">
          + Nueva jornada
        </Link>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Jornadas activas</span>
          <strong>{abiertas.length}</strong>
          <small>publicadas, asignadas o confirmadas</small>
        </div>
        <div className="v3-kpi">
          <span>Buscando árbitro</span>
          <strong>{buscando}</strong>
          <small>sin asignar</small>
        </div>
        <div className="v3-kpi">
          <span>Por confirmar</span>
          <strong>{porConfirmar}</strong>
          <small>árbitro elegido, falta confirmación</small>
        </div>
        <div className="v3-kpi">
          <span>Confirmadas</span>
          <strong>{confirmadas}</strong>
          <small>listas para jugarse</small>
        </div>
        <div className="v3-kpi">
          <span>Realizadas</span>
          <strong>{realizadas}</strong>
          <small>jornadas cerradas</small>
        </div>
        <div className="v3-kpi">
          <span>Postulaciones pendientes</span>
          <strong>{postulacionesPendientes}</strong>
          <small>
            en jornadas abiertas{' '}
            <Link to="/admin/postulaciones" className="v3-link">
              Ver todas
            </Link>
          </small>
        </div>
        <div className="v3-kpi">
          <span>Árbitros aprobados</span>
          <strong>{aprobados}</strong>
          <small>{pendientesAprobar > 0 ? `${pendientesAprobar} pendiente(s) de validar` : 'sin pendientes'}</small>
        </div>
        <div className="v3-kpi">
          <span>Calificación promedio</span>
          <strong>{promedio === null ? '-' : promedio.toFixed(1)}</strong>
          <small>{promedio === null ? 'sin calificaciones' : 'promedio general sobre 5'}</small>
        </div>
      </div>

      {pendientesAprobar > 0 ? (
        <div className="v3-alert v3-alert--info v3-mb">
          Tenés <strong>{pendientesAprobar}</strong> árbitro{pendientesAprobar === 1 ? '' : 's'} pendiente
          {pendientesAprobar === 1 ? '' : 's'} de validación.{' '}
          <Link to="/admin/usuarios?tipo=arbitros" className="v3-link">
            Revisar usuarios
          </Link>
        </div>
      ) : null}

      <h2 className="v3-card-title">Jornadas</h2>
      <div className="v3-stack v3-mt">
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
            <strong>No hay jornadas activas</strong>
            <p>Creá una jornada para empezar a recibir postulaciones.</p>
            <Link className="v3-btn v3-btn--primary v3-mt" to="/admin/nueva">
              + Nueva jornada
            </Link>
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
