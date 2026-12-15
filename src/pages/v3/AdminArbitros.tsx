import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  TORNEOS,
  formatearPesos,
  type ArbitroV3,
  type EstadoArbitro,
  type Fijo,
  type MetricasArbitro,
} from '../../lib/v3/types';

const TONO_ESTADO: Record<EstadoArbitro, string> = {
  pendiente: 'wait',
  aprobado: 'ok',
  rechazado: 'danger',
  suspendido: 'danger',
};

interface TarjetaArbitroProps {
  arbitro: ArbitroV3;
  metricas: MetricasArbitro;
  fijos: Fijo[];
  onEstado: (estado: EstadoArbitro) => Promise<void>;
  onGuardar: (patch: Partial<ArbitroV3>) => Promise<void>;
  onFijo: (torneo: string, organizador: string, nota: string) => Promise<void>;
}

const TarjetaArbitro: React.FC<TarjetaArbitroProps> = ({ arbitro, metricas, fijos, onEstado, onGuardar, onFijo }) => {
  const [torneo, setTorneo] = useState(TORNEOS[0]);
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({
    nombre: arbitro.nombre,
    apellido: arbitro.apellido,
    whatsapp: arbitro.whatsapp,
    email: arbitro.email,
    zona: arbitro.zona,
    experiencia: String(arbitro.experiencia ?? 0),
    tarifa: arbitro.tarifa != null ? String(arbitro.tarifa) : '',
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
        zona: form.zona.trim(),
        experiencia: Number(form.experiencia) || 0,
        tarifa: form.tarifa ? Number(form.tarifa) : null,
      });
      setEditando(false);
    });
  };

  const fijoActual = fijos.find((fijo) => fijo.torneo === torneo);

  return (
    <article className="v3-card">
      <div className="v3-card-head">
        <div className="v3-arbitro-row" style={{ paddingTop: 0, borderTop: 0 }}>
          <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} />
          <div className="v3-arbitro-info">
            <strong>
              {arbitro.nombre} {arbitro.apellido}
            </strong>
            <p>
              {arbitro.zona || 'Sin zona'} · {arbitro.experiencia} años de experiencia
            </p>
            <p>
              {arbitro.modalidades.join(', ') || 'Sin modalidades'} ·{' '}
              {arbitro.categorias.join(', ') || 'Sin categorías'}
            </p>
            <p>{arbitro.disponibilidad.join(' · ') || 'Sin disponibilidad cargada'}</p>
            <p className="v3-small v3-muted">Email (usuario): {arbitro.email || '—'}</p>
          </div>
        </div>
        <Pill tono={TONO_ESTADO[arbitro.estado]}>{NOMBRES_ESTADO_ARBITRO[arbitro.estado]}</Pill>
      </div>

      <div className="v3-datos">
        <div className="v3-dato">
          <span>Calificación</span>
          <strong>
            <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} />
          </strong>
        </div>
        <div className="v3-dato">
          <span>Servicios</span>
          <strong>
            {metricas.realizadas} realizados · {metricas.cancelaciones} cancelaciones · {metricas.ausencias} ausencias
          </strong>
        </div>
        <div className="v3-dato">
          <span>Contacto</span>
          <strong>{arbitro.whatsapp || 'Sin WhatsApp'}</strong>
        </div>
        <div className="v3-dato">
          <span>Tarifa de referencia</span>
          <strong>{arbitro.tarifa ? formatearPesos(arbitro.tarifa) : 'Sin dato'}</strong>
        </div>
      </div>

      {arbitro.bio ? <p className="v3-card-sub v3-mt">{arbitro.bio}</p> : null}

      <div className="v3-copy v3-mt">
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
          onClick={() => setEditando((v) => !v)}
          disabled={ocupado}
        >
          {editando ? 'Cancelar edición' : 'Editar datos'}
        </button>
      </div>

      {editando ? (
        <div className="v3-card v3-mt" style={{ boxShadow: 'none', background: '#fafafa' }}>
          <h3 className="v3-card-title">Editar árbitro</h3>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Nombre</span>
              <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </label>
            <label className="v3-field">
              <span>Apellido</span>
              <input value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} />
            </label>
            <label className="v3-field">
              <span>WhatsApp</span>
              <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            </label>
            <label className="v3-field">
              <span>Email (usuario)</span>
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="v3-field">
              <span>Zona</span>
              <input value={form.zona} onChange={(e) => setForm({ ...form, zona: e.target.value })} />
            </label>
            <label className="v3-field">
              <span>Experiencia (años)</span>
              <input
                type="number"
                min={0}
                value={form.experiencia}
                onChange={(e) => setForm({ ...form, experiencia: e.target.value })}
              />
            </label>
            <label className="v3-field">
              <span>Tarifa de referencia</span>
              <input
                type="number"
                min={0}
                value={form.tarifa}
                onChange={(e) => setForm({ ...form, tarifa: e.target.value })}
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

      <hr className="v3-separador" />

      <div className="v3-inline">
        <label className="v3-field">
          <span>Árbitro fijo de</span>
          <select value={torneo} onChange={(evento) => setTorneo(evento.target.value)}>
            {TORNEOS.map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion}
              </option>
            ))}
          </select>
        </label>
        <label className="v3-field">
          <span>Nota (opcional)</span>
          <input value={nota} onChange={(evento) => setNota(evento.target.value)} placeholder="Primeras 5 fechas" />
        </label>
        <button
          type="button"
          className={fijoActual ? 'v3-btn v3-btn--sm v3-btn--danger' : 'v3-btn v3-btn--sm v3-btn--ghost'}
          onClick={() => void ejecutar(() => onFijo(torneo, fijoActual?.organizador || '', nota))}
          disabled={ocupado}
        >
          {fijoActual ? 'Quitar fijo' : 'Marcar fijo'}
        </button>
      </div>
    </article>
  );
};

