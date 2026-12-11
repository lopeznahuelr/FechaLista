import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import AppShell, { EstadoPill } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { formatearDinero, formatearFecha } from '../lib/seed';

const PartidoOrganizador: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { partidos, arbitros, postulaciones, asignaciones, elegir, listo } = useApp();
  const [problema, setProblema] = useState('');

  const elegirArbitro = async (postulacionId: string) => {
    setProblema('');
    try {
      await elegir(id ?? '', postulacionId);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos elegir al árbitro.');
    }
  };

  const partido = partidos.find((p) => p.id === id);
  const postulantes = useMemo(
    () =>
      postulaciones
        .filter((p) => p.partidoId === id && p.estado !== 'descartado')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [postulaciones, id],
  );
  const asignacion = asignaciones.find((a) => a.partidoId === id);
  const elegido = arbitros.find((a) => a.id === asignacion?.arbitroId);

  if (listo && !partido) return <Navigate to="/organizador" replace />;
  if (!partido) return null;

  return (
    <AppShell roleLabel="Organizador" roleTone="organizador">
      <Link to="/organizador" className="back-link">
        ← Volver a mis partidos
      </Link>

      <section className="match-hero">
        <div>
          <p className="fl-eyebrow">{partido.torneo}</p>
          <h1 className="dash-title">
            {partido.categoria} · {partido.modalidad}
          </h1>
          <p className="fl-lead">
            {formatearFecha(partido.fecha)} a las {partido.hora} hs · {partido.cancha}
          </p>
        </div>
        <EstadoPill estado={partido.estado} />
      </section>

      <div className="info-grid">
        <div className="info-cell">
          <span>Zona</span>
          <strong>{partido.zona}</strong>
        </div>
        <div className="info-cell">
          <span>Honorario</span>
          <strong>{formatearDinero(partido.honorario)}</strong>
        </div>
        <div className="info-cell">
          <span>Postulantes</span>
          <strong>{postulantes.length}</strong>
        </div>
        <div className="info-cell">
          <span>Estado</span>
          <strong>
            {partido.estado === 'publicado'
              ? 'Buscando árbitro'
              : partido.estado === 'asignado'
                ? 'Esperando confirmación'
                : 'Fecha confirmada'}
          </strong>
        </div>
      </div>

      {partido.notas && (
        <div className="panel panel--soft">
          <p className="fl-eyebrow">Notas</p>
          <p className="panel-text">{partido.notas}</p>
        </div>
      )}

      {asignacion && elegido && (
        <div className={`asignacion-banner ${asignacion.estado === 'confirmada' ? 'is-ok' : 'is-wait'}`}>
          <div className="asignacion-avatar">
            {elegido.nombre
              .split(' ')
              .map((parte) => parte[0])
              .join('')}
          </div>
          <div>
            <p className="fl-eyebrow">{asignacion.estado === 'confirmada' ? 'Fecha confirmada' : 'Árbitro elegido'}</p>
            <strong>{elegido.nombre}</strong>
            <span>
              {asignacion.estado === 'confirmada'
                ? 'Confirmó la convocatoria. La fecha ya está cubierta.'
                : 'Le enviamos la convocatoria. Falta que confirme para cerrar la fecha.'}
            </span>
          </div>
          <Link to="/arbitro" className="fl-btn fl-btn--ghost">
            Ver del lado del árbitro
          </Link>
        </div>
      )}

      <section className="dash-section">
        <div className="section-head">
          <h2>Postulantes</h2>
          <span className="fl-muted section-note">Elegí uno. Los demás quedan descartados automáticamente.</span>
        </div>

        {problema && <p className="form-error">{problema}</p>}

        {postulantes.length === 0 ? (
          <div className="empty-state">
            <strong>Todavía no hay postulaciones.</strong>
            <p>Compartí el partido o esperá unos minutos: los árbitros de la zona reciben la convocatoria.</p>
          </div>
        ) : (
          <div className="postulantes">
            {postulantes.map((postulacion) => {
              const arbitro = arbitros.find((a) => a.id === postulacion.arbitroId);
              if (!arbitro) return null;
              const esElegido = asignacion?.arbitroId === arbitro.id;
              return (
                <article key={postulacion.id} className={`postulante ${esElegido ? 'is-elegido' : ''}`}>
                  <div className="postulante-avatar">
                    {arbitro.nombre
                      .split(' ')
                      .map((parte) => parte[0])
                      .join('')}
                  </div>
                  <div className="postulante-body">
                    <div className="postulante-head">
                      <strong>{arbitro.nombre}</strong>
                      {esElegido && <span className="pill pill--elegido">Elegido</span>}
                    </div>
                    <p className="fl-muted postulante-meta">
                      {arbitro.zona} · {arbitro.experiencia} años de experiencia · {arbitro.modalidades.join(' / ')}
                    </p>
                    <p className="postulante-msg">“{postulacion.mensaje}”</p>
                  </div>
                  <button
                    type="button"
                    className="fl-btn fl-btn--primary postulante-btn"
                    disabled={esElegido || partido.estado !== 'publicado'}
                    onClick={() => void elegirArbitro(postulacion.id)}
                  >
                    {esElegido ? 'Elegido ✓' : 'Elegir árbitro'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
};

export default PartidoOrganizador;
