import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useV3 } from '../../context/V3Context';

type RolShell = 'admin' | 'arbitro' | 'organizador' | 'publico';

interface V3ShellProps {
  rol: RolShell;
  children: ReactNode;
  actions?: ReactNode;
  compacto?: boolean;
}

const ETIQUETA_ROL: Record<RolShell, string> = {
  admin: 'Admin',
  arbitro: 'Árbitro',
  organizador: 'Organización',
  publico: 'Plataforma',
};

const V3Shell: React.FC<V3ShellProps> = ({ rol, children, actions, compacto = false }) => {
  const { salir } = useV3();

  // Ionic conserva las páginas anteriores montadas. Si sólo cambiamos la
  // sesión, cada página apilada redirige a /v3 y quedan varias copias.
  // Un reinicio duro limpia la pila y deja la home una sola vez.
  const cerrarSesion = () => {
    salir();
    window.location.assign('/v3');
  };

  return (
    <IonPage>
      <IonContent fullscreen className="v3-page">
        <header className={compacto ? 'v3-top v3-top--compacto' : 'v3-top'}>
          <div className="v3-top-inner">
            <Link to="/v3" className="v3-logo" aria-label="FechaLista v3 — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
              <span>v3</span>
            </Link>
            <nav className="v3-nav" aria-label="Plataforma">
              {rol === 'admin' ? (
                <>
                  <Link to="/v3/admin">Jornadas</Link>
                  <Link to="/v3/admin/arbitros">Árbitros</Link>
                  <Link to="/v3/admin/nueva" className="v3-nav-cta">
                    + Nueva jornada
                  </Link>
                </>
              ) : null}
              {rol === 'arbitro' ? (
                <>
                  <Link to="/v3/arbitro">Propuestas</Link>
                  <Link to="/v3/arbitro/perfil">Mi perfil</Link>
                </>
              ) : null}
              <span className="v3-rol">{ETIQUETA_ROL[rol]}</span>
              {rol === 'admin' || rol === 'arbitro' ? (
                <button type="button" className="v3-link-button" onClick={cerrarSesion}>
                  Salir
                </button>
              ) : (
                <Link to="/v3">Ingresar</Link>
              )}
            </nav>
          </div>
        </header>
        <main className="v3-main">
          {actions ? <div className="v3-actions">{actions}</div> : null}
          {children}
        </main>
        <footer className="v3-footer">
          <span>FechaLista v3 · datos de demostración</span>
          <Link to="/demo">Demo 2.0</Link>
        </footer>
      </IonContent>
    </IonPage>
  );
};

export default V3Shell;
