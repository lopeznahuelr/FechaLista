import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { WHATSAPP_URL } from '../lib/brand';
import { openExternal } from '../lib/external';
import './Home.css';

const Sponsors: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);

  return (
    <IonPage>
      <IonContent fullscreen className="fl-page" scrollEvents onIonScroll={(e) => setScrolled(e.detail.scrollTop > 12)}>
        <header className={scrolled ? 'home-header is-scrolled' : 'home-header'}>
          <div className="home-header-inner fl-container">
            <Link to="/" className="home-brand" aria-label="FechaLista — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
            </Link>
            <nav className="home-nav" aria-label="Principal" style={{ display: 'flex' }}>
              <Link to="/">Inicio</Link>
              <Link to="/login">Iniciar sesión</Link>
            </nav>
          </div>
        </header>

        <section className="fl-section">
          <div className="fl-container">
            <p className="fl-eyebrow">Sponsors</p>
            <h1 className="fl-title">Acompañá a la red de árbitros.</h1>
            <p className="fl-lead" style={{ maxWidth: 680 }}>
              FechaLista conecta torneos y árbitros en todo el país. Si tu marca quiere estar presente en cada fecha,
              escribinos y armamos una propuesta.
            </p>
            <div className="home-actions" style={{ marginTop: 24 }}>
              <a
                className="fl-btn fl-btn--primary"
                href={WHATSAPP_URL}
                onClick={(e) => {
                  e.preventDefault();
                  void openExternal(WHATSAPP_URL);
                }}
              >
                Quiero ser sponsor
              </a>
              <Link className="fl-btn fl-btn--ghost" to="/">
                Volver al inicio
              </Link>
            </div>
          </div>
        </section>

        <section className="fl-section home-torneos">
          <div className="fl-container">
            <p className="fl-eyebrow">La red</p>
            <h2 className="fl-title">Ya estamos en la cancha</h2>
            <p className="fl-muted">+150 árbitros registrados y 15 torneos que ya trabajan con la red.</p>
          </div>
        </section>
      </IonContent>
    </IonPage>
  );
};

export default Sponsors;
