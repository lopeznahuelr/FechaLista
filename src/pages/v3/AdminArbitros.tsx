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
  onFijo: (torneo: string, organizador: string, nota: string) => Promise<void>;
}

const TarjetaArbitro: React.FC<TarjetaArbitroProps> = ({ arbitro, metricas, fijos, onEstado, onFijo }) => {
  const [torneo, setTorneo] = useState(TORNEOS[0]);
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
    } finally {
      setOcupado(false);
    }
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
              {arbitro.zona} · {arbitro.experiencia} años de experiencia
            </p>
            <p>
              {arbitro.modalidades.join(', ') || 'Sin modalidades'} ·{' '}
              {arbitro.categorias.join(', ') || 'Sin categorías'}
            </p>
            <p>{arbitro.disponibilidad.join(' · ') || 'Sin disponibilidad cargada'}</p>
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
              Aprobar
            </button>
            <button
              type="button"
              className="v3-btn v3-btn--sm v3-btn--danger"
              onClick={() => void ejecutar(() => onEstado('rechazado'))}
              disabled={ocupado}
            >
              Rechazar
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
      </div>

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
  const { session, arbitros, asignaciones, calificaciones, fijos, cambiarEstadoArbitro, alternarFijo, listo } = useV3();
  const [problema, setProblema] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando árbitros…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/v3" replace />;

  const ordenados = [...arbitros].sort((a, b) => {
    const prioridad: Record<EstadoArbitro, number> = { pendiente: 0, aprobado: 1, suspendido: 2, rechazado: 3 };
    return prioridad[a.estado] - prioridad[b.estado] || a.nombre.localeCompare(b.nombre);
  });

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
          <p className="v3-card-sub">Perfiles, aprobación, métricas y continuidad por torneo.</p>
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
          <small>esperando revisión</small>
        </div>
        <div className="v3-kpi">
          <span>Promedio</span>
          <strong>{promedio === null ? '—' : promedio.toFixed(1)}</strong>
          <small>sobre 5 puntos</small>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      {fijos.length ? (
        <section className="v3-card v3-mb">
          <h2 className="v3-card-title">Árbitros fijos</h2>
          <p className="v3-card-sub">Continuidad acordada con una organización o torneo.</p>
          <div className="v3-stack v3-mt">
            {fijos.map((fijo) => {
              const arbitro = arbitros.find((item) => item.id === fijo.arbitroId);
              if (!arbitro) return null;
              return (
                <div key={fijo.id} className="v3-arbitro-row">
                  <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} />
                  <div className="v3-arbitro-info">
                    <strong>
                      ★ {arbitro.nombre} {arbitro.apellido} → {fijo.torneo}
                    </strong>
                    <p>{fijo.nota || 'Sin nota.'}</p>
                  </div>
                  <button
                    type="button"
                    className="v3-btn v3-btn--sm v3-btn--ghost"
                    onClick={() => void marcarFijo(arbitro.id, fijo.torneo, fijo.organizador, '')}
                  >
                    Quitar
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="v3-stack">
        {ordenados.map((arbitro) => {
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
              onFijo={(torneo, organizador, nota) => marcarFijo(arbitro.id, torneo, organizador, nota)}
            />
          );
        })}
        {!arbitros.length ? (
          <div className="v3-vacio">
            <strong>Todavía no hay árbitros</strong>
            <p>Compartí el alta de perfil para empezar a armar la red.</p>
          </div>
        ) : null}
      </div>
    </V3Shell>
  );
};

export default AdminArbitros;
