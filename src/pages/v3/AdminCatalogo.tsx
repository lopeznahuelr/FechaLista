import { useState, type ReactNode } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

import UbicacionFields from '../../components/v3/UbicacionFields';
import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import { direccionCompleta, type NuevaSede, type OpcionCatalogo, type Sede, type TorneoV3 } from '../../lib/v3/types';
import { normalizarProvincia } from '../../lib/v3/ubicaciones';

type SeccionCatalogo = 'sedes' | 'torneos' | 'categorias' | 'tipos';

const SECCIONES: { id: SeccionCatalogo; label: string }[] = [
  { id: 'sedes', label: 'Sedes' },
  { id: 'torneos', label: 'Torneos' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'tipos', label: 'Tipos de torneo' },
];

function esSeccion(valor: string | null): valor is SeccionCatalogo {
  return valor === 'sedes' || valor === 'torneos' || valor === 'categorias' || valor === 'tipos';
}

const SEDE_VACIA: NuevaSede = {
  nombre: '',
  direccion: '',
  localidad: '',
  provincia: '',
  pais: 'Argentina',
};

const CatalogoSedes: React.FC = () => {
  const { sedes, jornadas, crearSede, actualizarSede } = useV3();
  const [nueva, setNueva] = useState<NuevaSede>(SEDE_VACIA);
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<NuevaSede>(SEDE_VACIA);

  const crear = async () => {
    setProblema('');
    setAviso('');
    setGuardando(true);
    try {
      const datos: NuevaSede = { ...nueva, provincia: normalizarProvincia(nueva.pais, nueva.provincia) };
      const nombre = datos.nombre.trim();
      await crearSede(datos);
      setNueva(SEDE_VACIA);
      setAviso(`"${nombre}" se agregó al catálogo de sedes.`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear la sede.');
    } finally {
      setGuardando(false);
    }
  };

  const empezarEdicion = (sede: Sede) => {
    setProblema('');
    setAviso('');
    setEditandoId(sede.id);
    setEdicion({
      nombre: sede.nombre,
      direccion: sede.direccion,
      localidad: sede.localidad,
      provincia: normalizarProvincia(sede.pais, sede.provincia),
      pais: sede.pais,
    });
  };

  const guardarEdicion = async () => {
    if (!editandoId) return;
    setProblema('');
    setAviso('');
    setGuardando(true);
    try {
      const datos: NuevaSede = { ...edicion, provincia: normalizarProvincia(edicion.pais, edicion.provincia) };
      const nombre = datos.nombre.trim();
      await actualizarSede(editandoId, datos);
      setEditandoId(null);
      setAviso(`"${nombre}" se actualizó correctamente.`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar la sede.');
    } finally {
      setGuardando(false);
    }
  };

  const jornadasEnSede = (sedeId: string) => jornadas.filter((jornada) => jornada.sedeId === sedeId).length;

  return (
    <>
      <p className="v3-card-sub v3-mb">
        Cada sede tiene su dirección completa (dirección, localidad, provincia y país). Al elegir una sede en una
        jornada, esos datos se autocompletan.
      </p>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <div className="v3-split">
        <form
          className="v3-card"
          onSubmit={(evento) => {
            evento.preventDefault();
            void crear();
          }}
        >
          <h2 className="v3-card-title">Nueva sede</h2>
          <div className="v3-form v3-mt">
            <label className="v3-field v3-field--ancho">
              <span>Nombre de la sede *</span>
              <input
                value={nueva.nombre}
                onChange={(evento) => setNueva({ ...nueva, nombre: evento.target.value })}
                placeholder="Ej: Ciao Futsal"
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Dirección *</span>
              <input
                value={nueva.direccion}
                onChange={(evento) => setNueva({ ...nueva, direccion: evento.target.value })}
                placeholder="Calle y número"
              />
            </label>
            <label className="v3-field">
              <span>Localidad *</span>
              <input
                value={nueva.localidad}
                onChange={(evento) => setNueva({ ...nueva, localidad: evento.target.value })}
                placeholder="Ej: Villa Crespo"
              />
            </label>
            <UbicacionFields
              pais={nueva.pais}
              provincia={nueva.provincia}
              labelProvincia="Provincia *"
              labelPais="País *"
              onChange={(patch) => setNueva({ ...nueva, ...patch })}
            />
          </div>
          <button type="submit" className="v3-btn v3-btn--primary v3-mt" disabled={guardando}>
            {guardando && !editandoId ? 'Guardando…' : 'Agregar sede'}
          </button>
        </form>

        <section className="v3-card">
          <div className="v3-card-head">
            <div>
              <h2 className="v3-card-title">Sedes cargadas</h2>
              <p className="v3-card-sub">{sedes.length} en el selector de jornadas</p>
            </div>
          </div>
          <div className="v3-stack v3-mt">
            {sedes.map((sede) => (
              <div key={sede.id} className="v3-arbitro-row">
                {editandoId === sede.id ? (
                  <div className="v3-form" style={{ width: '100%' }}>
                    <label className="v3-field v3-field--ancho">
                      <span>Nombre de la sede</span>
                      <input
                        value={edicion.nombre}
                        onChange={(evento) => setEdicion({ ...edicion, nombre: evento.target.value })}
                      />
                    </label>
                    <label className="v3-field v3-field--ancho">
                      <span>Dirección</span>
                      <input
                        value={edicion.direccion}
                        onChange={(evento) => setEdicion({ ...edicion, direccion: evento.target.value })}
                      />
                    </label>
                    <label className="v3-field">
                      <span>Localidad</span>
                      <input
                        value={edicion.localidad}
                        onChange={(evento) => setEdicion({ ...edicion, localidad: evento.target.value })}
                      />
                    </label>
                    <UbicacionFields
                      pais={edicion.pais}
                      provincia={edicion.provincia}
                      labelProvincia="Provincia"
                      labelPais="País"
                      onChange={(patch) => setEdicion({ ...edicion, ...patch })}
                    />
                    <div className="v3-copy v3-field--ancho">
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--primary"
                        onClick={() => void guardarEdicion()}
                        disabled={guardando}
                      >
                        {guardando ? 'Guardando…' : 'Guardar'}
                      </button>
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--ghost"
                        onClick={() => setEditandoId(null)}
                        disabled={guardando}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="v3-arbitro-info">
                      <strong>{sede.nombre}</strong>
                      <p>{direccionCompleta(sede)}</p>
                      <p className="v3-small v3-muted">
                        {jornadasEnSede(sede.id)} jornada{jornadasEnSede(sede.id) === 1 ? '' : 's'} asociada
                        {jornadasEnSede(sede.id) === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="v3-copy">
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--ghost"
                        onClick={() => empezarEdicion(sede)}
                      >
                        Editar
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {!sedes.length ? (
              <div className="v3-vacio">
                <strong>Todavía no hay sedes</strong>
                <p>Cargá la primera sede con su dirección completa para usarla en las jornadas.</p>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
};

const TorneoAsociacionAdmin: React.FC<{ torneo: TorneoV3 }> = ({ torneo }) => {
  const {
    organizadores,
    solicitudesTorneo,
    asociarTorneoPorEmail,
    desasociarTorneo,
    aprobarSolicitudTorneo,
    rechazarSolicitudTorneo,
  } = useV3();
  const [email, setEmail] = useState('');
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState('');

  const asociada = organizadores.find((org) => org.id === torneo.organizadorId);
  const pendientes = solicitudesTorneo.filter(
    (solicitud) => solicitud.torneoId === torneo.id && solicitud.estado === 'pendiente',
  );

  const ejecutar = async (clave: string, accion: () => Promise<void>, mensaje: string) => {
    setProblema('');
    setAviso('');
    setOcupado(clave);
    try {
      await accion();
      setAviso(mensaje);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos actualizar la asociación.');
    } finally {
      setOcupado('');
    }
  };

  const asociar = async () => {
    const correo = email.trim();
    if (!correo) {
      setProblema('Ingresá el email de una cuenta de organización aprobada.');
      return;
    }
    await ejecutar(
      'asociar',
      async () => {
        await asociarTorneoPorEmail(torneo.id, correo);
        setEmail('');
      },
      `${torneo.nombre} se asoció a ${correo}.`,
    );
  };

  return (
    <div className="v3-mt">
      <p className="v3-small">
        <strong>Asociación:</strong> {asociada ? `${asociada.nombre} (${asociada.email})` : 'Sin organización asociada'}
      </p>
      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      {asociada ? (
        <button
          type="button"
          className="v3-btn v3-btn--sm v3-btn--danger v3-mt"
          aria-label={`Desasociar ${torneo.nombre} de ${asociada.email}`}
          onClick={() =>
            void ejecutar(
              'desasociar',
              () => desasociarTorneo(torneo.id),
              `${torneo.nombre} se desasoció de ${asociada.nombre}.`,
            )
          }
          disabled={ocupado !== ''}
        >
          Desasociar
        </button>
      ) : (
        <div className="v3-copy v3-mt" style={{ alignItems: 'flex-end' }}>
          <label className="v3-field" style={{ flex: 1, minWidth: 180 }}>
            <span>Email de la organización</span>
            <input
              type="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder="organizacion@email.com"
              aria-label={`Email para asociar ${torneo.nombre}`}
            />
          </label>
          <button
            type="button"
            className="v3-btn v3-btn--sm v3-btn--primary"
            onClick={() => void asociar()}
            disabled={ocupado !== '' || !email.trim()}
          >
            Asociar por email
          </button>
        </div>
      )}

      {pendientes.length ? (
        <div className="v3-mt">
          <span className="v3-small v3-muted">Solicitudes pendientes</span>
          {pendientes.map((solicitud) => {
            const org = organizadores.find((item) => item.id === solicitud.organizadorId);
            const nombre = org?.nombre ?? 'Organización';
            return (
              <div key={solicitud.id} className="v3-copy v3-mt">
                <span className="v3-small">
                  {nombre} ({org?.email ?? solicitud.organizadorId})
                </span>
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--primary"
                  aria-label={`Aprobar solicitud de ${nombre} para ${torneo.nombre}`}
                  onClick={() =>
                    void ejecutar(
                      solicitud.id,
                      () => aprobarSolicitudTorneo(solicitud.id),
                      `${torneo.nombre} se asoció a ${nombre}.`,
                    )
                  }
                  disabled={ocupado !== ''}
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--danger"
                  aria-label={`Rechazar solicitud de ${nombre} para ${torneo.nombre}`}
                  onClick={() =>
                    void ejecutar(
                      solicitud.id,
                      () => rechazarSolicitudTorneo(solicitud.id),
                      `Se rechazó la solicitud de ${nombre}.`,
                    )
                  }
                  disabled={ocupado !== ''}
                >
                  Rechazar
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

interface CatalogoSimpleProps {
  singular: string;
  titulo: string;
  descripcion: string;
  campoLabel: string;
  placeholder: string;
  textoAgregar: string;
  textoVacio: string;
  textoVacioAyuda: string;
  items: OpcionCatalogo[];
  onCrear: (nombre: string) => Promise<unknown>;
  onActualizar: (id: string, nombre: string) => Promise<void>;
  onEliminar: (id: string) => Promise<void>;
  renderExtra?: (item: OpcionCatalogo) => ReactNode;
}

const CatalogoSimple: React.FC<CatalogoSimpleProps> = ({
  singular,
  titulo,
  descripcion,
  campoLabel,
  placeholder,
  textoAgregar,
  textoVacio,
  textoVacioAyuda,
  items,
  onCrear,
  onActualizar,
  onEliminar,
  renderExtra,
}) => {
  const [nombre, setNombre] = useState('');
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nombreEdicion, setNombreEdicion] = useState('');
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);

  const agregar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setProblema('');
    setAviso('');
    const limpio = nombre.trim();
    setGuardando(true);
    try {
      await onCrear(limpio);
      setNombre('');
      setAviso(`"${limpio}" se agregó al catálogo.`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : `No pudimos agregar el ${singular}.`);
    } finally {
      setGuardando(false);
    }
  };

  const empezarEdicion = (item: OpcionCatalogo) => {
    setProblema('');
    setAviso('');
    setEditandoId(item.id);
    setNombreEdicion(item.nombre);
  };

  const guardarEdicion = async (item: OpcionCatalogo) => {
    setProblema('');
    setAviso('');
    setOcupadoId(item.id);
    try {
      const limpio = nombreEdicion.trim();
      await onActualizar(item.id, limpio);
      setEditandoId(null);
      setNombreEdicion('');
      setAviso(`"${limpio}" se actualizó correctamente.`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : `No pudimos actualizar el ${singular}.`);
    } finally {
      setOcupadoId(null);
    }
  };

  const eliminar = async (item: OpcionCatalogo) => {
    setProblema('');
    setAviso('');
    setOcupadoId(item.id);
    try {
      await onEliminar(item.id);
      if (editandoId === item.id) setEditandoId(null);
      setAviso(`"${item.nombre}" se eliminó del catálogo.`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : `No pudimos eliminar el ${singular}.`);
    } finally {
      setOcupadoId(null);
    }
  };

  return (
    <>
      <p className="v3-card-sub v3-mb">{descripcion}</p>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <div className="v3-split">
        <form className="v3-card" onSubmit={(evento) => void agregar(evento)}>
          <h2 className="v3-card-title">Agregar {singular}</h2>
          <p className="v3-card-sub">
            Al guardarlo queda disponible en los selectores de jornadas y perfiles. Solo un administrador puede
            administrar este catálogo.
          </p>
          <label className="v3-field v3-mt">
            <span>{campoLabel}</span>
            <input value={nombre} onChange={(evento) => setNombre(evento.target.value)} placeholder={placeholder} />
          </label>
          <button type="submit" className="v3-btn v3-btn--primary v3-mt" disabled={guardando}>
            {guardando ? 'Agregando…' : textoAgregar}
          </button>
        </form>

        <aside className="v3-card">
          <div className="v3-card-head">
            <div>
              <h2 className="v3-card-title">{titulo}</h2>
              <p className="v3-card-sub">{items.length} en el catálogo</p>
            </div>
          </div>
          <div className="v3-stack v3-mt">
            {items.map((item) => (
              <div key={item.id} className="v3-arbitro-row">
                {editandoId === item.id ? (
                  <div className="v3-copy" style={{ flex: 1, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <label className="v3-field" style={{ flex: 1, minWidth: 180 }}>
                      <span>Editar {singular}</span>
                      <input
                        value={nombreEdicion}
                        onChange={(evento) => setNombreEdicion(evento.target.value)}
                        aria-label={`Nuevo nombre de ${singular}`}
                      />
                    </label>
                    <button
                      type="button"
                      className="v3-btn v3-btn--sm v3-btn--primary"
                      onClick={() => void guardarEdicion(item)}
                      disabled={ocupadoId === item.id}
                    >
                      {ocupadoId === item.id ? 'Guardando…' : 'Guardar'}
                    </button>
                    <button
                      type="button"
                      className="v3-btn v3-btn--sm v3-btn--ghost"
                      onClick={() => {
                        setEditandoId(null);
                        setNombreEdicion('');
                      }}
                      disabled={ocupadoId === item.id}
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="v3-arbitro-info">
                      <strong>{item.nombre}</strong>
                      {renderExtra ? renderExtra(item) : null}
                    </div>
                    <div className="v3-copy">
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--ghost"
                        onClick={() => empezarEdicion(item)}
                        disabled={ocupadoId === item.id}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--danger"
                        onClick={() => void eliminar(item)}
                        disabled={ocupadoId === item.id}
                      >
                        {ocupadoId === item.id ? 'Eliminando…' : 'Eliminar'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {!items.length ? (
              <div className="v3-vacio">
                <strong>{textoVacio}</strong>
                <p>{textoVacioAyuda}</p>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  );
};

const AdminCatalogo: React.FC = () => {
  const {
    session,
    sedes,
    torneos,
    categorias,
    tiposTorneo,
    crearTorneo,
    actualizarTorneo,
    eliminarTorneo,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria,
    crearTipoTorneo,
    actualizarTipoTorneo,
    eliminarTipoTorneo,
    listo,
  } = useV3();
  const [params, setParams] = useSearchParams();
  const param = params.get('seccion');
  const seccion: SeccionCatalogo = esSeccion(param) ? param : 'sedes';

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando catálogo…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const conteos: Record<SeccionCatalogo, number> = {
    sedes: sedes.length,
    torneos: torneos.length,
    categorias: categorias.length,
    tipos: tiposTorneo.length,
  };

  const irASeccion = (siguiente: SeccionCatalogo) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set('seccion', siguiente);
    setParams(nuevos, { replace: true });
  };

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Catálogo</h1>
          <p className="v3-card-sub">
            Administrá desde un solo lugar las sedes, los torneos, las categorías y los tipos de torneo (libre, mixto,
            femenino, senior…).
          </p>
        </div>
      </div>

      <div className="v3-tabs" aria-label="Secciones del catálogo">
        {SECCIONES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`v3-tab${seccion === item.id ? ' is-active' : ''}`}
            aria-pressed={seccion === item.id}
            aria-label={item.label}
            onClick={() => irASeccion(item.id)}
          >
            {item.label}
            <span className="v3-tab-badge">{conteos[item.id]}</span>
          </button>
        ))}
      </div>

      {seccion === 'sedes' ? <CatalogoSedes /> : null}
      {seccion === 'torneos' ? (
        <CatalogoSimple
          singular="torneo"
          titulo="Torneos disponibles"
          descripcion="Estos torneos aparecen en el selector al publicar una jornada. Los torneos temporales se cargan con la opción “Otro” y no se guardan acá."
          campoLabel="Nombre del torneo *"
          placeholder="Ej: Liga Metropolitana"
          textoAgregar="Agregar torneo"
          textoVacio="Todavía no hay torneos"
          textoVacioAyuda="Agregá el primero para que aparezca en las jornadas."
          items={torneos}
          onCrear={crearTorneo}
          onActualizar={actualizarTorneo}
          onEliminar={eliminarTorneo}
          renderExtra={(item) => {
            const torneo = torneos.find((candidato) => candidato.id === item.id);
            return torneo ? <TorneoAsociacionAdmin torneo={torneo} /> : null;
          }}
        />
      ) : null}
      {seccion === 'categorias' ? (
        <CatalogoSimple
          singular="categoría"
          titulo="Categorías disponibles"
          descripcion="Se usan al cargar los partidos de una jornada y en el perfil de los árbitros. Podés agregar, renombrar o quitar categorías del catálogo."
          campoLabel="Nombre de la categoría *"
          placeholder="Ej: Sub-16"
          textoAgregar="Agregar categoría"
          textoVacio="Todavía no hay categorías"
          textoVacioAyuda="Agregá la primera categoría para usarla en los partidos."
          items={categorias}
          onCrear={crearCategoria}
          onActualizar={actualizarCategoria}
          onEliminar={eliminarCategoria}
        />
      ) : null}
      {seccion === 'tipos' ? (
        <CatalogoSimple
          singular="tipo de torneo"
          titulo="Tipos de torneo disponibles"
          descripcion="Definen el tipo de competencia de cada partido: libre, mixto, femenino, senior u otros que agregues. Se eligen al cargar cada partido de la jornada."
          campoLabel="Nombre del tipo de torneo *"
          placeholder="Ej: Senior"
          textoAgregar="Agregar tipo de torneo"
          textoVacio="Todavía no hay tipos de torneo"
          textoVacioAyuda="Agregá el primero para elegirlo en los partidos."
          items={tiposTorneo}
          onCrear={crearTipoTorneo}
          onActualizar={actualizarTipoTorneo}
          onEliminar={eliminarTipoTorneo}
        />
      ) : null}
    </V3Shell>
  );
};

export default AdminCatalogo;
