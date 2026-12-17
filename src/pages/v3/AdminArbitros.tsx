import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import { ListaResenas, type ResenaVista } from '../../components/v3/Resenas';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  formatearPesos,
  metricasArbitro,
  type ArbitroV3,
  type EstadoArbitro,
  type Fijo,
  type TorneoV3,
} from '../../lib/v3/types';

const TONO_ESTADO: Record<EstadoArbitro, string> = {
  pendiente: 'wait',
  aprobado: 'ok',
  rechazado: 'danger',
  suspendido: 'danger',
};

const FILTROS: ('todos' | EstadoArbitro)[] = ['pendiente', 'aprobado', 'suspendido', 'rechazado', 'todos'];

interface FilaArbitroProps {
  arbitro: ArbitroV3;
  abierto: boolean;
  onAbrir: () => void;
  onEstado: (estado: EstadoArbitro) => Promise<void>;
  onGuardar: (patch: Partial<ArbitroV3>) => Promise<void>;
  onFijo: (torneo: string, organizador: string, nota: string) => Promise<void>;
  metricas: ReturnType<typeof metricasArbitro>;
  resenas: ResenaVista[];
  fijos: Fijo[];
  torneos: TorneoV3[];
}

const FilaArbitro: React.FC<FilaArbitroProps> = ({
  arbitro,
  abierto,
  onAbrir,
  onEstado,
  onGuardar,
  onFijo,
  metricas,
  resenas,
  fijos,
  torneos,
}) => {
  const [torneo, setTorneo] = useState(torneos[0]?.nombre ?? '');
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({
    nombre: arbitro.nombre,
    apellido: arbitro.apellido,
    whatsapp: arbitro.whatsapp,
    email: arbitro.email,
    dni: arbitro.dni,
    zona: arbitro.zona,
    experiencia: String(arbitro.experiencia ?? 0),
    tarifa: arbitro.tarifa != null ? String(arbitro.tarifa) : '',
    clave: arbitro.clave ?? '',
    fotoUrl: arbitro.fotoUrl ?? '',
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
    await ejecutar(async () => {
      await onGuardar({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        dni: form.dni.trim(),
        zona: form.zona.trim(),
        experiencia: Number(form.experiencia) || 0,
        tarifa: form.tarifa ? Number(form.tarifa) : null,
        clave: form.clave,
        fotoUrl: form.fotoUrl,
      });
      setEditando(false);
    });
  };

  const fijoActual = fijos.find((fijo) => fijo.torneo === torneo);

  return (
    <article className={abierto ? 'v3-registro is-open' : 'v3-registro'}>
      <div className="v3-registro-main">
        <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} foto={arbitro.fotoUrl} />
        <div className="v3-registro-id">
          <strong>
            {arbitro.nombre} {arbitro.apellido}
          </strong>
          <span>
            DNI {arbitro.dni || '—'} · {arbitro.email || 'Sin email'}
          </span>
        </div>
        <div className="v3-registro-dato">
          <span>Zona</span>
          <strong>{arbitro.zona || 'Sin zona'}</strong>
        </div>
        <div className="v3-registro-dato v3-registro-dato--ancho">
          <span>Modalidades</span>
          <strong>{arbitro.modalidades.join(', ') || 'Sin cargar'}</strong>
        </div>
        <div className="v3-registro-dato">
          <span>Calificación</span>
          <strong>
            <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} />
          </strong>
        </div>
        <div className="v3-registro-estado">
          <Pill tono={TONO_ESTADO[arbitro.estado]}>{NOMBRES_ESTADO_ARBITRO[arbitro.estado]}</Pill>
        </div>
        <div className="v3-registro-acciones">
          {arbitro.estado === 'pendiente' ? (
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
                <span>WhatsApp</span>
                <strong>{arbitro.whatsapp || 'Sin WhatsApp'}</strong>
              </div>
              <div className="v3-dato">
                <span>Experiencia</span>
                <strong>{arbitro.experiencia} años</strong>
              </div>
              <div className="v3-dato">
                <span>Tarifa de referencia</span>
                <strong>{arbitro.tarifa ? formatearPesos(arbitro.tarifa) : 'Sin dato'}</strong>
              </div>
              <div className="v3-dato">
                <span>Servicios</span>
                <strong>
                  {metricas.realizadas} realizados · {metricas.cancelaciones} cancelaciones · {metricas.ausencias}{' '}
                  ausencias
                </strong>
              </div>
              <div className="v3-dato v3-registro-dato--ancho">
                <span>Categorías</span>
                <strong>{arbitro.categorias.join(', ') || 'Sin cargar'}</strong>
              </div>
              <div className="v3-dato v3-registro-dato--ancho">
                <span>Disponibilidad</span>
                <strong>{arbitro.disponibilidad.join(' · ') || 'Sin cargar'}</strong>
              </div>
            </div>
            {arbitro.bio ? <p className="v3-card-sub v3-mt">{arbitro.bio}</p> : null}

            <div className="v3-mt">
              <h3 className="v3-card-title">Reseñas recibidas</h3>
              <ListaResenas resenas={resenas} vacio="Todavía no recibió calificaciones de organizaciones." />
            </div>

            <div className="v3-copy v3-mt">
              {arbitro.estado === 'aprobado' ? (
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--danger"
                  onClick={() => void ejecutar(() => onEstado('suspendido'))}
                  disabled={ocupado}
                >
                  Suspender
                </button>
              ) : null}
              {arbitro.estado === 'rechazado' || arbitro.estado === 'suspendido' ? (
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
                <h3 className="v3-card-title">Editar árbitro</h3>
                <div className="v3-mt">
                  <FotoPicker
                    valor={form.fotoUrl}
                    nombre={form.nombre}
                    apellido={form.apellido}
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
                    <span>Apellido</span>
                    <input
                      value={form.apellido}
                      onChange={(evento) => setForm({ ...form, apellido: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field">
                    <span>WhatsApp</span>
                    <input
                      value={form.whatsapp}
                      onChange={(evento) => setForm({ ...form, whatsapp: evento.target.value })}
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
                    <span>Zona</span>
                    <input value={form.zona} onChange={(evento) => setForm({ ...form, zona: evento.target.value })} />
                  </label>
                  <label className="v3-field">
                    <span>Experiencia (años)</span>
                    <input
                      type="number"
                      min={0}
                      value={form.experiencia}
                      onChange={(evento) => setForm({ ...form, experiencia: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field">
                    <span>Tarifa de referencia</span>
                    <input
                      type="number"
                      min={0}
                      value={form.tarifa}
                      onChange={(evento) => setForm({ ...form, tarifa: evento.target.value })}
                    />
                  </label>
                  <label className="v3-field">
                    <span>Contraseña</span>
                    <input value={form.clave} onChange={(evento) => setForm({ ...form, clave: evento.target.value })} />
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

          <div className="v3-registro-fijo">
            <h3 className="v3-card-title">Árbitro fijo</h3>
            <p className="v3-card-sub">Marcalo para un torneo y aparece destacado en las jornadas.</p>
            <label className="v3-field v3-mt">
              <span>Torneo</span>
              <select value={torneo} onChange={(evento) => setTorneo(evento.target.value)}>
                {!torneos.length ? <option value="">No hay torneos</option> : null}
                {torneos.map((opcion) => (
                  <option key={opcion.id} value={opcion.nombre}>
                    {opcion.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="v3-field v3-mt">
              <span>Nota (opcional)</span>
              <input value={nota} onChange={(evento) => setNota(evento.target.value)} placeholder="Primeras 5 fechas" />
            </label>
            <button
              type="button"
              className={
                fijoActual ? 'v3-btn v3-btn--sm v3-btn--danger v3-mt' : 'v3-btn v3-btn--sm v3-btn--ghost v3-mt'
              }
              onClick={() => void ejecutar(() => onFijo(torneo, fijoActual?.organizador || '', nota))}
              disabled={ocupado || !torneo}
            >
              {fijoActual ? 'Quitar fijo' : 'Marcar fijo'}
            </button>
            {fijos.length ? (
              <p className="v3-small v3-muted v3-mt">Fijo en: {fijos.map((fijo) => fijo.torneo).join(', ')}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
};

const AdminArbitros: React.FC<{ embebido?: boolean }> = ({ embebido = false }) => {
  const {
    session,
    arbitros,
    jornadas,
    asignaciones,
    calificaciones,
    fijos,
    torneos,
    cambiarEstadoArbitro,
    actualizarArbitro,
    alternarFijo,
    listo,
  } = useV3();
  const [problema, setProblema] = useState('');
  const [filtro, setFiltro] = useState<'todos' | EstadoArbitro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);

  const conteos = useMemo(
    () => ({
      todos: arbitros.length,
      pendiente: arbitros.filter((arbitro) => arbitro.estado === 'pendiente').length,
      aprobado: arbitros.filter((arbitro) => arbitro.estado === 'aprobado').length,
      rechazado: arbitros.filter((arbitro) => arbitro.estado === 'rechazado').length,
      suspendido: arbitros.filter((arbitro) => arbitro.estado === 'suspendido').length,
    }),
    [arbitros],
  );

  if (!listo) {
    return embebido ? (
      <div className="v3-card">Cargando árbitros…</div>
    ) : (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando árbitros…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const ordenados = [...arbitros].sort((a, b) => {
    const prioridad: Record<EstadoArbitro, number> = { pendiente: 0, aprobado: 1, suspendido: 2, rechazado: 3 };
    return prioridad[a.estado] - prioridad[b.estado] || a.nombre.localeCompare(b.nombre);
  });
  const termino = busqueda.trim().toLowerCase();
  const visibles = ordenados
    .filter((arbitro) => filtro === 'todos' || arbitro.estado === filtro)
    .filter((arbitro) => {
      if (!termino) return true;
      return `${arbitro.nombre} ${arbitro.apellido} ${arbitro.email} ${arbitro.dni} ${arbitro.zona}`
        .toLowerCase()
        .includes(termino);
    });

  const cambiarEstado = async (arbitroId: string, estado: EstadoArbitro) => {
    setProblema('');
    try {
      await cambiarEstadoArbitro(arbitroId, estado);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos actualizar al árbitro.');
    }
  };

  const guardarArbitro = async (arbitroId: string, patch: Partial<ArbitroV3>) => {
    setProblema('');
    try {
      await actualizarArbitro(arbitroId, patch);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar los cambios.');
    }
  };

  const marcarFijo = async (arbitroId: string, torneo: string, organizador: string, nota: string) => {
    setProblema('');
    try {
      await alternarFijo(torneo, organizador, arbitroId, nota);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos actualizar el árbitro fijo.');
    }
  };

  const contenido = (
    <>
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Árbitros</h1>
          <p className="v3-card-sub">Revisá perfiles pendientes y abrí la ficha cuando necesites más detalle.</p>
        </div>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{conteos.todos}</strong>
          <small>perfiles en la red</small>
        </div>
        <div className="v3-kpi">
          <span>Aprobados</span>
          <strong>{conteos.aprobado}</strong>
          <small>pueden postularse</small>
        </div>
        <div className="v3-kpi">
          <span>Pendientes</span>
          <strong>{conteos.pendiente}</strong>
          <small>esperando validación</small>
        </div>
        <div className="v3-kpi">
          <span>Suspendidos</span>
          <strong>{conteos.suspendido + conteos.rechazado}</strong>
          <small>fuera de la red</small>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      <div className="v3-lista-controles">
        <label className="v3-field v3-buscador">
          <span>Buscar</span>
          <input
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Nombre, DNI, email o zona"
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
        {visibles.map((arbitro) => (
          <FilaArbitro
            key={arbitro.id}
            arbitro={arbitro}
            abierto={abierto === arbitro.id}
            onAbrir={() => setAbierto((actual) => (actual === arbitro.id ? null : arbitro.id))}
            metricas={metricasArbitro(arbitro.id, asignaciones, calificaciones)}
            resenas={calificaciones
              .filter((item) => item.receptorRol === 'arbitro' && item.receptorId === arbitro.id)
              .map((item) => ({
                id: item.id,
                puntaje: item.puntaje,
                comentario: item.comentario,
                autorNombre: item.autorNombre,
                autorRol: item.autorRol,
                fecha: item.createdAt,
                contexto: jornadas.find((jornada) => jornada.id === item.jornadaId)?.torneo,
              }))}
            fijos={fijos.filter((fijo) => fijo.arbitroId === arbitro.id)}
            torneos={torneos}
            onEstado={(estado) => cambiarEstado(arbitro.id, estado)}
            onGuardar={(patch) => guardarArbitro(arbitro.id, patch)}
            onFijo={(torneo, organizador, nota) => marcarFijo(arbitro.id, torneo, organizador, nota)}
          />
        ))}
        {!visibles.length ? (
          <div className="v3-vacio">
            <strong>No hay árbitros {filtro === 'todos' ? 'cargados' : 'en este estado'}</strong>
            <p>Cuando un árbitro cree su perfil, va a aparecer acá para que lo valides.</p>
          </div>
        ) : null}
      </div>
    </>
  );

  return embebido ? contenido : <V3Shell rol="admin">{contenido}</V3Shell>;
};

export default AdminArbitros;
