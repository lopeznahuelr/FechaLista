import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import { ListaResenas, type ResenaVista } from '../../components/v3/Resenas';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  formatearFecha,
  perteneceAOrganizacion,
  type EstadoArbitro,
  type OrganizadorCuenta,
} from '../../lib/v3/types';

const TONO_ESTADO: Record<EstadoArbitro, string> = {
  pendiente: 'wait',
  aprobado: 'ok',
  rechazado: 'danger',
  suspendido: 'danger',
};

const FILTROS: ('todos' | EstadoArbitro)[] = ['pendiente', 'aprobado', 'suspendido', 'rechazado', 'todos'];

interface FilaOrganizadorProps {
  organizador: OrganizadorCuenta;
  abierto: boolean;
  resenas: ResenaVista[];
  onAbrir: () => void;
  onEstado: (estado: EstadoArbitro) => Promise<void>;
  onGuardar: (patch: Partial<OrganizadorCuenta>) => Promise<void>;
}

const FilaOrganizador: React.FC<FilaOrganizadorProps> = ({
  organizador,
  abierto,
  resenas,
  onAbrir,
  onEstado,
  onGuardar,
}) => {
  const {
    torneos,
    solicitudesTorneo,
    asociarTorneoPorEmail,
    desasociarTorneo,
    aprobarSolicitudTorneo,
    rechazarSolicitudTorneo,
  } = useV3();
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({
    nombre: organizador.nombre,
    email: organizador.email,
    dni: organizador.dni,
    whatsapp: organizador.whatsapp,
    clave: organizador.clave,
    fotoUrl: organizador.fotoUrl ?? '',
  });
  const [torneoElegido, setTorneoElegido] = useState('');
  const [problemaTorneo, setProblemaTorneo] = useState('');
  const [avisoTorneo, setAvisoTorneo] = useState('');
  const [ocupadoTorneo, setOcupadoTorneo] = useState('');

  const misTorneos = torneos.filter((torneo) => torneo.organizadorId === organizador.id);
  const misSolicitudes = solicitudesTorneo.filter(
    (solicitud) => solicitud.organizadorId === organizador.id && solicitud.estado === 'pendiente',
  );
  const torneosLibres = torneos.filter((torneo) => !torneo.organizadorId);

  const ejecutarTorneo = async (clave: string, accion: () => Promise<void>, mensaje: string) => {
    setProblemaTorneo('');
    setAvisoTorneo('');
    setOcupadoTorneo(clave);
    try {
      await accion();
      setAvisoTorneo(mensaje);
    } catch (error) {
      setProblemaTorneo(error instanceof Error ? error.message : 'No pudimos actualizar los torneos.');
    } finally {
      setOcupadoTorneo('');
    }
  };

  const asociarTorneo = async () => {
    if (!torneoElegido) return;
    const torneo = torneos.find((item) => item.id === torneoElegido);
    await ejecutarTorneo(
      'asociar',
      async () => {
        await asociarTorneoPorEmail(torneoElegido, organizador.email);
        setTorneoElegido('');
      },
      `${torneo?.nombre ?? 'El torneo'} se asoció a ${organizador.email}.`,
    );
  };

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
    } finally {
      setOcupado(false);
    }
  };

  const guardar = async () => {
    await ejecutar(async () => {
      await onGuardar({
        nombre: form.nombre.trim(),
        email: form.email.trim(),
        dni: form.dni.trim(),
        whatsapp: form.whatsapp.trim(),
        clave: form.clave,
        fotoUrl: form.fotoUrl,
      });
      setEditando(false);
    });
  };

  return (
    <article className={abierto ? 'v3-registro is-open' : 'v3-registro'}>
      <div className="v3-registro-main">
        <Avatar nombre={organizador.nombre} apellido="" foto={organizador.fotoUrl} />
        <div className="v3-registro-id">
          <strong>{organizador.nombre}</strong>
          <span>
            DNI {organizador.dni || '—'} · {organizador.email || 'Sin email'}
          </span>
        </div>
        <div className="v3-registro-dato">
          <span>WhatsApp</span>
          <strong>{organizador.whatsapp || 'Sin WhatsApp'}</strong>
        </div>
        <div className="v3-registro-dato">
          <span>Alta</span>
          <strong>{formatearFecha(organizador.createdAt.slice(0, 10))}</strong>
        </div>
        <div className="v3-registro-estado">
          <Pill tono={TONO_ESTADO[organizador.estado]}>{NOMBRES_ESTADO_ARBITRO[organizador.estado]}</Pill>
        </div>
        <div className="v3-registro-acciones">
          {organizador.estado === 'pendiente' ? (
            <>
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--primary"
                onClick={() => void ejecutar(() => onEstado('aprobado'))}
                disabled={ocupado}
              >
                Aceptar
              </button>
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--danger"
                onClick={() => void ejecutar(() => onEstado('rechazado'))}
                disabled={ocupado}
              >
                Denegar
              </button>
            </>
          ) : null}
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
                <span>Email (usuario)</span>
                <strong>{organizador.email}</strong>
              </div>
              <div className="v3-dato">
                <span>DNI</span>
                <strong>{organizador.dni}</strong>
              </div>
              <div className="v3-dato">
                <span>WhatsApp</span>
                <strong>{organizador.whatsapp || 'Sin WhatsApp'}</strong>
              </div>
              <div className="v3-dato">
                <span>Estado</span>
                <strong>{NOMBRES_ESTADO_ARBITRO[organizador.estado]}</strong>
              </div>
            </div>

            <div className="v3-mt">
              <h3 className="v3-card-title">Torneos organizadores</h3>
              {problemaTorneo ? <div className="v3-alert v3-alert--error">{problemaTorneo}</div> : null}
              {avisoTorneo ? <div className="v3-alert v3-alert--ok">{avisoTorneo}</div> : null}
              <div className="v3-stack v3-mt">
                {misTorneos.map((torneo) => (
                  <div key={torneo.id} className="v3-arbitro-row">
                    <div className="v3-arbitro-info">
                      <strong>{torneo.nombre}</strong>
                    </div>
                    <button
                      type="button"
                      className="v3-btn v3-btn--sm v3-btn--danger"
                      aria-label={`Desasociar ${torneo.nombre} de ${organizador.email}`}
                      onClick={() =>
                        void ejecutarTorneo(
                          torneo.id,
                          () => desasociarTorneo(torneo.id),
                          `${torneo.nombre} se desasoció de ${organizador.nombre}.`,
                        )
                      }
                      disabled={ocupadoTorneo !== ''}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {!misTorneos.length ? <p className="v3-card-sub">Sin torneos asociados.</p> : null}
              </div>

              {misSolicitudes.length ? (
                <div className="v3-mt">
                  <h3 className="v3-card-title">Solicitudes pendientes</h3>
                  <div className="v3-stack v3-mt">
                    {misSolicitudes.map((solicitud) => {
                      const torneo = torneos.find((item) => item.id === solicitud.torneoId);
                      return (
                        <div key={solicitud.id} className="v3-arbitro-row">
                          <div className="v3-arbitro-info">
                            <strong>{torneo?.nombre ?? 'Torneo'}</strong>
                          </div>
                          <div className="v3-copy">
                            <button
                              type="button"
                              className="v3-btn v3-btn--sm v3-btn--primary"
                              onClick={() =>
                                void ejecutarTorneo(
                                  solicitud.id,
                                  () => aprobarSolicitudTorneo(solicitud.id),
                                  `${torneo?.nombre ?? 'El torneo'} se asoció a ${organizador.nombre}.`,
                                )
                              }
                              disabled={ocupadoTorneo !== ''}
                            >
                              Aprobar
                            </button>
                            <button
                              type="button"
                              className="v3-btn v3-btn--sm v3-btn--danger"
                              onClick={() =>
                                void ejecutarTorneo(
                                  solicitud.id,
                                  () => rechazarSolicitudTorneo(solicitud.id),
                                  `Se rechazó la solicitud de ${organizador.nombre}.`,
                                )
                              }
                              disabled={ocupadoTorneo !== ''}
                            >
                              Rechazar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {torneosLibres.length && organizador.estado === 'aprobado' ? (
                <div className="v3-copy v3-mt" style={{ alignItems: 'flex-end' }}>
                  <label className="v3-field" style={{ flex: 1, minWidth: 180 }}>
                    <span>Asociar torneo del catálogo</span>
                    <select value={torneoElegido} onChange={(evento) => setTorneoElegido(evento.target.value)}>
                      <option value="">Elegí un torneo</option>
                      {torneosLibres.map((torneo) => (
                        <option key={torneo.id} value={torneo.id}>
                          {torneo.nombre}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="v3-btn v3-btn--sm v3-btn--primary"
                    onClick={() => void asociarTorneo()}
                    disabled={!torneoElegido || ocupadoTorneo !== ''}
                  >
                    Asociar a esta cuenta
                  </button>
                </div>
              ) : null}
            </div>

            <div className="v3-mt">
              <h3 className="v3-card-title">Reseñas recibidas</h3>
              <ListaResenas resenas={resenas} vacio="Todavía no recibió calificaciones de árbitros." />
            </div>

            <div className="v3-copy v3-mt">
              {organizador.estado === 'aprobado' ? (
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--danger"
                  onClick={() => void ejecutar(() => onEstado('suspendido'))}
                  disabled={ocupado}
                >
                  Suspender
                </button>
              ) : null}
              {organizador.estado === 'rechazado' || organizador.estado === 'suspendido' ? (
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--ghost"
                  onClick={() => void ejecutar(() => onEstado('aprobado'))}
                  disabled={ocupado}
                >
                  Reactivar
                </button>
              ) : null}
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--ghost"
                onClick={() => setEditando((valor) => !valor)}
                disabled={ocupado}
              >
                {editando ? 'Cancelar edición' : 'Editar datos'}
              </button>
            </div>

            {editando ? (
              <div className="v3-caja-edicion v3-mt">
                <h3 className="v3-card-title">Editar organización</h3>
                <div className="v3-mt">
                  <FotoPicker
                    valor={form.fotoUrl}
                    nombre={form.nombre}
                    onChange={(fotoUrl) => setForm((actual) => ({ ...actual, fotoUrl }))}
                  />
                </div>
                <div className="v3-form v3-mt">
                  <label className="v3-field">
                    <span>Nombre</span>
                    <input
                      value={form.nombre}
                      onChange={(evento) => setForm({ ...form, nombre: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field">
                    <span>Email (usuario)</span>
                    <input value={form.email} onChange={(evento) => setForm({ ...form, email: evento.target.value })} />
                  </label>
                  <label className="v3-field">
                    <span>DNI</span>
                    <input value={form.dni} onChange={(evento) => setForm({ ...form, dni: evento.target.value })} />
                  </label>
                  <label className="v3-field">
                    <span>WhatsApp</span>
                    <input
                      value={form.whatsapp}
                      onChange={(evento) => setForm({ ...form, whatsapp: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field v3-field--ancho">
                    <span>Contraseña</span>
                    <input value={form.clave} onChange={(evento) => setForm({ ...form, clave: evento.target.value })} />
                  </label>
                </div>
                <button
                  type="button"
                  className="v3-btn v3-btn--primary v3-mt"
                  onClick={() => void guardar()}
                  disabled={ocupado || !form.nombre.trim() || !form.email.trim() || !form.dni.trim()}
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

const AdminOrganizadores: React.FC<{ embebido?: boolean }> = ({ embebido = false }) => {
  const {
    session,
    organizadores,
    jornadas,
    torneos,
    calificaciones,
    actualizarOrganizador,
    cambiarEstadoOrganizador,
    listo,
  } = useV3();
  const [problema, setProblema] = useState('');
  const [filtro, setFiltro] = useState<'todos' | EstadoArbitro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);

  const conteos = useMemo(
    () => ({
      todos: organizadores.length,
      pendiente: organizadores.filter((org) => org.estado === 'pendiente').length,
      aprobado: organizadores.filter((org) => org.estado === 'aprobado').length,
      rechazado: organizadores.filter((org) => org.estado === 'rechazado').length,
      suspendido: organizadores.filter((org) => org.estado === 'suspendido').length,
    }),
    [organizadores],
  );

  if (!listo) {
    return embebido ? (
      <div className="v3-card">Cargando organizaciones…</div>
    ) : (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando organizaciones…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const ordenados = [...organizadores].sort((a, b) => {
    const prioridad: Record<EstadoArbitro, number> = { pendiente: 0, aprobado: 1, suspendido: 2, rechazado: 3 };
    return prioridad[a.estado] - prioridad[b.estado] || a.nombre.localeCompare(b.nombre);
  });
  const termino = busqueda.trim().toLowerCase();
  const visibles = ordenados
    .filter((org) => filtro === 'todos' || org.estado === filtro)
    .filter((org) => {
      if (!termino) return true;
      return `${org.nombre} ${org.email} ${org.dni} ${org.whatsapp}`.toLowerCase().includes(termino);
    });

  const cambiarEstado = async (organizadorId: string, estado: EstadoArbitro) => {
    setProblema('');
    try {
      await cambiarEstadoOrganizador(organizadorId, estado);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos actualizar la organización.');
    }
  };

  const guardarOrganizador = async (organizadorId: string, patch: Partial<OrganizadorCuenta>) => {
    setProblema('');
    try {
      await actualizarOrganizador(organizadorId, patch);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar los cambios.');
    }
  };

  const contenido = (
    <>
      <div className="v3-actions">
        <div>
          <h2 className="v3-card-title">Organizaciones</h2>
          <p className="v3-card-sub">
            Aprobá cuentas para que puedan ingresar a su panel y hacer seguimiento de sus jornadas.
          </p>
        </div>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{conteos.todos}</strong>
          <small>cuentas creadas</small>
        </div>
        <div className="v3-kpi">
          <span>Aprobadas</span>
          <strong>{conteos.aprobado}</strong>
          <small>pueden ingresar</small>
        </div>
        <div className="v3-kpi">
          <span>Pendientes</span>
          <strong>{conteos.pendiente}</strong>
          <small>esperando validación</small>
        </div>
        <div className="v3-kpi">
          <span>Fuera de la red</span>
          <strong>{conteos.suspendido + conteos.rechazado}</strong>
          <small>rechazadas o suspendidas</small>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      <div className="v3-lista-controles">
        <label className="v3-field v3-buscador">
          <span>Buscar</span>
          <input
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Nombre, DNI, email o WhatsApp"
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
              {opcion === 'todos' ? 'Todos' : NOMBRES_ESTADO_ARBITRO[opcion]} ({conteos[opcion]})
            </button>
          ))}
        </div>
      </div>

      <div className="v3-lista">
        {visibles.map((org) => (
          <FilaOrganizador
            key={org.id}
            organizador={org}
            abierto={abierto === org.id}
            resenas={calificaciones
              .filter(
                (item) =>
                  item.autorRol === 'arbitro' &&
                  (item.receptorId === `org:${org.id}` ||
                    jornadas.some(
                      (jornada) => jornada.id === item.jornadaId && perteneceAOrganizacion(jornada, org, torneos),
                    )),
              )
              .map((item) => ({
                id: item.id,
                puntaje: item.puntaje,
                comentario: item.comentario,
                autorNombre: '',
                autorRol: item.autorRol,
                anonima: true,
                fecha: item.createdAt,
                contexto: jornadas.find((jornada) => jornada.id === item.jornadaId)?.torneo,
              }))}
            onAbrir={() => setAbierto((actual) => (actual === org.id ? null : org.id))}
            onEstado={(estado) => cambiarEstado(org.id, estado)}
            onGuardar={(patch) => guardarOrganizador(org.id, patch)}
          />
        ))}
        {!visibles.length ? (
          <div className="v3-vacio">
            <strong>No hay organizaciones {filtro === 'todos' ? 'cargadas' : 'en este estado'}</strong>
            <p>Cuando una organización cree su cuenta, va a aparecer acá para que la valides.</p>
          </div>
        ) : null}
      </div>
    </>
  );

  return embebido ? contenido : <V3Shell rol="admin">{contenido}</V3Shell>;
};

export default AdminOrganizadores;
