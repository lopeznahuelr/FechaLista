import { Capacitor } from '@capacitor/core';
import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { SOCIAL, WHATSAPP_URL } from '../lib/brand';
import { openExternal } from '../lib/external';
import './Home.css';

const steps = [
  { number: '01', title: 'Contanos qué necesitás', text: 'Fecha, horario, cancha, modalidad y categoría.' },
  { number: '02', title: 'Buscamos el árbitro', text: 'Revisamos la red según zona, disponibilidad y experiencia.' },
  {
    number: '03',
    title: 'Te presentamos una opción',
    text: 'Quién es, su experiencia y las condiciones del servicio.',
  },
  { number: '04', title: 'Confirmás y listo', text: 'El árbitro recibe la convocatoria y queda confirmada la fecha.' },
];

const torneos = [
  ['la-organizacion', 'La Organización'],
  ['liga-castrol', 'Liga Castrol'],
  ['exa', 'Exa Torneos'],
  ['bonsai-futbol', 'Bonsái Fútbol'],
  ['copa-de-las-estrellas', 'Copa de las Estrellas'],
  ['super-league', 'Super League'],
  ['la-tropa', 'La Tropa Torneos'],
  ['ciao-futsal', 'Ciao Futsal'],
  ['9-de-area', '9 de Área'],
  ['panta-league', 'Panta League'],
  ['inter-school', 'Inter School'],
  ['am-kappa', 'AM Kappa'],
  ['copa-amistad', 'Copa Amistad'],
  ['desafio-olimpia', 'Desafío Olimpia'],
  ['torneo-almafuerte', 'Torneo Almafuerte'],
];

const faqs = [
  {
    q: '¿Cuánto cuesta conseguir un árbitro?',
    a: 'El valor depende del tipo de partido, zona, duración, experiencia requerida y anticipación. Antes de confirmar te informamos las condiciones.',
  },
  {
    q: '¿Puedo pedir un árbitro para el mismo día?',
    a: 'Sí. Buscamos resolver reemplazos y convocatorias de último momento. La disponibilidad depende de la zona, el horario y el partido.',
  },
  {
    q: '¿Qué tipos de partidos pueden solicitar árbitro?',
    a: 'Fútbol 5, 6, 7, 8, 9 y 11, además de distintas categorías y modalidades.',
  },
  {
    q: '¿Cómo sé que el árbitro es confiable?',
    a: 'Construimos una red con identidad verificada, información sobre experiencia y un historial de asistencia y reputación.',
  },
];

