import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';

import AppShell, { EstadoPill } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { formatearDinero, formatearFecha } from '../lib/seed';

const ArbitroPanel: React.FC = () => {
  const { session, arbitros, partidos, postulaciones, asignaciones, postularse, confirmar, listo } = useApp();
  const location = useLocation();

  const [mensajes, setMensajes] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [problema, setProblema] = useState('');

  // Solo redirige si seguimos en /arbitro: durante la transición de salida la
  // ubicación ya cambió y un <Navigate> acá rompería el cambio de rol.
  if (listo && session.rol !== 'arbitro' && location.pathname === '/arbitro') {
    return <Navigate to="/ingresar" replace />;
  }

  const arbitro = arbitros.find((a) => a.id === session.arbitroId);
  // Si el perfil ya no existe (por ejemplo, tras limpiar la demo en Supabase),
  // volvemos al selector de rol en lugar de mostrar una pantalla vacía.
  if (!arbitro) {
    return listo ? <Navigate to="/ingresar" replace /> : null;
  }

  const misPostulaciones = postulaciones.filter((p) => p.arbitroId === arbitro.id);
  const misAsignaciones = asignaciones.filter((a) => a.arbitroId === arbitro.id);
  const porConfirmar = misAsignaciones.filter((a) => a.estado === 'pendiente');
  const confirmadas = misAsignaciones.filter((a) => a.estado === 'confirmada');

  const disponibles = partidos.filter(
    (p) => p.estado === 'publicado' && !misPostulaciones.some((post) => post.partidoId === p.id),
  );

  const yaPostulado = (partidoId: string) => misPostulaciones.some((p) => p.partidoId === partidoId);

  const enviarPostulacion = async (partidoId: string) => {
    setEnviando(partidoId);
    setProblema('');
    try {
      await postularse(partidoId, arbitro.id, mensajes[partidoId] ?? '');
      setMensajes((m) => ({ ...m, [partidoId]: '' }));
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos enviar la postulación.');
    } finally {
      setEnviando(null);
    }
  };

  const confirmarAsignacion = async (partidoId: string) => {
    setConfirmando(partidoId);
    setProblema('');
    try {
      await confirmar(partidoId, arbitro.id);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos confirmar la asistencia.');
    } finally {
      setConfirmando(null);
    }
  };

  return (
    <AppShell roleLabel="Árbitro" roleTone="arbitro">
      <section className="dash-head">
        <div className="ref-head">
          <span className="ref-avatar">
            {arbitro.nombre
              .split(' ')
              .map((parte) => parte[0])
              .join('')}
          </span>
          <div>
            <p className="fl-eyebrow">Panel del árbitro</p>
            <h1 className="dash-title">Hola, {arbitro.nombre.split(' ')[0]}</h1>
            <p className="fl-lead">
              {arbitro.zona} · {arbitro.experiencia} años de experiencia · {arbitro.modalidades.join(' / ')}
            </p>
          </div>
        </div>
        <Link to="/organizador" className="app-switch">
          Ver como organizador →
        </Link>
      </section>

      {problema && <p className="form-error">{problema}</p>}

      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-value">{misPostulaciones.length}</span>
          <span className="stat-label">
            {misPostulaciones.length === 1 ? 'postulación enviada' : 'postulaciones enviadas'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{porConfirmar.length}</span>
          <span className="stat-label">por confirmar</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{confirmadas.length}</span>
          <span className="stat-label">{confirmadas.length === 1 ? 'fecha confirmada' : 'fechas confirmadas'}</span>
        </div>
      </div>

      {porConfirmar.length > 0 && (
        <section className="dash-section">
          <div className="section-head">
            <h2>Te eligieron · confirmá la fecha</h2>
          </div>
          <div className="match-list">
            {porConfirmar.map((asignacion) => {
              const partido = partidos.find((p) => p.id === asignacion.partidoId);
              if (!partido) return null;
              return (
                <article key={asignacion.id} className="match-card is-highlight">
                  <div className="match-date">
                    <strong>{formatearFecha(partido.fecha)}</strong>
                    <span>{partido.hora} hs</span>
                  </div>
                  <div className="match-body">
                    <div className="match-title-row">
                      <h3>
                        {partido.torneo} · {partido.categoria}
                      </h3>
                      <EstadoPill estado="asignado" />
                    </div>
                    <p className="match-meta">
                      {partido.modalidad} · {partido.cancha} · {partido.zona}
                    </p>
                    <div className="match-foot">
                      <span>{formatearDinero(partido.honorario)}</span>
                      <span>Te falta confirmar para cerrar la fecha</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="fl-btn fl-btn--accent"
                    disabled={confirmando === partido.id}
                    onClick={() => void confirmarAsignacion(partido.id)}
                  >
                    {confirmando === partido.id ? 'Confirmando…' : 'Confirmar asistencia'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {confirmadas.length > 0 && (
        <section className="dash-section">
          <div className="section-head">
            <h2>Fechas confirmadas</h2>
          </div>
          <div className="match-list">
            {confirmadas.map((asignacion) => {
              const partido = partidos.find((p) => p.id === asignacion.partidoId);
              if (!partido) return null;
              return (
                <article key={asignacion.id} className="match-card is-done">
                  <div className="match-date">
                    <strong>{formatearFecha(partido.fecha)}</strong>
                    <span>{partido.hora} hs</span>
                  </div>
                  <div className="match-body">
                    <div className="match-title-row">
                      <h3>
                        {partido.torneo} · {partido.categoria}
                      </h3>
                      <EstadoPill estado="confirmado" />
                    </div>
                    <p className="match-meta">
                      {partido.modalidad} · {partido.cancha} · {partido.zona}
                    </p>
                    <div className="match-foot">
                      <span>{formatearDinero(partido.honorario)}</span>
                      <span>Confirmaste tu asistencia ✓</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="dash-section">
        <div className="section-head">
          <h2>Partidos disponibles</h2>
          <span className="fl-muted section-note">
            {disponibles.length} convocatoria
            {disponibles.length === 1 ? '' : 's'} en tu red
          </span>
        </div>

        {disponibles.length === 0 ? (
          <div className="empty-state">
            <strong>Estás al día.</strong>
            <p>No hay partidos abiertos para postularte. Cuando un organizador publique uno, aparece acá.</p>
          </div>
        ) : (
          <div className="match-list">
            {disponibles.map((partido) => {
              const postulados = postulaciones.filter(
                (p) => p.partidoId === partido.id && p.estado !== 'descartado',
              ).length;
              return (
                <article key={partido.id} className="match-card match-card--stack">
                  <div className="match-date">
                    <strong>{formatearFecha(partido.fecha)}</strong>
                    <span>{partido.hora} hs</span>
                  </div>
                  <div className="match-body">
                    <div className="match-title-row">
                      <h3>
                        {partido.torneo} · {partido.categoria}
                      </h3>
                      <EstadoPill estado={partido.estado} />
                    </div>
                    <p className="match-meta">
                      {partido.modalidad} · {partido.cancha} · {partido.zona}
                    </p>
                    <div className="match-foot">
                      <span>{formatearDinero(partido.honorario)}</span>
                      <span>
                        {postulados} postulante{postulados === 1 ? '' : 's'}
                      </span>
                    </div>
                    {partido.notas && <p className="match-notes">{partido.notas}</p>}
                    <div className="postular-row">
                      <input
                        type="text"
                        className="postular-input"
                        placeholder="Mensaje corto para el organizador (opcional)"
                        value={mensajes[partido.id] ?? ''}
                        onChange={(e) =>
                          setMensajes((m) => ({
                            ...m,
                            [partido.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="fl-btn fl-btn--primary"
                        disabled={enviando === partido.id || yaPostulado(partido.id)}
                        onClick={() => void enviarPostulacion(partido.id)}
                      >
                        {enviando === partido.id
                          ? 'Enviando…'
                          : yaPostulado(partido.id)
                            ? 'Postulación enviada ✓'
                            : 'Postularme'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="dash-section">
        <div className="section-head">
          <h2>Mis postulaciones</h2>
        </div>
        {misPostulaciones.length === 0 ? (
          <p className="fl-muted">Todavía no te postulaste a ningún partido.</p>
        ) : (
          <div className="simple-list">
            {misPostulaciones.map((postulacion) => {
              const partido = partidos.find((p) => p.id === postulacion.partidoId);
              if (!partido) return null;
              return (
                <div key={postulacion.id} className="simple-row">
                  <div>
                    <strong>
                      {partido.torneo} · {partido.categoria}
                    </strong>
                    <span>
                      {formatearFecha(partido.fecha)} · {partido.hora} hs · {partido.cancha}
                    </span>
                  </div>
                  <span className={`pill pill--post-${postulacion.estado}`}>
                    {postulacion.estado === 'pendiente'
                      ? 'En revisión'
                      : postulacion.estado === 'elegido'
                        ? 'Te eligieron'
                        : 'No elegido'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
};

export default ArbitroPanel;
