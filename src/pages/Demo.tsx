import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';

const Demo: React.FC = () => {
  const { session, arbitros, partidos, postulaciones, asignaciones, resetDemo, error } = useApp();
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [reseteando, setReseteando] = useState(false);
  const [problemaReset, setProblemaReset] = useState('');

  const confirmadas = asignaciones.filter((a) => a.estado === 'confirmada');
  const pendientes = postulaciones.filter((p) => p.estado === 'pendiente');

  const reset = async () => {
    setReseteando(true);
    setProblemaReset('');
    try {
      await resetDemo();
      setConfirmandoReset(false);
    } catch (falla) {
      setProblemaReset(falla instanceof Error ? falla.message : 'No pudimos reiniciar la demo.');
    } finally {
      setReseteando(false);
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen className="fl-page">
        <div className="app-shell">
          <header className="app-top">
            <Link to="/" className="app-logo" aria-label="FechaLista — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
            </Link>
            <Link to="/" className="app-switch">
              Volver al sitio
            </Link>
          </header>

          <main className="app-main fl-container">
            <p className="fl-eyebrow">Panel de demo</p>
            <h1 className="dash-title">Así está la red ahora</h1>
            <p className="fl-lead">
              {isSupabaseConfigured
                ? 'Los mismos datos que ves en la app de Android y en la web. Todo se guarda en Supabase y se actualiza cuando cambia el estado de un partido.'
                : 'Datos de demo guardados en este dispositivo. El ciclo completo funciona acá y no necesita conexión.'}
            </p>

            {error && <p className="form-error">{error}</p>}

            <div className="stat-row stat-row--demo">
              <div className="stat-card">
                <span className="stat-value">{arbitros.length}</span>
                <span className="stat-label">{arbitros.length === 1 ? 'árbitro en la red' : 'árbitros en la red'}</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{partidos.length}</span>
                <span className="stat-label">
                  {partidos.length === 1 ? 'partido publicado' : 'partidos publicados'}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{postulaciones.length}</span>
                <span className="stat-label">{postulaciones.length === 1 ? 'postulación' : 'postulaciones'}</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{confirmadas.length}</span>
                <span className="stat-label">
                  {confirmadas.length === 1 ? 'fecha confirmada' : 'fechas confirmadas'}
                </span>
              </div>
            </div>

            <div className="demo-grid">
              <section className="panel">
                <p className="fl-eyebrow">El caso que valida el MVP</p>
                <h2 className="panel-title">Elección no es confirmación.</h2>
                <ol className="flow">
                  <li>
                    <span className="flow-num">1</span>
                    <div>
                      <strong>El organizador publica la fecha.</strong>
                      <p>
                        {partidos.filter((p) => p.estado === 'publicado').length}{' '}
                        {partidos.filter((p) => p.estado === 'publicado').length === 1
                          ? 'partido abierto esperando árbitro'
                          : 'partidos abiertos esperando árbitro'}
                        .
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="flow-num">2</span>
                    <div>
                      <strong>Los árbitros se postulan.</strong>
                      <p>
                        {pendientes.length}{' '}
                        {pendientes.length === 1 ? 'postulación pendiente' : 'postulaciones pendientes'} de revisión.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="flow-num">3</span>
                    <div>
                      <strong>El organizador elige y el árbitro confirma.</strong>
                      <p>
                        {asignaciones.filter((a) => a.estado === 'pendiente').length} esperando confirmación ·{' '}
                        {confirmadas.length} {confirmadas.length === 1 ? 'confirmada' : 'confirmadas'}.
                      </p>
                    </div>
                  </li>
                </ol>
                <div className="demo-cta">
                  <Link to="/organizador" className="fl-btn fl-btn--primary">
                    Abrir como organizador
                  </Link>
                  <Link to="/arbitro" className="fl-btn fl-btn--ghost">
                    Abrir como árbitro
                  </Link>
                </div>
              </section>

              <aside className="panel panel--soft demo-side">
                <p className="fl-eyebrow">Estado técnico</p>
                <dl className="kv">
                  <div>
                    <dt>Backend</dt>
                    <dd>{isSupabaseConfigured ? 'Supabase · sesión anónima' : 'Datos locales de demo'}</dd>
                  </div>
                  <div>
                    <dt>Sincronización</dt>
                    <dd>{isSupabaseConfigured ? 'Web ↔ Android cada 3 s' : 'Solo en este dispositivo'}</dd>
                  </div>
                  <div>
                    <dt>Rol activo</dt>
                    <dd>{session.rol ?? 'sin sesión'}</dd>
                  </div>
                  <div>
                    <dt>Plataforma</dt>
                    <dd>Web + Android (mismo código)</dd>
                  </div>
                  <div>
                    <dt>Datos</dt>
                    <dd>Solo ficción · sin datos reales</dd>
                  </div>
                </dl>

                {confirmandoReset ? (
                  <div className="reset-box">
                    <p>
                      {isSupabaseConfigured
                        ? 'Se restauran los dos partidos de ejemplo y se borran postulaciones y confirmaciones compartidas. Los perfiles de árbitro se mantienen.'
                        : 'Se reinician partidos, postulaciones y confirmaciones a los datos iniciales de la demo.'}
                    </p>
                    {problemaReset && <p className="form-error">{problemaReset}</p>}
                    <div className="reset-actions">
                      <button
                        type="button"
                        className="fl-btn fl-btn--danger"
                        onClick={() => void reset()}
                        disabled={reseteando}
                      >
                        {reseteando ? 'Reiniciando…' : 'Sí, reiniciar'}
                      </button>
                      <button type="button" className="fl-btn fl-btn--ghost" onClick={() => setConfirmandoReset(false)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="fl-btn fl-btn--ghost fl-btn--block"
                    onClick={() => setConfirmandoReset(true)}
                  >
                    Reiniciar datos de la demo
                  </button>
                )}
              </aside>
            </div>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Demo;
