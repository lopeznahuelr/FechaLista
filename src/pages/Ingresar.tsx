import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useApp } from '../context/AppContext';

const Ingresar: React.FC = () => {
  const { arbitros, crearPerfilDemo, entrarComoArbitro, entrarComoOrganizador, session, remoto, listo } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [elegido, setElegido] = useState(session.arbitroId ?? arbitros[0]?.id ?? '');
  const [creandoDemo, setCreandoDemo] = useState(false);
  const [problema, setProblema] = useState('');

  const candidato = session.arbitroId ?? session.userId ?? '';
  const miPerfil = remoto ? arbitros.find((arbitro) => arbitro.id === candidato) : null;

  const entrarOrganizador = () => {
    entrarComoOrganizador();
    navigate('/organizador');
  };

  const entrarArbitro = (arbitroId = elegido) => {
    if (!arbitroId) return;
    entrarComoArbitro(arbitroId);
    navigate('/arbitro');
  };

  const entrarConPerfilDemo = async () => {
    setCreandoDemo(true);
    setProblema('');
    try {
      await crearPerfilDemo();
      navigate('/arbitro');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear el perfil de demo.');
    } finally {
      setCreandoDemo(false);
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
            <p className="fl-eyebrow">Demo interactiva</p>
            <h1 className="ingresar-title">Elegí cómo querés probar la app.</h1>
            <p className="fl-lead ingresar-lead">
              Los dos roles funcionan en la app y en la web. Podés cambiar de rol cuando quieras sin cerrar sesión.
            </p>

            <div className="ingresar-grid">
              <section className="ingresar-card ingresar-card--org">
                <span className="ingresar-icon" aria-hidden="true">
                  🗓️
                </span>
                <h2>Organizador</h2>
                <p>
                  Publicá un partido, mirá quién se postula y elegí al árbitro. Después seguí la confirmación en tiempo
                  real.
                </p>
                <ul className="ingresar-list">
                  <li>Publicar fechas en 30 segundos</li>
                  <li>Comparar postulantes</li>
                  <li>Ver confirmación del árbitro</li>
                </ul>
                <button
                  type="button"
                  className="fl-btn fl-btn--accent fl-btn--block"
                  onClick={entrarOrganizador}
                  autoFocus={params.get('rol') === 'organizador'}
                >
                  Entrar como organizador
                </button>
              </section>

              <section className="ingresar-card">
                <span className="ingresar-icon" aria-hidden="true">
                  🟨
                </span>
                <h2>Árbitro</h2>
                <p>Elegí un perfil de la red, postulate a un partido y confirmá cuando el organizador te elija.</p>

                {remoto ? (
                  !listo ? (
                    <p className="fl-muted">Cargando tu perfil…</p>
                  ) : miPerfil ? (
                    <>
                      <div className="ingresar-refs" role="group" aria-label="Tu perfil de árbitro">
                        <div className="ingresar-ref is-active">
                          <span className="ingresar-avatar">
                            {miPerfil.nombre
                              .split(' ')
                              .map((parte) => parte[0])
                              .join('')}
                          </span>
                          <span>
                            <strong>{miPerfil.nombre}</strong>
                            <small>
                              {miPerfil.zona} · {miPerfil.experiencia} años
                            </small>
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="fl-btn fl-btn--primary fl-btn--block"
                        onClick={() => entrarArbitro(miPerfil.id)}
                      >
                        Continuar como {miPerfil.nombre.split(' ')[0]}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="fl-muted">
                        Todavía no tenés perfil en este dispositivo. Podés entrar con un perfil de demo o crearlo en 5
                        pasos.
                      </p>
                      <button
                        type="button"
                        className="fl-btn fl-btn--primary fl-btn--block"
                        onClick={() => void entrarConPerfilDemo()}
                        disabled={creandoDemo}
                      >
                        {creandoDemo ? 'Creando perfil…' : 'Entrar con perfil de demo'}
                      </button>
                      <Link to="/registro" className="ingresar-link">
                        O creá tu perfil en 5 pasos →
                      </Link>
                    </>
                  )
                ) : (
                  <>
                    <div className="ingresar-refs" role="radiogroup" aria-label="Perfil de árbitro">
                      {arbitros.slice(0, 4).map((arbitro) => (
                        <button
                          key={arbitro.id}
                          type="button"
                          role="radio"
                          aria-checked={elegido === arbitro.id}
                          className={`ingresar-ref${elegido === arbitro.id ? ' is-active' : ''}`}
                          onClick={() => setElegido(arbitro.id)}
                        >
                          <span className="ingresar-avatar">
                            {arbitro.nombre
                              .split(' ')
                              .map((parte) => parte[0])
                              .join('')}
                          </span>
                          <span>
                            <strong>{arbitro.nombre}</strong>
                            <small>
                              {arbitro.zona} · {arbitro.experiencia} años
                            </small>
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="fl-btn fl-btn--primary fl-btn--block"
                      onClick={() => entrarArbitro()}
                      disabled={!elegido}
                    >
                      Entrar como árbitro
                    </button>
                    <Link to="/registro" className="ingresar-link">
                      O creá tu perfil desde cero →
                    </Link>
                  </>
                )}
                {problema && <p className="form-error">{problema}</p>}
              </section>
            </div>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Ingresar;
