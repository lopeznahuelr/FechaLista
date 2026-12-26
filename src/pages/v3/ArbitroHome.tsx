import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import CalificarForm from '../../components/v3/CalificarForm';
import V3Shell from '../../components/v3/V3Shell';
import { Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  calificacionesRecibidasArbitro,
  formatearFecha,
  formatearMesAnio,
  formatearPesos,
  metricasArbitro,
  ubicacionDeJornada,
  type Jornada,
  type Sede,
} from '../../lib/v3/types';

const JORNADAS_VISIBLES_HISTORIAL = 5;

const ArbitroHome: React.FC = () => {
  const {
    session,
    arbitros,
    jornadas,
    sedes,
    postulaciones,
    asignaciones,
    calificaciones,
    confirmar,
    cancelarAsignacion,
    calificarArbitro,
    listo,
  } = useV3();

  const [ocupado, setOcupado] = useState('');
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [historialCompleto, setHistorialCompleto] = useState(false);
  const [historialAbierto, setHistorialAbierto] = useState<string | null>(null);

  if (!listo) {
    return (
      <V3Shell rol="arbitro">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }

  const arbitro = arbitros.find((item) => item.id === session.arbitroId);
  if (session.rol !== 'arbitro' || !arbitro) return <Navigate to="/" replace />;

  const aprobado = arbitro.estado === 'aprobado';
  const misAsignaciones = asignaciones.filter((a) => a.arbitroId === arbitro.id);
  const misPostulaciones = postulaciones.filter((p) => p.arbitroId === arbitro.id);
  const metricas = metricasArbitro(arbitro.id, asignaciones, calificaciones, jornadas);
  const recibidas = calificacionesRecibidasArbitro(arbitro.id, calificaciones);
  const ultimaRecibida = recibidas[0];
  const jornadaDe = (jornadaId: string): Jornada | undefined => jornadas.find((j) => j.id === jornadaId);
  const sedeDe = (jornada: Jornada): Sede | undefined =>
    jornada.sedeId ? sedes.find((sede) => sede.id === jornada.sedeId) : undefined;

  const pendientes = misAsignaciones
    .filter((a) => a.estado === 'pendiente')
    .map((a) => ({ asignacion: a, jornada: jornadaDe(a.jornadaId) }))
    .filter((i): i is { asignacion: (typeof misAsignaciones)[number]; jornada: Jornada } => Boolean(i.jornada));

  const confirmadas = misAsignaciones
    .filter((a) => a.estado === 'confirmada')
    .map((a) => ({ asignacion: a, jornada: jornadaDe(a.jornadaId) }))
    .filter((i): i is { asignacion: (typeof misAsignaciones)[number]; jornada: Jornada } => Boolean(i.jornada));

  const realizadas = misAsignaciones
    .filter((a) => a.estado === 'realizada')
    .map((a) => ({ asignacion: a, jornada: jornadaDe(a.jornadaId) }))
    .filter((i): i is { asignacion: (typeof misAsignaciones)[number]; jornada: Jornada } => Boolean(i.jornada))
    .sort((a, b) => `${b.jornada.fecha}${b.jornada.hora}`.localeCompare(`${a.jornada.fecha}${a.jornada.hora}`));

  const realizadasVisibles = historialCompleto ? realizadas : realizadas.slice(0, JORNADAS_VISIBLES_HISTORIAL);

  const ejecutar = async (clave: string, accion: () => Promise<void>, mensajeExito: string) => {
    setProblema('');
    setAviso('');
    setOcupado(clave);
    try {
      await accion();
      setAviso(mensajeExito);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos completar la acción.');
    } finally {
      setOcupado('');
    }
  };

  return (
    <V3Shell rol="arbitro">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">
            Hola, {arbitro.nombre} <Pill tono={aprobado ? 'ok' : 'wait'}>{NOMBRES_ESTADO_ARBITRO[arbitro.estado]}</Pill>
          </h1>
          <p className="v3-card-sub">
            Tus postulaciones, jornadas asignadas y realizadas. {arbitro.zona} ·{' '}
            {arbitro.modalidades.join(', ') || 'Sin modalidades'}
          </p>
        </div>
        <div className="v3-copy">
          <Link className="v3-btn v3-btn--accent" to="/arbitro/disponibles">
            Ver disponibles
          </Link>
          <Link className="v3-btn v3-btn--ghost" to="/arbitro/perfil">
            Editar mi perfil
          </Link>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}
      {!aprobado ? (
        <div className="v3-alert v3-alert--info">
          Tu perfil está <strong>{NOMBRES_ESTADO_ARBITRO[arbitro.estado].toLowerCase()}</strong>. Podés ver las
          jornadas, pero un administrador tiene que aprobarte para que puedas postularte.
        </div>
      ) : null}

      {pendientes.length ? (
        <section className="v3-card v3-mb v3-card--destacada">
          <h2 className="v3-card-title">Te eligieron · confirmá la jornada</h2>
          <p className="v3-card-sub">
            Si confirmás, la fecha queda cerrada. Si no podés, liberala para que elijan a otro.
          </p>
          <div className="v3-stack v3-mt">
            {pendientes.map(({ asignacion, jornada }) => (
              <div
                key={asignacion.id}
                className="v3-jornada-foot"
                style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}
              >
                <div>
                  <strong>{jornada.torneo}</strong>
                  <p className="v3-small v3-muted">
                    {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cancha} · {jornada.cantidadPartidos}{' '}
                    partidos · {formatearPesos(jornada.honorarioArbitro)}
                  </p>
                </div>
                <div className="v3-copy">
                  <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${jornada.codigo}`}>
                    Ver jornada
                  </Link>
                  <button
                    type="button"
                    className="v3-btn v3-btn--primary"
                    onClick={() =>
                      void ejecutar(`conf-${jornada.id}`, () => confirmar(jornada.id), 'Confirmaste tu asistencia.')
                    }
                    disabled={ocupado === `conf-${jornada.id}`}
                  >
                    Confirmar asistencia
                  </button>
                  <button
                    type="button"
                    className="v3-btn v3-btn--ghost"
                    onClick={() =>
                      void ejecutar(`lib-${jornada.id}`, () => cancelarAsignacion(jornada.id), 'Liberaste la jornada.')
                    }
                    disabled={ocupado === `lib-${jornada.id}`}
                  >
                    No puedo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="v3-kpis v3-kpis--duo">
        <div className="v3-kpi v3-kpi--grande">
          <span>Dinero ganado</span>
          <strong>{formatearPesos(metricas.dineroGanado)}</strong>
          <small>en FechaLista</small>
        </div>
        <div className="v3-kpi v3-kpi--grande v3-kpi--calificacion">
          <span>Calificación</span>
          <strong>{metricas.promedio === null ? '—' : metricas.promedio.toFixed(1)}</strong>
          <div className="v3-kpi-estrellas">
            <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} />
            <small>{metricas.calificaciones} calificaciones</small>
          </div>
          {ultimaRecibida ? (
            <div className="v3-kpi-ultima-resena">
              <div className="v3-kpi-ultima-resena-top">
                <Estrellas valor={ultimaRecibida.puntaje} />
                <span className="v3-small v3-muted">{formatearMesAnio(ultimaRecibida.createdAt)}</span>
              </div>
              <p>{ultimaRecibida.comentario || 'Sin comentario.'}</p>
            </div>
          ) : (
            <p className="v3-small v3-muted v3-mt">Todavía no recibiste calificaciones.</p>
          )}
          <Link className="v3-btn v3-btn--sm v3-btn--ghost v3-mt" to="/arbitro/calificaciones">
            Ver todas las calificaciones
          </Link>
        </div>
      </div>

      <div className="v3-kpis v3-kpis--tres v3-kpis--chico">
        <div className="v3-kpi">
          <span>Servicios</span>
          <strong>{metricas.realizadas}</strong>
          <small>jornadas realizadas</small>
        </div>
        <div className="v3-kpi">
          <span>Cancelaciones</span>
          <strong>{metricas.cancelaciones}</strong>
          <small>asignaciones liberadas</small>
        </div>
        <div className="v3-kpi">
          <span>Ausencias</span>
          <strong>{metricas.ausencias}</strong>
          <small>faltas registradas</small>
        </div>
      </div>

      {confirmadas.length ? (
        <section className="v3-card v3-mb">
          <h2 className="v3-card-title">Próximas jornadas confirmadas</h2>
          <div className="v3-stack v3-mt">
            {confirmadas.map(({ asignacion, jornada }) => (
              <div key={asignacion.id} className="v3-arbitro-row">
                <div className="v3-arbitro-info">
                  <strong>{jornada.torneo}</strong>
                  <p>
                    {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cancha}
                    {ubicacionDeJornada(jornada, sedeDe(jornada))
                      ? ` · ${ubicacionDeJornada(jornada, sedeDe(jornada))}`
                      : ''}
                  </p>
                </div>
                <div className="v3-arbitro-acciones">
                  <Pill tono="ok">Confirmada</Pill>
                  <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${jornada.codigo}`}>
                    Ver jornada
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {misPostulaciones.length ? (
        <section className="v3-card v3-mb">
          <div className="v3-card-head">
            <div>
              <h2 className="v3-card-title">Mis postulaciones</h2>
              <p className="v3-card-sub">Seguí el estado de todas las jornadas a las que te postulaste.</p>
            </div>
          </div>
          <div className="v3-stack v3-mt">
            {[...misPostulaciones]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((postulacion) => {
                const jornada = jornadaDe(postulacion.jornadaId);
                if (!jornada) return null;
                return (
                  <div
                    key={postulacion.id}
                    className="v3-jornada-foot"
                    style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}
                  >
                    <div>
                      <strong>{jornada.torneo}</strong>
                      <p className="v3-small v3-muted">
                        {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cancha}
                        {postulacion.mensaje ? ` · “${postulacion.mensaje}”` : ''}
                      </p>
                    </div>
                    <div className="v3-copy">
                      <Pill
                        tono={
                          postulacion.estado === 'elegida'
                            ? 'ok'
                            : postulacion.estado === 'pendiente'
                              ? 'wait'
                              : 'neutral'
                        }
                      >
                        {postulacion.estado === 'elegida'
                          ? 'Elegido'
                          : postulacion.estado === 'pendiente'
                            ? 'Postulación enviada'
                            : 'No seleccionado'}
                      </Pill>
                      <PillJornada estado={jornada.estado} />
                      <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${jornada.codigo}`}>
                        Ver jornada
                      </Link>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      ) : null}

      <section className="v3-card">
        <h2 className="v3-card-title">Historial</h2>
        <p className="v3-card-sub">Jornadas realizadas y calificaciones.</p>
        {realizadas.length ? (
          <div className="v3-historial v3-mt">
            {realizadasVisibles.map(({ asignacion, jornada }) => {
              const recibida = calificaciones.find(
                (item) => item.jornadaId === jornada.id && item.autorRol === 'organizador',
              );
              const propia = calificaciones.find(
                (item) => item.jornadaId === jornada.id && item.autorRol === 'arbitro',
              );
              const abierto = historialAbierto === asignacion.id;
              return (
                <article key={asignacion.id} className="v3-historial-item">
                  <div className="v3-historial-fila">
                    <div className="v3-historial-info">
                      <strong>{jornada.torneo}</strong>
                      <span>
                        {formatearFecha(jornada.fecha)} · {formatearPesos(jornada.honorarioArbitro)}
                      </span>
                    </div>
                    <div className="v3-historial-puntaje">
                      {recibida ? (
                        <Estrellas valor={recibida.puntaje} />
                      ) : (
                        <span className="v3-small v3-muted">Sin calificación</span>
                      )}
                    </div>
                    <div className="v3-copy">
                      <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${jornada.codigo}`}>
                        Ver jornada
                      </Link>
                      <button
                        type="button"
                        className="v3-btn v3-btn--sm v3-btn--ghost"
                        aria-expanded={abierto}
                        onClick={() => setHistorialAbierto(abierto ? null : asignacion.id)}
                      >
                        {abierto ? 'Ocultar' : 'Detalle'}
                      </button>
                    </div>
                  </div>
                  {abierto ? (
                    <div className="v3-historial-detalle">
                      {recibida ? (
                        <div>
                          <p className="v3-small v3-muted">Calificación de la organización</p>
                          <Estrellas valor={recibida.puntaje} />
                          <p className="v3-small">{recibida.comentario || 'Sin comentario.'}</p>
                        </div>
                      ) : (
                        <p className="v3-small v3-muted">La organización todavía no calificó esta jornada.</p>
                      )}

                      <hr className="v3-separador" />

                      {propia ? (
                        <div>
                          <p className="v3-small v3-muted">Tu calificación a la organización</p>
                          <Estrellas valor={propia.puntaje} />
                          <p className="v3-small">{propia.comentario || 'Sin comentario.'}</p>
                        </div>
                      ) : (
                        <CalificarForm
                          titulo="Calificar a la organización"
                          descripcion="Puntaje del 1 al 5."
                          onEnviar={(puntaje, comentario) => calificarArbitro(jornada.id, puntaje, comentario)}
                        />
                      )}
                    </div>
                  ) : null}
                </article>
              );
            })}
            {realizadas.length > JORNADAS_VISIBLES_HISTORIAL ? (
              <button
                type="button"
                className="v3-btn v3-btn--sm v3-btn--ghost"
                onClick={() => setHistorialCompleto((valor) => !valor)}
              >
                {historialCompleto ? 'Ver menos' : `Ver las ${realizadas.length} jornadas`}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="v3-mt">
            <Vacio titulo="Todavía no tenés jornadas realizadas">Cuando cierres una jornada, va a aparecer acá.</Vacio>
          </div>
        )}
      </section>
    </V3Shell>
  );
};

export default ArbitroHome;
