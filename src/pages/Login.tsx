import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import V3Shell from '../components/v3/V3Shell';
import { useV3 } from '../context/V3Context';

const Login: React.FC = () => {
  const { session, login, registrarOrganizador, listo, error, remoto } = useV3();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [problema, setProblema] = useState('');
  const [entrando, setEntrando] = useState(false);

  const modo = params.get('modo');
  const [modoOrg, setModoOrg] = useState<'login' | 'registro'>(modo === 'organizador' ? 'registro' : 'login');
  const [orgNombre, setOrgNombre] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [orgDni, setOrgDni] = useState('');
  const [orgWhatsapp, setOrgWhatsapp] = useState('');
  const [orgClave, setOrgClave] = useState('');
  const [orgAcepta, setOrgAcepta] = useState(false);
  const [problemaOrg, setProblemaOrg] = useState('');
  const [avisoOrg, setAvisoOrg] = useState('');
  const [creandoOrg, setCreandoOrg] = useState(false);

  const destino = useMemo(() => {
    if (session.rol === 'admin') return '/admin';
    if (session.rol === 'arbitro') return '/arbitro/disponibles';
    if (session.rol === 'organizador') return '/organizador';
    return null;
  }, [session.rol]);

  useEffect(() => {
    if (modo !== 'organizador' && modo !== 'arbitro') return;
    document.getElementById(modo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [modo]);

  if (listo && destino) return <Navigate to={destino} replace />;

  const onLogin = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setProblema('');
    setEntrando(true);
    try {
      const res = await login(usuario, clave);
      if (!res.ok) {
        setProblema(res.error || 'No se pudo iniciar sesión.');
        return;
      }
      // La redirección la resuelve el <Navigate> de arriba al actualizarse la sesión.
      // Navegar acá también deja dos transiciones y rompe el historial de Ionic.
    } catch (err) {
      setProblema(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setEntrando(false);
    }
  };

  const onRegistroOrg = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setProblemaOrg('');
    setAvisoOrg('');
    if (!orgNombre.trim() || !orgEmail.trim() || !orgDni.trim() || !orgClave.trim()) {
      setProblemaOrg('Completá nombre, email, DNI y contraseña.');
      return;
    }
    if (orgClave.trim().length < 6) {
      setProblemaOrg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!orgAcepta) {
      setProblemaOrg('Tenés que aceptar los términos y condiciones para crear tu cuenta.');
      return;
    }
    setCreandoOrg(true);
    try {
      await registrarOrganizador({
        nombre: orgNombre,
        email: orgEmail,
        dni: orgDni,
        clave: orgClave,
        whatsapp: orgWhatsapp,
      });
      setAvisoOrg('Cuenta creada. Queda pendiente hasta que un administrador la apruebe.');
      setModoOrg('login');
      setOrgClave('');
      setOrgAcepta(false);
    } catch (err) {
      setProblemaOrg(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setCreandoOrg(false);
    }
  };

  return (
    <V3Shell rol="publico" compacto sinLogo>
      <div className="login-main">
        <div className="login-heading">
          <h1>Ingresar</h1>
          <p className="fl-muted">Ingresá con tu email y contraseña. El sistema detecta tu perfil.</p>
        </div>

        {error ? <div className="v3-alert v3-alert--error">{error}</div> : null}

        <div className="login-layout">
          <section className="v3-role-card login-card login-card--principal">
            <p className="v3-pill v3-pill--info">Ingresar</p>
            <h2>Mi cuenta</h2>
            <p>Administrador, árbitro u organización.</p>
            {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
            <form className="v3-stack" onSubmit={onLogin}>
              <label className="v3-field">
                <span>Email</span>
                <input
                  value={usuario}
                  onChange={(evento) => setUsuario(evento.target.value)}
                  placeholder="tu@email.com"
                  autoComplete="username"
                />
              </label>
              <label className="v3-field">
                <span>Contraseña</span>
                <input
                  type="password"
                  value={clave}
                  onChange={(evento) => setClave(evento.target.value)}
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                />
              </label>
              <button type="submit" className="v3-btn v3-btn--primary v3-btn--block" disabled={entrando}>
                {entrando ? 'Ingresando…' : 'Iniciar sesión'}
              </button>
            </form>
            <p className="v3-small v3-muted">{remoto ? 'Conectado a la base compartida.' : 'Modo local.'}</p>
          </section>

          <div className="login-secondary">
            <section className="v3-role-card login-card" id="organizacion">
              <p className="v3-pill v3-pill--ok">Organización</p>
              <h2>{modoOrg === 'registro' ? 'Crear cuenta' : 'Organización'}</h2>
              <p>
                {modoOrg === 'registro'
                  ? 'Creá tu cuenta para cargar jornadas y hacer seguimiento de postulantes.'
                  : 'Publicá jornadas con o sin cuenta. La cuenta te sirve para seguir todo desde tu panel.'}
              </p>
              {problemaOrg ? <div className="v3-alert v3-alert--error">{problemaOrg}</div> : null}
              {avisoOrg ? <div className="v3-alert v3-alert--ok">{avisoOrg}</div> : null}
              {modoOrg === 'registro' ? (
                <form className="v3-stack" onSubmit={onRegistroOrg}>
                  <label className="v3-field">
                    <span>Nombre de la organización / torneo *</span>
                    <input
                      value={orgNombre}
                      onChange={(evento) => setOrgNombre(evento.target.value)}
                      placeholder="Ej: Ciao Futsal"
                    />
                  </label>
                  <label className="v3-field">
                    <span>Email (tu usuario) *</span>
                    <input
                      type="email"
                      value={orgEmail}
                      onChange={(evento) => setOrgEmail(evento.target.value)}
                      placeholder="organizacion@email.com"
                      autoComplete="email"
                    />
                  </label>
                  <label className="v3-field">
                    <span>DNI *</span>
                    <input
                      value={orgDni}
                      onChange={(evento) => setOrgDni(evento.target.value)}
                      placeholder="Sin puntos"
                      inputMode="numeric"
                    />
                  </label>
                  <label className="v3-field">
                    <span>WhatsApp (opcional)</span>
                    <input
                      value={orgWhatsapp}
                      onChange={(evento) => setOrgWhatsapp(evento.target.value)}
                      placeholder="+54 9 11 ..."
                    />
                  </label>
                  <label className="v3-field">
                    <span>Contraseña *</span>
                    <input
                      type="password"
                      value={orgClave}
                      onChange={(evento) => setOrgClave(evento.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                    />
                  </label>
                  <div className="v3-terminos-acepto">
                    <label className="v3-check">
                      <input
                        type="checkbox"
                        checked={orgAcepta}
                        onChange={(evento) => setOrgAcepta(evento.target.checked)}
                        aria-label="Acepto los términos y condiciones"
                      />
                      Acepto los
                    </label>
                    <Link to="/terminos" target="_blank" rel="noopener noreferrer" className="v3-link">
                      términos y condiciones
                    </Link>
                    <span className="v3-muted">*</span>
                  </div>
                  <button type="submit" className="v3-btn v3-btn--primary v3-btn--block" disabled={creandoOrg}>
                    {creandoOrg ? 'Creando cuenta…' : 'Crear cuenta'}
                  </button>
                  <button
                    type="button"
                    className="v3-btn v3-btn--ghost v3-btn--block"
                    onClick={() => setModoOrg('login')}
                  >
                    Ya tengo cuenta
                  </button>
                </form>
              ) : (
                <div className="v3-stack">
                  <button
                    type="button"
                    className="v3-btn v3-btn--primary v3-btn--block"
                    onClick={() => setModoOrg('registro')}
                  >
                    Crear cuenta de organización
                  </button>
                  <p className="v3-small v3-muted">
                    Si ya tenés cuenta, iniciá sesión arriba. Las cuentas nuevas requieren aprobación.
                  </p>
                </div>
              )}
            </section>

            <section className="v3-role-card login-card" id="arbitro">
              <p className="v3-pill v3-pill--wait">Árbitro</p>
              <h2>Soy árbitro</h2>
              <p>
                Creá tu perfil para quedar en la base. Un administrador lo valida y ahí ya vas a poder postularte a
                jornadas.
              </p>
              <div className="v3-stack">
                <button
                  type="button"
                  className="v3-btn v3-btn--accent v3-btn--block"
                  onClick={() => navigate('/arbitro/perfil?nuevo=1')}
                >
                  Crear mi perfil
                </button>
                <p className="v3-small v3-muted">
                  Si ya creaste tu perfil, iniciá sesión arriba con tu email y contraseña.
                </p>
              </div>
            </section>
          </div>
        </div>

        <div className="v3-alert v3-alert--info login-admin">
          <strong>Acceso administrador:</strong> ingresá con tu usuario y contraseña de administrador. Las cuentas se
          crean y editan desde el panel.
        </div>
      </div>
    </V3Shell>
  );
};

export default Login;
