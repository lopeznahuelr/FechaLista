import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useApp } from '../context/AppContext';
import type { EstadoPartido } from '../lib/types';

export const EstadoPill: React.FC<{ estado: EstadoPartido }> = ({ estado }) => {
  const label = estado === 'publicado' ? 'Buscando árbitro' : estado === 'asignado' ? 'Árbitro elegido' : 'Confirmado';
  return <span className={`pill pill--${estado}`}>{label}</span>;
};

interface AppShellProps {
  children: ReactNode;
  roleLabel: string;
  roleTone?: 'organizador' | 'arbitro';
  actions?: ReactNode;
}

const AppShell: React.FC<AppShellProps> = ({ children, roleLabel, roleTone = 'organizador', actions }) => {
  const { error } = useApp();

  return (
    <IonPage>
      <IonContent fullscreen className="fl-page">
        <div className="app-shell">
          <header className="app-top">
            <Link to="/" className="app-logo" aria-label="FechaLista — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
            </Link>
            <div className="app-top-right">
              <span className={`pill pill--role pill--role-${roleTone}`}>{roleLabel}</span>
              <Link to="/ingresar" className="app-switch">
                Cambiar rol
              </Link>
            </div>
          </header>
          {actions && <div className="app-actions">{actions}</div>}
          {error && (
            <p className="app-error" role="alert">
              ⚠️ {error}
            </p>
          )}
          <main className="app-main fl-container">{children}</main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AppShell;
