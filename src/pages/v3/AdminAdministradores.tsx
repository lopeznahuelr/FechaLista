import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ADMINISTRADOR,
  formatearFecha,
  type AdministradorCuenta,
  type EstadoAdministrador,
} from '../../lib/v3/types';

const TONO_ESTADO: Record<EstadoAdministrador, string> = {
  activo: 'ok',
  suspendido: 'danger',
};

const FILTROS: ('todos' | EstadoAdministrador)[] = ['todos', 'activo', 'suspendido'];

const ETIQUETA_FILTRO: Record<'todos' | EstadoAdministrador, string> = {
  todos: 'Todos',
  activo: 'Activos',
  suspendido: 'Suspendidos',
};

interface FilaAdministradorProps {
  administrador: AdministradorCuenta;
  esPropia: boolean;
  abierto: boolean;
  onAbrir: () => void;
  onEstado: (estado: EstadoAdministrador) => Promise<void>;
  onGuardar: (patch: Partial<AdministradorCuenta>) => Promise<void>;
}

const FilaAdministrador: React.FC<FilaAdministradorProps> = ({
  administrador,
  esPropia,
  abierto,
  onAbrir,
  onEstado,
  onGuardar,
}) => {
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState('');
  const [form, setForm] = useState({
    nombre: administrador.nombre,
    email: administrador.email,
    clave: administrador.clave,
    fotoUrl: administrador.fotoUrl ?? '',
  });

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
    } finally {
      setOcupado(false);
    }
  };

  const guardar = async () => {
    setErrorEdicion('');
    if (!form.nombre.trim() || !form.email.trim()) {
      setErrorEdicion('Completá nombre y email o usuario.');
      return;
    }
    if (form.clave.length < 6) {
      setErrorEdicion('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    await ejecutar(async () => {
      try {
        await onGuardar({
          nombre: form.nombre.trim(),
          email: form.email.trim(),
          clave: form.clave,
          fotoUrl: form.fotoUrl,
        });
        setEditando(false);
      } catch {
        // El panel muestra el mensaje de error.
      }
    });
  };

  return (
    <article className={abierto ? 'v3-registro is-open' : 'v3-registro'}>
      <div className="v3-registro-main">
        <Avatar nombre={administrador.nombre} apellido="" foto={administrador.fotoUrl} />
        <div className="v3-registro-id">
          <strong>
            {administrador.nombre}
            {esPropia ? ' (vos)' : ''}
          </strong>
          <span>{administrador.email || 'Sin email'}</span>
        </div>
        <div className="v3-registro-dato">
          <span>Rol</span>
          <strong>Administrador</strong>
        </div>
        <div className="v3-registro-dato">
          <span>Alta</span>
          <strong>{formatearFecha(administrador.createdAt.slice(0, 10))}</strong>
        </div>
        <div className="v3-registro-estado">
          <Pill tono={TONO_ESTADO[administrador.estado]}>{NOMBRES_ESTADO_ADMINISTRADOR[administrador.estado]}</Pill>
        </div>
        <div className="v3-registro-acciones">
          <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={onAbrir}>
            {abierto ? 'Cerrar' : 'Ver ficha'}
          </button>
        </div>
      </div>

      {abierto ? (
        <div className="v3-registro-detalle">
          <div className="v3-registro-ficha">
            <div className="v3-datos">
              <div className="v3-dato">
                <span>Email o usuario</span>
                <strong>{administrador.email}</strong>
              </div>
              <div className="v3-dato">
                <span>Estado</span>
                <strong>{NOMBRES_ESTADO_ADMINISTRADOR[administrador.estado]}</strong>
              </div>
              <div className="v3-dato">
                <span>Alta</span>
                <strong>{formatearFecha(administrador.createdAt.slice(0, 10))}</strong>
              </div>
              <div className="v3-dato">
                <span>Acceso</span>
                <strong>{administrador.estado === 'activo' ? 'Panel completo' : 'Bloqueado'}</strong>
              </div>
            </div>

            <div className="v3-copy v3-mt">
              {administrador.estado === 'activo' && !esPropia ? (
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--danger"
                  onClick={() => void ejecutar(() => onEstado('suspendido'))}
                  disabled={ocupado}
                >
                  Suspender
                </button>
              ) : null}
              {administrador.estado === 'suspendido' ? (
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--ghost"
                  onClick={() => void ejecutar(() => onEstado('activo'))}
                  disabled={ocupado}
                >
                  Reactivar
                </button>
              ) : null}
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--ghost"
                onClick={() => {
                  setErrorEdicion('');
                  setEditando((valor) => !valor);
                }}
                disabled={ocupado}
              >
                {editando ? 'Cancelar edición' : 'Editar datos'}
              </button>
            </div>

            {editando ? (
              <div className="v3-caja-edicion v3-mt">
                <h3 className="v3-card-title">Editar administrador</h3>
                {esPropia ? (
                  <p className="v3-small v3-muted">
                    Estás editando tu propia cuenta. Si cambiás el usuario o la contraseña, usalos la próxima vez que
                    ingreses.
                  </p>
                ) : null}
                <div className="v3-mt">
                  <FotoPicker
                    valor={form.fotoUrl}
                    nombre={form.nombre}
                    onChange={(fotoUrl) => setForm((actual) => ({ ...actual, fotoUrl }))}
                  />
                </div>
                {errorEdicion ? <div className="v3-alert v3-alert--error">{errorEdicion}</div> : null}
                <div className="v3-form v3-mt">
                  <label className="v3-field">
                    <span>Nombre</span>
                    <input
                      value={form.nombre}
                      onChange={(evento) => setForm({ ...form, nombre: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field">
                    <span>Email o usuario</span>
                    <input value={form.email} onChange={(evento) => setForm({ ...form, email: evento.target.value })} />
                  </label>
                  <label className="v3-field v3-field--ancho">
                    <span>Contraseña</span>
                    <input
                      value={form.clave}
                      onChange={(evento) => setForm({ ...form, clave: evento.target.value })}
                      autoComplete="new-password"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="v3-btn v3-btn--primary v3-mt"
                  onClick={() => void guardar()}
                  disabled={ocupado}
                >
                  Guardar cambios
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
};

const AdminAdministradores: React.FC<{ embebido?: boolean }> = ({ embebido = false }) => {
  const { session, administradores, crearAdministrador, actualizarAdministrador, listo } = useV3();
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [filtro, setFiltro] = useState<'todos' | EstadoAdministrador>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [mostrarAlta, setMostrarAlta] = useState(false);
  const [guardandoAlta, setGuardandoAlta] = useState(false);
  const [altaAceptaTerminos, setAltaAceptaTerminos] = useState(false);
  const [nuevo, setNuevo] = useState({
    nombre: '',
    email: '',
    clave: '',
    fotoUrl: '',
  });

  const conteos = useMemo(
    () => ({
      todos: administradores.length,
      activo: administradores.filter((admin) => admin.estado === 'activo').length,
      suspendido: administradores.filter((admin) => admin.estado === 'suspendido').length,
    }),
    [administradores],
  );

  if (!listo) {
    return embebido ? (
      <div className="v3-card">Cargando administradores…</div>
    ) : (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando administradores…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const ordenados = [...administradores].sort((a, b) => {
    const prioridad: Record<EstadoAdministrador, number> = { activo: 0, suspendido: 1 };
    return prioridad[a.estado] - prioridad[b.estado] || a.nombre.localeCompare(b.nombre);
  });
  const termino = busqueda.trim().toLowerCase();
  const visibles = ordenados
    .filter((admin) => filtro === 'todos' || admin.estado === filtro)
    .filter((admin) => {
      if (!termino) return true;
      return `${admin.nombre} ${admin.email}`.toLowerCase().includes(termino);
    });

  const abrirAlta = () => {
    setProblema('');
    setAviso('');
    setMostrarAlta((valor) => !valor);
  };

  const crear = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setProblema('');
    setAviso('');
    if (!nuevo.nombre.trim() || !nuevo.email.trim()) {
      setProblema('Completá nombre y email o usuario.');
      return;
    }
    if (nuevo.clave.length < 6) {
      setProblema('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!altaAceptaTerminos) {
      setProblema('Confirmá que la persona aceptó los términos y condiciones.');
      return;
    }
    setGuardandoAlta(true);
    try {
      await crearAdministrador({
        nombre: nuevo.nombre.trim(),
        email: nuevo.email.trim(),
        clave: nuevo.clave,
        fotoUrl: nuevo.fotoUrl,
      });
      setNuevo({ nombre: '', email: '', clave: '', fotoUrl: '' });
      setAltaAceptaTerminos(false);
      setMostrarAlta(false);
      setAviso('Administrador creado.');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear el administrador.');
    } finally {
      setGuardandoAlta(false);
    }
  };

  const cambiarEstado = async (administradorId: string, estado: EstadoAdministrador) => {
    setProblema('');
    setAviso('');
    try {
      await actualizarAdministrador(administradorId, { estado });
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos actualizar el administrador.');
    }
  };

  const guardar = async (administradorId: string, patch: Partial<AdministradorCuenta>) => {
    setProblema('');
    setAviso('');
    try {
      await actualizarAdministrador(administradorId, patch);
      setAviso('Cambios guardados.');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar los cambios.');
      throw error;
    }
  };

  const contenido = (
    <>
      <div className="v3-actions">
        <div>
          <h2 className="v3-card-title">Administradores</h2>
          <p className="v3-card-sub">
            Cuentas con acceso total al panel. Solo desde acá se pueden crear, editar o suspender administradores.
          </p>
        </div>
        <button type="button" className="v3-btn v3-btn--primary" onClick={abrirAlta}>
          {mostrarAlta ? 'Cerrar alta' : '+ Nuevo administrador'}
        </button>
      </div>

      {mostrarAlta ? (
        <section className="v3-card v3-mb">
          <h3 className="v3-card-title">Nuevo administrador</h3>
          <p className="v3-card-sub">
            Va a poder ingresar desde el login con el usuario y la contraseña que definas acá.
          </p>
          <div className="v3-mt">
            <FotoPicker
              valor={nuevo.fotoUrl}
              nombre={nuevo.nombre || 'A'}
              onChange={(fotoUrl) => setNuevo((actual) => ({ ...actual, fotoUrl }))}
            />
          </div>
          <form className="v3-form v3-mt" onSubmit={crear}>
            <label className="v3-field">
              <span>Nombre *</span>
              <input
                value={nuevo.nombre}
                onChange={(evento) => setNuevo({ ...nuevo, nombre: evento.target.value })}
                placeholder="Ej: Martina Gómez"
              />
            </label>
            <label className="v3-field">
              <span>Email o usuario *</span>
              <input
                value={nuevo.email}
                onChange={(evento) => setNuevo({ ...nuevo, email: evento.target.value })}
                placeholder="admin@fechalista.com"
                autoComplete="off"
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Contraseña *</span>
              <input
                value={nuevo.clave}
                onChange={(evento) => setNuevo({ ...nuevo, clave: evento.target.value })}
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
              />
            </label>
            <div className="v3-terminos-acepto v3-field--ancho">
              <label className="v3-check">
                <input
                  type="checkbox"
                  checked={altaAceptaTerminos}
                  onChange={(evento) => setAltaAceptaTerminos(evento.target.checked)}
                  aria-label="Confirmo que la persona aceptó los términos y condiciones"
                />
                La persona aceptó los
              </label>
              <Link to="/terminos" target="_blank" rel="noopener noreferrer" className="v3-link">
                términos y condiciones
              </Link>
              <span className="v3-muted">*</span>
            </div>
            <div className="v3-copy v3-field--ancho">
              <button type="submit" className="v3-btn v3-btn--primary" disabled={guardandoAlta}>
                {guardandoAlta ? 'Creando…' : 'Crear administrador'}
              </button>
              <button
                type="button"
                className="v3-btn v3-btn--ghost"
                onClick={() => setMostrarAlta(false)}
                disabled={guardandoAlta}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{conteos.todos}</strong>
          <small>cuentas admin</small>
        </div>
        <div className="v3-kpi">
          <span>Activos</span>
          <strong>{conteos.activo}</strong>
          <small>pueden ingresar</small>
        </div>
        <div className="v3-kpi">
          <span>Suspendidos</span>
          <strong>{conteos.suspendido}</strong>
          <small>sin acceso</small>
        </div>
        <div className="v3-kpi">
          <span>Rol</span>
          <strong>Admin</strong>
          <small>acceso total al panel</small>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <div className="v3-lista-controles">
        <label className="v3-field v3-buscador">
          <span>Buscar</span>
          <input
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Nombre, usuario o email"
          />
        </label>
        <div className="v3-copy">
          {FILTROS.map((opcion) => (
            <button
              key={opcion}
              type="button"
              className={filtro === opcion ? 'v3-btn v3-btn--sm v3-btn--primary' : 'v3-btn v3-btn--sm v3-btn--ghost'}
              onClick={() => setFiltro(opcion)}
            >
              {ETIQUETA_FILTRO[opcion]} ({conteos[opcion]})
            </button>
          ))}
        </div>
      </div>

      <div className="v3-lista">
        {visibles.map((admin) => (
          <FilaAdministrador
            key={admin.id}
            administrador={admin}
            esPropia={admin.id === session.adminId}
            abierto={abierto === admin.id}
            onAbrir={() => setAbierto((actual) => (actual === admin.id ? null : admin.id))}
            onEstado={(estado) => cambiarEstado(admin.id, estado)}
            onGuardar={(patch) => guardar(admin.id, patch)}
          />
        ))}
        {!visibles.length ? (
          <div className="v3-vacio">
            <strong>No hay administradores {filtro === 'todos' ? 'cargados' : 'en este estado'}</strong>
            <p>Creá una cuenta nueva desde el botón “+ Nuevo administrador”.</p>
          </div>
        ) : null}
      </div>
    </>
  );

  return embebido ? contenido : <V3Shell rol="admin">{contenido}</V3Shell>;
};

export default AdminAdministradores;
