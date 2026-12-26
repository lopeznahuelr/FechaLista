import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useV3 } from '../../context/V3Context';

type RolShell = 'admin' | 'arbitro' | 'organizador' | 'publico';

interface V3ShellProps {
  rol: RolShell;
  children: ReactNode;
  actions?: ReactNode;
  compacto?: boolean;
  sinLogo?: boolean;
  sinNavegacion?: boolean;
}

const ETIQUETA_ROL: Record<RolShell, string> = {
  admin: 'Administrador',
  arbitro: 'Árbitro',
  organizador: 'Organización',
  publico: 'FechaLista',
};

function normalizarRuta(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1);
  return pathname || '/';
}

/** Devuelve las migas de ubicación para que cada pantalla muestre dónde está. */
function obtenerMigas(pathname: string): string[] {
  const ruta = normalizarRuta(pathname);

  if (ruta === '/admin') return ['Panel'];
  if (ruta.startsWith('/admin/')) {
    if (ruta.startsWith('/admin/jornadas')) return ['Panel', 'Jornadas'];
    if (ruta === '/admin/nueva') return ['Panel', 'Jornadas', 'Nueva jornada'];
    if (ruta.startsWith('/admin/jornada/')) return ['Panel', 'Jornadas', 'Detalle de jornada'];
    if (ruta.startsWith('/admin/usuarios')) return ['Panel', 'Usuarios'];
    if (ruta.startsWith('/admin/catalogo') || ruta === '/admin/sedes' || ruta === '/admin/torneos') {
      return ['Panel', 'Catálogo'];
    }
    return ['Panel'];
  }

  if (ruta === '/arbitro') return ['Mis jornadas'];
  if (ruta.startsWith('/arbitro/calificaciones')) return ['Mis jornadas', 'Calificaciones'];
  if (ruta.startsWith('/arbitro/disponibles')) return ['Disponibles'];
  if (ruta.startsWith('/arbitro/perfil')) return ['Mi perfil'];
  if (ruta === '/organizador') return ['Mis jornadas'];
  if (ruta.startsWith('/organizador/nueva')) return ['Mis jornadas', 'Nueva jornada'];
  if (ruta.startsWith('/organizador/perfil')) return ['Mi perfil'];
  if (ruta === '/') return [];
  if (ruta === '/login' || ruta === '/ingresar') return ['Ingresar'];
  if (ruta === '/publicar') return ['Publicar jornada'];
  if (ruta.startsWith('/j/')) return ['Jornada pública'];
  if (ruta === '/terminos') return ['Términos y condiciones'];
  return [];
}

