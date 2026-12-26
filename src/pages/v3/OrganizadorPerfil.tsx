import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import V3Shell from '../../components/v3/V3Shell';
import { Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { NOMBRES_ESTADO_ARBITRO } from '../../lib/v3/types';

interface FormOrganizacion {
  nombre: string;
  email: string;
  dni: string;
  whatsapp: string;
  clave: string;
  fotoUrl: string;
}

const OrganizadorPerfil: React.FC = () => {
  const {
    session,
    organizadores,
    torneos,
    solicitudesTorneo,
    actualizarOrganizador,
    solicitarAsociacionTorneo,
    cancelarSolicitudTorneo,
    desasociarTorneo,
    listo,
  } = useV3();

  const org = organizadores.find((item) => item.id === session.organizadorId);

  const [form, setForm] = useState<FormOrganizacion>(() => ({
    nombre: org?.nombre ?? '',
    email: org?.email ?? '',
    dni: org?.dni ?? '',
    whatsapp: org?.whatsapp ?? '',
    clave: '',
    fotoUrl: org?.fotoUrl ?? '',
  }));
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [torneoElegido, setTorneoElegido] = useState('');
  const [problemaTorneo, setProblemaTorneo] = useState('');
  const [avisoTorneo, setAvisoTorneo] = useState('');
  const [ocupadoTorneo, setOcupadoTorneo] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="organizador">
        <div className="v3-card">Cargando perfil…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'organizador' || !org) return <Navigate to="/" replace />;

  const misTorneos = torneos.filter((torneo) => torneo.organizadorId === org.id);
  const misSolicitudes = solicitudesTorneo.filter(
    (solicitud) => solicitud.organizadorId === org.id && solicitud.estado === 'pendiente',
  );
  const torneosParaSolicitar = torneos.filter(
    (torneo) => !torneo.organizadorId && !misSolicitudes.some((solicitud) => solicitud.torneoId === torneo.id),
  );
  const nombreTorneo = (torneoId: string) => torneos.find((torneo) => torneo.id === torneoId)?.nombre ?? 'Torneo';

  const solicitarAsociacion = async () => {
    setProblemaTorneo('');
    setAvisoTorneo('');
    if (!torneoElegido) {
      setProblemaTorneo('Elegí un torneo disponible para solicitar su asociación.');
      return;
    }
    setOcupadoTorneo(torneoElegido);
    try {
      const nombre = nombreTorneo(torneoElegido);
      await solicitarAsociacionTorneo(torneoElegido, org.id);
      setTorneoElegido('');
      setAvisoTorneo(`Solicitud enviada para ${nombre}. Un administrador tiene que aprobarla.`);
    } catch (error) {
      setProblemaTorneo(error instanceof Error ? error.message : 'No pudimos enviar la solicitud.');
    } finally {
      setOcupadoTorneo('');
    }
  };

  const cancelarSolicitud = async (solicitudId: string, torneoId: string) => {
    setProblemaTorneo('');
    setAvisoTorneo('');
    setOcupadoTorneo(solicitudId);
    try {
      const nombre = nombreTorneo(torneoId);
      await cancelarSolicitudTorneo(solicitudId, org.id);
      setAvisoTorneo(`Se canceló la solicitud para ${nombre}.`);
    } catch (error) {
      setProblemaTorneo(error instanceof Error ? error.message : 'No pudimos cancelar la solicitud.');
    } finally {
      setOcupadoTorneo('');
    }
  };

  const desasociar = async (torneoId: string) => {
    setProblemaTorneo('');
    setAvisoTorneo('');
    setOcupadoTorneo(torneoId);
    try {
      const nombre = nombreTorneo(torneoId);
      await desasociarTorneo(torneoId, org.id);
      setAvisoTorneo(`${nombre} se desasoció de tu cuenta.`);
    } catch (error) {
      setProblemaTorneo(error instanceof Error ? error.message : 'No pudimos desasociar el torneo.');
    } finally {
      setOcupadoTorneo('');
    }
  };

  const cambiar = <K extends keyof FormOrganizacion>(campo: K, valor: FormOrganizacion[K]) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  };

  const guardar = async () => {
    setProblema('');
    setAviso('');
    if (!form.nombre.trim()) {
      setProblema('El nombre de la organización es obligatorio.');
      return;
    }
    if (!form.email.trim()) {
      setProblema('El email es obligatorio (lo usás para iniciar sesión).');
      return;
    }
    if (!form.dni.trim()) {
      setProblema('El DNI es obligatorio.');
      return;
    }
    if (form.clave.trim() && form.clave.trim().length < 6) {
      setProblema('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const patch = {
      nombre: form.nombre.trim(),
      email: form.email.trim(),
      dni: form.dni.trim(),
      whatsapp: form.whatsapp.trim(),
      fotoUrl: form.fotoUrl,
      ...(form.clave.trim() ? { clave: form.clave } : {}),
    };

    setGuardando(true);
    try {
      await actualizarOrganizador(org.id, patch);
      setForm((actual) => ({ ...actual, clave: '' }));
      setAviso('Perfil actualizado.');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar el perfil.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <V3Shell rol="organizador">
      <Link to="/organizador" className="v3-link">
        ← Volver a mis jornadas
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">Mi perfil</h1>
          <p className="v3-card-sub">Mantené actualizados los datos de tu organización.</p>
        </div>
        <Pill tono={org.estado === 'aprobado' ? 'ok' : 'wait'}>{NOMBRES_ESTADO_ARBITRO[org.estado]}</Pill>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      {org.estado !== 'aprobado' ? (
        <div className="v3-alert v3-alert--info">
          Tu cuenta sigue pendiente de aprobación por un administrador. Podés actualizar tus datos mientras tanto.
        </div>
      ) : null}

      <section className="v3-card v3-mb">
        <h2 className="v3-card-title">Mis torneos</h2>
        <p className="v3-card-sub">
          Torneos del catálogo asociados a tu cuenta. Las asociaciones nuevas las aprueba un administrador.
        </p>

        {problemaTorneo ? <div className="v3-alert v3-alert--error">{problemaTorneo}</div> : null}
        {avisoTorneo ? <div className="v3-alert v3-alert--ok">{avisoTorneo}</div> : null}

        <h3 className="v3-card-title v3-mt">Torneos asociados</h3>
        <div className="v3-stack v3-mt">
          {misTorneos.map((torneo) => (
            <div key={torneo.id} className="v3-arbitro-row">
              <div className="v3-arbitro-info">
                <strong>{torneo.nombre}</strong>
              </div>
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--danger"
                aria-label={`Desasociar ${torneo.nombre}`}
                onClick={() => void desasociar(torneo.id)}
                disabled={ocupadoTorneo === torneo.id}
              >
                ×
              </button>
            </div>
          ))}
          {!misTorneos.length ? <p className="v3-card-sub">Todavía no tenés torneos asociados a tu cuenta.</p> : null}
        </div>

        {misSolicitudes.length ? (
          <>
            <h3 className="v3-card-title v3-mt">Solicitudes pendientes</h3>
            <div className="v3-stack v3-mt">
              {misSolicitudes.map((solicitud) => (
                <div key={solicitud.id} className="v3-arbitro-row">
                  <div className="v3-arbitro-info">
                    <strong>{nombreTorneo(solicitud.torneoId)}</strong>
                    <p className="v3-small v3-muted">Esperando aprobación del administrador.</p>
                  </div>
                  <button
                    type="button"
                    className="v3-btn v3-btn--sm v3-btn--ghost"
                    aria-label={`Cancelar solicitud de ${nombreTorneo(solicitud.torneoId)}`}
                    onClick={() => void cancelarSolicitud(solicitud.id, solicitud.torneoId)}
                    disabled={ocupadoTorneo === solicitud.id}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <div className="v3-copy v3-mt" style={{ alignItems: 'flex-end' }}>
          <label className="v3-field" style={{ flex: 1, minWidth: 220 }}>
            <span>Asociar un torneo del catálogo</span>
            <select value={torneoElegido} onChange={(evento) => setTorneoElegido(evento.target.value)}>
              <option value="">Elegí un torneo</option>
              {torneosParaSolicitar.map((torneo) => (
                <option key={torneo.id} value={torneo.id}>
                  {torneo.nombre}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="v3-btn v3-btn--primary"
            onClick={() => void solicitarAsociacion()}
            disabled={!torneoElegido || ocupadoTorneo !== ''}
          >
            Solicitar asociación
          </button>
        </div>
        {!torneosParaSolicitar.length ? (
          <p className="v3-small v3-muted v3-mt">
            No hay más torneos disponibles para solicitar. Si falta un torneo, pedile a un administrador que lo cree en
            el catálogo.
          </p>
        ) : null}
      </section>

      <form
        className="v3-stack"
        onSubmit={(evento) => {
          evento.preventDefault();
          void guardar();
        }}
      >
        <section className="v3-card">
          <h2 className="v3-card-title">Cuenta y contacto</h2>
          <p className="v3-card-sub">El email y la contraseña son para iniciar sesión.</p>
          <div className="v3-mt">
            <FotoPicker valor={form.fotoUrl} nombre={form.nombre} onChange={(fotoUrl) => cambiar('fotoUrl', fotoUrl)} />
          </div>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Nombre de la organización / torneo *</span>
              <input value={form.nombre} onChange={(evento) => cambiar('nombre', evento.target.value)} />
            </label>
            <label className="v3-field">
              <span>Email (usuario) *</span>
              <input
                type="email"
                value={form.email}
                onChange={(evento) => cambiar('email', evento.target.value)}
                autoComplete="email"
              />
            </label>
            <label className="v3-field">
              <span>DNI *</span>
              <input
                value={form.dni}
                onChange={(evento) => cambiar('dni', evento.target.value)}
                placeholder="Sin puntos"
                inputMode="numeric"
              />
            </label>
            <label className="v3-field">
              <span>WhatsApp (opcional)</span>
              <input
                value={form.whatsapp}
                onChange={(evento) => cambiar('whatsapp', evento.target.value)}
                placeholder="+54 9 11 ..."
              />
            </label>
            <label className="v3-field">
              <span>Nueva contraseña (opcional)</span>
              <input
                type="password"
                value={form.clave}
                onChange={(evento) => cambiar('clave', evento.target.value)}
                placeholder="Dejar vacío para no cambiar"
                autoComplete="new-password"
              />
            </label>
          </div>
        </section>

        <div className="v3-copy">
          <button type="submit" className="v3-btn v3-btn--primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <Link to="/organizador" className="v3-btn v3-btn--ghost">
            Volver
          </Link>
        </div>
      </form>
    </V3Shell>
  );
};

export default OrganizadorPerfil;