const Home: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);

  // En la app nativa arrancamos directo en login; la web muestra el home público.
  if (Capacitor.isNativePlatform()) {
    return <Navigate to="/login" replace />;
  }
  return (
    <IonPage>
      <IonContent fullscreen className="fl-page" scrollEvents onIonScroll={(e) => setScrolled(e.detail.scrollTop > 12)}>
        <header className={scrolled ? 'home-header is-scrolled' : 'home-header'}>
          <div className="home-header-inner fl-container">
            <Link to="/" className="home-brand" aria-label="FechaLista — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
            </Link>
            <nav className="home-nav" aria-label="Principal">
              <a href="#como-funciona">Cómo funciona</a>
              <Link to="/sponsors">Sponsors</Link>
              <Link to="/login">Soy árbitro</Link>
            </nav>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Link to="/login" className="fl-btn fl-btn--ghost home-header-cta" style={{ display: 'inline-flex' }}>
                Iniciar sesión
              </Link>
              <a
                className="fl-btn fl-btn--primary home-header-cta"
                style={{ display: 'inline-flex' }}
                href={WHATSAPP_URL}
                onClick={(e) => {
                  e.preventDefault();
                  void openExternal(WHATSAPP_URL);
                }}
              >
                Necesito un árbitro
              </a>
            </div>
          </div>
        </header>

        <section className="home-hero fl-container">
          <div className="home-hero-copy">
            <p className="fl-eyebrow">¿Tu árbitro no puede venir?</p>
            <h1 className="home-title">
              No canceles
              <br />
              la fecha.
            </h1>
            <p className="home-lead">Nosotros buscamos el reemplazo.</p>
            <p className="fl-muted home-hero-text">
              FechaLista conecta torneos, equipos y organizadores con árbitros disponibles para cubrir partidos,
              reemplazos y convocatorias de último momento.
            </p>
            <div className="home-actions">
              <a
                className="fl-btn fl-btn--primary"
                href={WHATSAPP_URL}
                onClick={(e) => {
                  e.preventDefault();
                  void openExternal(WHATSAPP_URL);
                }}
              >
                Necesito un árbitro
              </a>
              <Link to="/login" className="fl-btn fl-btn--ghost">
                Quiero ser árbitro
              </Link>
            </div>
            <Link to="/login" className="home-applink">
              Iniciar sesión / crear cuenta →
            </Link>
            <p className="home-formats">
              Fútbol 5 · 6 · 7 · 8 · 9 · 11
              <br />
              Amateur · Juvenil · Infantil · Femenino · Mayores y más.
            </p>
          </div>

          <div className="home-hero-media">
            <img
              src="/images/terna-arbitral.jpg"
              alt="Un árbitro esperando en el medio de una cancha"
              fetchPriority="high"
            />
            <div className="home-badge">
              <strong>Una red que ya está funcionando.</strong>
              <span>+150 árbitros registrados y 15 torneos.</span>
            </div>
          </div>
        </section>

        <section className="home-stats">
          <div className="fl-container home-stats-grid">
            <div>
              <p className="home-stat">+150</p>
              <p className="fl-muted">árbitros registrados</p>
            </div>
            <div>
              <p className="home-stat">15</p>
              <p className="fl-muted">torneos cubiertos</p>
            </div>
            <div>
              <p className="home-stat">
                20<small>min</small>
              </p>
              <p className="fl-muted">para conseguir un reemplazo</p>
            </div>
          </div>
          <p className="fl-container home-zones">CABA · Zona Norte · Zona Oeste · Zona Sur · La Plata · Costa y más</p>
        </section>

        <section className="fl-section" id="como-funciona">
          <div className="fl-container">
            <p className="fl-eyebrow">Del pedido a la confirmación</p>
            <h2 className="fl-title">Conseguir un árbitro puede ser así de simple.</h2>
            <div className="fl-grid fl-grid--4 home-steps">
              {steps.map((step) => (
                <article className="fl-card home-step" key={step.number}>
                  <span className="home-step-num">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p className="fl-muted">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fl-section home-torneos">
          <div className="fl-container">
            <p className="fl-eyebrow">Torneos que confían en la red</p>
            <h2 className="fl-title">Ya trabajamos con estos torneos</h2>
          </div>
          <div className="home-marquee" aria-hidden="true">
            <div className="home-track">
              {torneos.map(([file, name]) => (
                <img key={file} src={`/images/torneos/${file}.png`} alt={name} loading="lazy" />
              ))}
              {torneos.map(([file, name]) => (
                <img key={`${file}-dup`} src={`/images/torneos/${file}.png`} alt={name} loading="lazy" />
              ))}
            </div>
          </div>
        </section>

        <section className="home-referee">
          <div className="fl-container home-referee-grid">
            <img
              src="/images/arbitro-futsal.jpg"
              alt="Árbitro sosteniendo una tarjeta frente a su pecho"
              loading="lazy"
            />
            <div>
              <p className="fl-eyebrow">Para árbitros</p>
              <h2 className="home-referee-title">¿Sos árbitro? Sumate a FechaLista.</h2>
              <div className="home-benefits">
                <div className="home-benefit">
                  <strong>Generá ingresos</strong>
                  <span>Cobrá por los partidos que aceptes.</span>
                </div>
                <div className="home-benefit">
                  <strong>Elegí dónde trabajar</strong>
                  <span>Indicá las zonas y la distancia que podés recorrer.</span>
                </div>
                <div className="home-benefit">
                  <strong>Elegí cuándo</strong>
                  <span>Vos decidís qué convocatorias aceptar.</span>
                </div>
                <div className="home-benefit">
                  <strong>Construí tu reputación</strong>
                  <span>Cada partido suma a tu historial en la red.</span>
                </div>
              </div>
              <Link to="/login" className="fl-btn fl-btn--accent">
                Crear mi perfil de árbitro
              </Link>
            </div>
          </div>
        </section>

        <section className="fl-section">
          <div className="fl-container">
            <p className="fl-eyebrow">Preguntas frecuentes</p>
            <h2 className="fl-title">Lo que más nos preguntan</h2>
            <div className="home-faqs">
              {faqs.map((faq) => (
                <details className="home-faq" key={faq.q}>
                  <summary>{faq.q}</summary>
                  <p className="fl-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <footer className="home-footer">
          <div className="fl-container home-footer-inner">
            <div>
              <img src="/images/FechaListaLogo.png" alt="FechaLista" className="home-footer-logo" />
              <p className="fl-muted">La red de árbitros más grande del país.</p>
            </div>
            <div className="home-footer-links">
              <Link to="/login">Iniciar sesión</Link>
              <Link to="/sponsors">Sponsors</Link>
              <a
                href={WHATSAPP_URL}
                onClick={(e) => {
                  e.preventDefault();
                  void openExternal(WHATSAPP_URL);
                }}
              >
                WhatsApp
              </a>
              <a
                href={SOCIAL.instagram}
                onClick={(e) => {
                  e.preventDefault();
                  void openExternal(SOCIAL.instagram);
                }}
              >
                Instagram
              </a>
            </div>
          </div>
        </footer>
      </IonContent>
    </IonPage>
  );
};

export default Home;
