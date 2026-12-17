import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useV3 } from '../../context/V3Context';

type RolShell = 'admin' | 'arbitro' | 'organizador' | 'publico';

interface V3ShellProps {
  rol: RolShell;
  children: ReactNode;
  actions?: ReactNode;
  compacto?: boolean;
  sinLogo?: boolean;
}

const ETIQUETA_ROL: Record<RolShell, string> = {
  admin: 'Administrador',
  arbitro: 'Árbitro',
  organizador: 'Organización',
  publico: 'FechaLista',
};

const V3Shell: React.FC<V3ShellProps> = ({ rol, children, actions, compacto = false, sinLogo = false }) => {
  const { salir, session, arbitros, organizadores, postulaciones, jornadas } = useV3();
  const navigate = useNavigate();

  const cerrarSesion = () => {
    salir();
    navigate('/');
  };

  const pendientesPostulaciones = postulaciones.filter((item) => {
    if (item.estado !== 'pendiente') return false;
    const jornada = jornadas.find((j) => j.id === item.jornadaId);
    return Boolean(jornada && (jornada.estado === 'publicada' || jornada.estado === 'asignada'));
  }).length;

  const nombreSesion =
    rol === 'admin'
      ? ''
      : rol === 'arbitro'
        ? (() => {
            const a = arbitros.find((x) => x.id === session.arbitroId);
            return a ? `${a.nombre} ${a.apellido}`.trim() : 'Árbitro';
          })()
        : rol === 'organizador'
          ? organizadores.find((o) => o.id === session.organizadorId)?.nombre || 'Organización'
          : '';

  return (
    <IonPage>
      <IonContent fullscreen className="v3-page">
        <header className={compacto ? 'v3-top v3-top--compacto' : 'v3-top'}>
          <div className="v3-top-inner">
            <Link to="/" className={sinLogo ? 'v3-logo v3-logo--texto' : 'v3-logo'} aria-label="FechaLista inicio">
              {sinLogo ? 'FechaLista' : <img src="/images/FechaListaLogo.png" alt="FechaLista" />}
            </Link>
            <nav className="v3-nav" aria-label="Plataforma">
              <Link to="/">Inicio</Link>
              {rol === 'admin' ? (
                <>
                  <Link to="/admin">Panel</Link>
                  <Link to="/admin/usuarios">Usuarios</Link>
                  <Link to="/admin/postulaciones">
                    Postulaciones{pendientesPostulaciones ? ` (${pendientesPostulaciones})` : ''}
                  </Link>
                  <Link to="/admin/torneos">Torneos</Link>
                  <Link to="/admin/nueva" className="v3-nav-cta">
                    + Nueva jornada
                  </Link>
                </>
              ) : null}
              {rol === 'arbitro' ? (
                <>
                  <Link to="/arbitro">Mis jornadas</Link>
                  <Link to="/arbitro/perfil">Mi perfil</Link>
                </>
              ) : null}
              {rol === 'organizador' ? (
                <>
                  <Link to="/organizador">Mis jornadas</Link>
                  <Link to="/organizador/nueva" className="v3-nav-cta">
                    + Nueva jornada
                  </Link>
                </>
              ) : null}
              {rol === 'publico' ? <Link to="/publicar">Publicar jornada</Link> : null}
              <span className={`v3-rol v3-rol--${rol}`} title={nombreSesion}>
                {ETIQUETA_ROL[rol]}
                {nombreSesion && rol !== 'publico' ? ` · ${nombreSesion}` : ''}
              </span>
              {rol === 'admin' || rol === 'arbitro' || rol === 'organizador' ? (
                <button type="button" className="v3-link-button" onClick={cerrarSesion}>
                  Salir
                </button>
              ) : null}
            </nav>
          </div>
        </header>
        <main className={`v3-main v3-main--${rol}`}>
          {actions ? <div className="v3-actions">{actions}</div> : null}
          {children}
        </main>
        <footer className="v3-footer">
          <span>FechaLista</span>
          <span className="v3-muted">Gestión de árbitros y jornadas</span>
        </footer>
      </IonContent>
    </IonPage>
  );
};

export default V3Shell;
