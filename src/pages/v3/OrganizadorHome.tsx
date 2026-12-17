import { Link, Navigate } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import { ListaResenas } from '../../components/v3/Resenas';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, PillJornada } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { formatearFecha, formatearPesos, perteneceAOrganizacion, totalJornada } from '../../lib/v3/types';

const OrganizadorHome: React.FC = () => {
  const { session, organizadores, jornadas, asignaciones, arbitros, calificaciones, actualizarOrganizador, listo } =
    useV3();

  if (!listo)
    return (
      <V3Shell rol="organizador">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  if (session.rol !== 'organizador' || !session.organizadorId) return <Navigate to="/" replace />;

  const org = organizadores.find((o) => o.id === session.organizadorId);
  if (!org) return <Navigate to="/" replace />;
  if (org.estado !== 'aprobado') {
    return (
      <V3Shell rol="organizador">
        <div className="v3-card">
          <h1 className="v3-card-title">Cuenta pendiente de aprobación</h1>
          <p className="v3-card-sub">
            Un administrador tiene que habilitar tu cuenta de organización antes de que puedas cargar jornadas.
          </p>
        </div>
      </V3Shell>
    );
  }

  const mias = jornadas.filter((j) => perteneceAOrganizacion(j, org));
  const abiertas = mias.filter((j) => !['realizada', 'cancelada'].includes(j.estado));
  const cerradas = mias.filter((j) => ['realizada', 'cancelada'].includes(j.estado));

  const nombreArbitro = (jornadaId: string) => {
    const asig = asignaciones.find((a) => a.jornadaId === jornadaId);
    if (!asig) return null;
    const a = arbitros.find((x) => x.id === asig.arbitroId);
    return a ? `${a.nombre} ${a.apellido}`.trim() : null;
  };

  const misResenas = calificaciones
    .filter(
      (item) =>
        item.autorRol === 'arbitro' &&
        (item.receptorId === `org:${org.id}` || mias.some((jornada) => jornada.id === item.jornadaId)),
    )
    .map((item) => ({
      id: item.id,
      puntaje: item.puntaje,
      comentario: item.comentario,
      autorNombre: item.autorNombre,
      autorRol: item.autorRol,
      fecha: item.createdAt,
      contexto: jornadas.find((jornada) => jornada.id === item.jornadaId)?.torneo,
    }));

  return (
    <V3Shell rol="organizador">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Hola, {org?.nombre ?? 'organización'}</h1>
          <p className="v3-card-sub">Cargá jornadas y seguí el estado de cada una.</p>
        </div>
        <Link className="v3-btn v3-btn--accent" to="/organizador/nueva">
          + Nueva jornada
        </Link>
      </div>

      <div className="v3-split v3-mb">
        <section className="v3-card">
          <div className="v3-arbitro-row">
            <Avatar nombre={org.nombre} foto={org.fotoUrl} />
            <div className="v3-arbitro-info">
              <strong>{org.nombre}</strong>
              <p>Cuenta de organización aprobada</p>
            </div>
          </div>
          <div className="v3-mt">
            <FotoPicker
              valor={org.fotoUrl}
              nombre={org.nombre}
              onChange={(fotoUrl) => void actualizarOrganizador(org.id, { fotoUrl })}
            />
          </div>
        </section>
        <section className="v3-card">
          <h2 className="v3-card-title">Reseñas de árbitros</h2>
          <p className="v3-card-sub">Lo que dicen los árbitros que trabajaron con ustedes.</p>
          <div className="v3-mt">
            <ListaResenas resenas={misResenas} vacio="Todavía no recibieron calificaciones de árbitros." />
          </div>
        </section>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Mis jornadas</span>
          <strong>{mias.length}</strong>
          <small>total cargadas</small>
        </div>
        <div className="v3-kpi">
          <span>Activas</span>
          <strong>{abiertas.length}</strong>
          <small>en curso</small>
        </div>
        <div className="v3-kpi">
          <span>Realizadas</span>
          <strong>{mias.filter((j) => j.estado === 'realizada').length}</strong>
          <small>cerradas</small>
        </div>
      </div>

      <h2 className="v3-card-title">Jornadas activas</h2>
      <div className="v3-stack v3-mt">
        {abiertas.map((j) => (
          <article key={j.id} className="v3-card">
            <div className="v3-jornada-top">
              <div>
                <h2>{j.torneo}</h2>
                <p>
                  {formatearFecha(j.fecha)} {j.hora} · {j.cancha}
                </p>
              </div>
              <PillJornada estado={j.estado} />
            </div>
            <div className="v3-jornada-meta">
              <span>
                {j.modalidad} · {j.categoria}
              </span>
              <span>{j.cantidadPartidos} partidos</span>
              <span>Total: {formatearPesos(totalJornada(j))}</span>
              <span className="v3-muted">Árbitro: {nombreArbitro(j.id) ?? 'Sin asignar'}</span>
            </div>
            <div className="v3-jornada-foot">
              <span className="v3-code">{j.codigo}</span>
              <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${j.codigo}`}>
                Ver detalle / calificar
              </Link>
            </div>
          </article>
        ))}
        {!abiertas.length ? (
          <div className="v3-vacio">
            <strong>No tenés jornadas activas</strong>
            <p>Cargá una jornada para que los árbitros puedan postularse.</p>
            <Link className="v3-btn v3-btn--primary v3-mt" to="/organizador/nueva">
              + Nueva jornada
            </Link>
          </div>
        ) : null}
      </div>

      {cerradas.length ? (
        <>
          <h2 className="v3-card-title v3-mt">Cerradas</h2>
          <div className="v3-stack v3-mt">
            {cerradas.map((j) => (
              <article key={j.id} className="v3-card">
                <div className="v3-jornada-top">
                  <div>
                    <h2>{j.torneo}</h2>
                    <p>
                      {formatearFecha(j.fecha)} {j.hora} · {j.cancha}
                    </p>
                  </div>
                  <PillJornada estado={j.estado} />
                </div>
                <div className="v3-jornada-foot">
                  <span className="v3-muted">Árbitro: {nombreArbitro(j.id) ?? '—'}</span>
                  <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${j.codigo}`}>
                    Ver detalle
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </V3Shell>
  );
};

export default OrganizadorHome;