const V3Shell: React.FC<V3ShellProps> = ({
  rol,
  children,
  actions,
  compacto = false,
  sinLogo = false,
  sinNavegacion = false,
}) => {
  const { salir, session, arbitros, organizadores, postulaciones, jornadas } = useV3();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const ruta = normalizarRuta(pathname);

  const home =
    rol === 'admin'
      ? '/admin'
      : rol === 'arbitro'
        ? '/arbitro/disponibles'
        : rol === 'organizador'
          ? '/organizador'
          : '/';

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

  const migas = obtenerMigas(ruta);
  // La ficha pública anónima se muestra sola, sin menús ni ubicación.
  const mostrarMigas = migas.length > 0 && !(rol === 'publico' && ruta === '/') && !sinNavegacion;

  const esActivoAdminJornadas =
    ruta.startsWith('/admin/jornadas') || ruta.startsWith('/admin/jornada/') || ruta === '/admin/nueva';
  const esActivoCatalogo = ruta.startsWith('/admin/catalogo') || ruta === '/admin/sedes' || ruta === '/admin/torneos';

  const clase = (activo: boolean, base = '') => [base, activo ? 'is-active' : ''].filter(Boolean).join(' ');

  return (
    <IonPage>
      <IonContent fullscreen className="v3-page">
        <header className={compacto ? 'v3-top v3-top--compacto' : 'v3-top'}>
          <div className="v3-top-inner">
            <Link to={home} className={sinLogo ? 'v3-logo v3-logo--texto' : 'v3-logo'} aria-label="FechaLista">
              {sinLogo ? 'FechaLista' : <img src="/images/FechaListaLogo.png" alt="FechaLista" />}
            </Link>
            {!sinNavegacion ? (
              <nav className="v3-nav" aria-label="Plataforma">
                {rol === 'publico' ? (
                  <Link to="/" className={clase(ruta === '/')} aria-current={ruta === '/' ? 'page' : undefined}>
                    Inicio
                  </Link>
                ) : null}
                {rol === 'admin' ? (
                  <>
                    <Link
                      to="/admin"
                      className={clase(ruta === '/admin')}
                      aria-current={ruta === '/admin' ? 'page' : undefined}
                    >
                      Panel
                    </Link>
                    <Link
                      to="/admin/jornadas"
                      className={clase(esActivoAdminJornadas)}
                      aria-current={esActivoAdminJornadas ? 'page' : undefined}
                    >
                      Jornadas{pendientesPostulaciones ? ` (${pendientesPostulaciones})` : ''}
                    </Link>
                    <Link
                      to="/admin/usuarios"
                      className={clase(ruta.startsWith('/admin/usuarios'))}
                      aria-current={ruta.startsWith('/admin/usuarios') ? 'page' : undefined}
                    >
                      Usuarios
                    </Link>
                    <Link
                      to="/admin/catalogo"
                      className={clase(esActivoCatalogo)}
                      aria-current={esActivoCatalogo ? 'page' : undefined}
                    >
                      Catálogo
                    </Link>
                    <Link
                      to="/admin/nueva"
                      className={clase(ruta === '/admin/nueva', 'v3-nav-cta')}
                      aria-current={ruta === '/admin/nueva' ? 'page' : undefined}
                    >
                      + Nueva jornada
                    </Link>
                  </>
                ) : null}
                {rol === 'arbitro' ? (
                  <>
                    <Link
                      to="/arbitro/disponibles"
                      className={clase(ruta.startsWith('/arbitro/disponibles'))}
                      aria-current={ruta.startsWith('/arbitro/disponibles') ? 'page' : undefined}
                    >
                      Disponibles
                    </Link>
                    <Link
                      to="/arbitro"
                      className={clase(ruta === '/arbitro')}
                      aria-current={ruta === '/arbitro' ? 'page' : undefined}
                    >
                      Mis jornadas
                    </Link>
                    <Link
                      to="/arbitro/perfil"
                      className={clase(ruta.startsWith('/arbitro/perfil'))}
                      aria-current={ruta.startsWith('/arbitro/perfil') ? 'page' : undefined}
                    >
                      Mi perfil
                    </Link>
                  </>
                ) : null}
                {rol === 'organizador' ? (
                  <>
                    <Link
                      to="/organizador"
                      className={clase(ruta === '/organizador')}
                      aria-current={ruta === '/organizador' ? 'page' : undefined}
                    >
                      Mis jornadas
                    </Link>
                    <Link
                      to="/organizador/perfil"
                      className={clase(ruta.startsWith('/organizador/perfil'))}
                      aria-current={ruta.startsWith('/organizador/perfil') ? 'page' : undefined}
                    >
                      Mi perfil
                    </Link>
                    <Link
                      to="/organizador/nueva"
                      className={clase(ruta === '/organizador/nueva', 'v3-nav-cta')}
                      aria-current={ruta === '/organizador/nueva' ? 'page' : undefined}
                    >
                      + Nueva jornada
                    </Link>
                  </>
                ) : null}
                {rol === 'publico' ? (
                  <Link
                    to="/publicar"
                    className={clase(ruta === '/publicar')}
                    aria-current={ruta === '/publicar' ? 'page' : undefined}
                  >
                    Publicar jornada
                  </Link>
                ) : null}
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
            ) : null}
          </div>
        </header>
        <main className={`v3-main v3-main--${rol}`}>
          {mostrarMigas ? (
            <nav className="v3-migas" aria-label="Ubicación actual">
              {migas.map((miga, indice) => (
                <span key={`${miga}-${indice}`} className="v3-migas-item">
                  {indice > 0 ? (
                    <span className="v3-migas-sep" aria-hidden="true">
                      /
                    </span>
                  ) : null}
                  {indice === migas.length - 1 ? <strong aria-current="page">{miga}</strong> : <span>{miga}</span>}
                </span>
              ))}
            </nav>
          ) : null}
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
