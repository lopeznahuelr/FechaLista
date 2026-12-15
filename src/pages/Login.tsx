import { Capacitor } from '@capacitor/core';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

import V3Shell from '../components/v3/V3Shell';
import { useV3 } from '../context/V3Context';
import { ADMIN_USUARIO } from '../lib/v3/config';

const Login: React.FC = () => {
  const { session, login, registrarOrganizador, listo, error, remoto } = useV3();
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [problema, setProblema] = useState('');
  const [entrando, setEntrando] = useState(false);

  const [modoOrg, setModoOrg] = useState<'login' | 'registro'>('login');
  const [orgNombre, setOrgNombre] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [orgWhatsapp, setOrgWhatsapp] = useState('');
  const [orgClave, setOrgClave] = useState('');
  const [problemaOrg, setProblemaOrg] = useState('');
  const [creandoOrg, setCreandoOrg] = useState(false);

  const destino = useMemo(() => {
    if (session.rol === 'admin') return '/admin';
    if (session.rol === 'arbitro') return '/arbitro';
    if (session.rol === 'organizador') return '/organizador';
    return null;
  }, [session.rol]);

  if (listo && destino) return <Navigate to={destino} replace />;

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setProblema('');
    setEntrando(true);
    try {
      const res = await login(usuario, clave);
      if (!res.ok) {
        setProblema(res.error || 'No se pudo iniciar sesión.');
        return;
      }
      navigate(res.rol === 'admin' ? '/admin' : res.rol === 'arbitro' ? '/arbitro' : '/organizador');
    } finally {
      setEntrando(false);
    }
  };

  const onRegistroOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setProblemaOrg('');
    if (!orgNombre.trim() || !orgEmail.trim() || !orgClave.trim()) {
      setProblemaOrg('Completá nombre, email y contraseña.');
      return;
    }
    if (orgClave.trim().length < 6) {
      setProblemaOrg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setCreandoOrg(true);
    try {
      await registrarOrganizador({
        nombre: orgNombre,
        email: orgEmail,
        clave: orgClave,
        whatsapp: orgWhatsapp,
      });
      navigate('/organizador');
    } catch (err) {
      setProblemaOrg(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setCreandoOrg(false);
    }
  };

  return (
    <V3Shell rol="publico" compacto>
      <div className="v3-actions" style={{ marginBottom: 8 }}>
        <div>
          {!Capacitor.isNativePlatform() ? (
            <p className="v3-muted v3-small" style={{ margin: 0 }}>
              <button type="button" className="v3-link-button" onClick={() => navigate('/')}>
                ← Volver al inicio
              </button>
            </p>
          ) : null}
          <h1 className="v3-card-title" style={{ marginTop: 8 }}>
            Iniciar sesión
          </h1>
          <p className="v3-card-sub">Ingresá con tu usuario/email y contraseña. El sistema detecta tu perfil.</p>
        </div>
      </div>

      {error ? <div className="v3-alert v3-alert--error v3-mb">{error}</div> : null}

      <div className="v3-ingreso">
        <section className="v3-role-card">
          <p className="v3-pill v3-pill--info">Ingresar</p>
          <h2>Mi cuenta</h2>
          <p>Administrador, árbitro u organización.</p>
          {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
          <form className="v3-stack" onSubmit={onLogin}>
            <label className="v3-field">
              <span>Usuario o email</span>
              <input
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ej: Administrador o tu@email.com"
                autoComplete="username"
              />
            </label>
            <label className="v3-field">
              <span>Contraseña</span>
              <input
                type="password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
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

        <section className="v3-role-card">
          <p className="v3-pill v3-pill--ok">Organización</p>
          <h2>{modoOrg === 'registro' ? 'Crear cuenta' : 'Soy organizador'}</h2>
          <p>
            {modoOrg === 'registro'
              ? 'Creá tu cuenta para cargar jornadas y hacer seguimiento.'
              : 'Creá una cuenta para publicar jornadas, o iniciá sesión si ya tenés una.'}
          </p>
          {problemaOrg ? <div className="v3-alert v3-alert--error">{problemaOrg}</div> : null}
          {modoOrg === 'registro' ? (
            <form className="v3-stack" onSubmit={onRegistroOrg}>
              <label className="v3-field">
                <span>Nombre de la organización / torneo *</span>
                <input value={orgNombre} onChange={(e) => setOrgNombre(e.target.value)} placeholder="Ej: Ciao Futsal" />
              </label>
              <label className="v3-field">
                <span>Email (tu usuario) *</span>
                <input
                  type="email"
                  value={orgEmail}
                  onChange={(e) => setOrgEmail(e.target.value)}
                  placeholder="organizacion@email.com"
                  autoComplete="email"
                />
              </label>
              <label className="v3-field">
                <span>WhatsApp (opcional)</span>
                <input
                  value={orgWhatsapp}
                  onChange={(e) => setOrgWhatsapp(e.target.value)}
                  placeholder="+54 9 11 ..."
                />
              </label>
              <label className="v3-field">
                <span>Contraseña *</span>
                <input
                  type="password"
                  value={orgClave}
                  onChange={(e) => setOrgClave(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                />
              </label>
              <button type="submit" className="v3-btn v3-btn--primary v3-btn--block" disabled={creandoOrg}>
                {creandoOrg ? 'Creando cuenta…' : 'Crear cuenta y continuar'}
              </button>
              <button type="button" className="v3-btn v3-btn--ghost v3-btn--block" onClick={() => setModoOrg('login')}>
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
              <p className="v3-small v3-muted">Si ya tenés cuenta, iniciá sesión en el panel de la izquierda.</p>
            </div>
          )}
        </section>

        <section className="v3-role-card">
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
            <p className="v3-small v3-muted">Si ya creaste tu perfil, iniciá sesión con tu email y contraseña.</p>
          </div>
        </section>
      </div>

      <div className="v3-alert v3-alert--info v3-mt">
        <strong>Acceso administrador:</strong> usuario <code>{ADMIN_USUARIO}</code> (contraseña definida para esta
        etapa).
      </div>
    </V3Shell>
  );
};

export default Login;