const AdminArbitros: React.FC = () => {
  const {
    session,
    arbitros,
    asignaciones,
    calificaciones,
    fijos,
    cambiarEstadoArbitro,
    actualizarArbitro,
    alternarFijo,
    listo,
  } = useV3();
  const [problema, setProblema] = useState('');
  const [filtro, setFiltro] = useState<'todos' | EstadoArbitro>('pendiente');

  if (!listo) {
    return (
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
  const visibles = filtro === 'todos' ? ordenados : ordenados.filter((a) => a.estado === filtro);

  const aprobados = arbitros.filter((arbitro) => arbitro.estado === 'aprobado').length;
  const pendientes = arbitros.filter((arbitro) => arbitro.estado === 'pendiente').length;
  const recibidas = calificaciones.filter((calificacion) => calificacion.receptorRol === 'arbitro');
  const promedio = recibidas.length
    ? recibidas.reduce((total, calificacion) => total + calificacion.puntaje, 0) / recibidas.length
    : null;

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

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Árbitros</h1>
          <p className="v3-card-sub">Validá perfiles, editá datos y controlá la red de árbitros.</p>
        </div>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{arbitros.length}</strong>
          <small>perfiles en la red</small>
        </div>
        <div className="v3-kpi">
          <span>Aprobados</span>
          <strong>{aprobados}</strong>
          <small>pueden postularse</small>
        </div>
        <div className="v3-kpi">
          <span>Pendientes</span>
          <strong>{pendientes}</strong>
          <small>esperando validación</small>
        </div>
        <div className="v3-kpi">
          <span>Promedio</span>
          <strong>{promedio === null ? '—' : promedio.toFixed(1)}</strong>
          <small>sobre 5 puntos</small>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      <div className="v3-copy v3-mb">
        {(['pendiente', 'aprobado', 'rechazado', 'suspendido', 'todos'] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={filtro === f ? 'v3-btn v3-btn--sm v3-btn--primary' : 'v3-btn v3-btn--sm v3-btn--ghost'}
            onClick={() => setFiltro(f)}
          >
            {f === 'todos' ? 'Todos' : NOMBRES_ESTADO_ARBITRO[f]}
          </button>
        ))}
      </div>

      <div className="v3-stack">
        {visibles.map((arbitro) => {
          const propias = asignaciones.filter((asignacion) => asignacion.arbitroId === arbitro.id);
          const recibidasArbitro = calificaciones.filter(
            (calificacion) => calificacion.receptorRol === 'arbitro' && calificacion.receptorId === arbitro.id,
          );
          const suma = recibidasArbitro.reduce((total, calificacion) => total + calificacion.puntaje, 0);
          const metricas: MetricasArbitro = {
            promedio: recibidasArbitro.length ? suma / recibidasArbitro.length : null,
            calificaciones: recibidasArbitro.length,
            jornadas: propias.filter((asignacion) => asignacion.estado !== 'cancelada').length,
            realizadas: propias.filter((asignacion) => asignacion.estado === 'realizada').length,
            cancelaciones: propias.filter((asignacion) => asignacion.estado === 'cancelada').length,
            ausencias: propias.filter((asignacion) => asignacion.estado === 'ausente').length,
          };
          return (
            <TarjetaArbitro
              key={arbitro.id}
              arbitro={arbitro}
              metricas={metricas}
              fijos={fijos.filter((fijo) => fijo.arbitroId === arbitro.id)}
              onEstado={(estado) => cambiarEstado(arbitro.id, estado)}
              onGuardar={(patch) => guardarArbitro(arbitro.id, patch)}
              onFijo={(torneo, organizador, nota) => marcarFijo(arbitro.id, torneo, organizador, nota)}
            />
          );
        })}
        {!visibles.length ? (
          <div className="v3-vacio">
            <strong>No hay árbitros {filtro === 'todos' ? 'cargados' : 'en este estado'}</strong>
            <p>Cuando un árbitro cree su perfil, va a aparecer acá para que lo valides.</p>
          </div>
        ) : null}
      </div>
    </V3Shell>
  );
};

export default AdminArbitros;
