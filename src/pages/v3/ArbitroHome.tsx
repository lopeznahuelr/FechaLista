import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import CalificarForm from '../../components/v3/CalificarForm';
import V3Shell from '../../components/v3/V3Shell';
import { Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  formatearFecha,
  formatearPesos,
  metricasArbitro,
  type Jornada,
} from '../../lib/v3/types';

const ArbitroHome: React.FC = () => {
  const {
    session,
    arbitros,
    jornadas,
    postulaciones,
    asignaciones,
    calificaciones,
    fijos,
    postularse,
    confirmar,
    cancelarAsignacion,
    calificarArbitro,
    listo,
  } = useV3();

  const [mensajes, setMensajes] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState('');
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');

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
  const metricas = metricasArbitro(arbitro.id, asignaciones, calificaciones);
  const jornadaDe = (jornadaId: string): Jornada | undefined => jornadas.find((j) => j.id === jornadaId);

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
    .filter((i): i is { asignacion: (typeof misAsignaciones)[number]; jornada: Jornada } => Boolean(i.jornada));

  const abiertas = jornadas
    .filter((j) => j.estado === 'publicada' || j.estado === 'asignada')
    .filter((j) => !misAsignaciones.some((a) => a.jornadaId === j.id));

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
            {arbitro.zona} · {arbitro.modalidades.join(', ') || 'Sin modalidades'} ·{' '}
            <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} />
          </p>
        </div>
        <Link className="v3-btn v3-btn--ghost" to="/arbitro/perfil">
          Editar mi perfil
        </Link>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}
      {!aprobado ? (
        <div className="v3-alert v3-alert--info">
          Tu perfil está <strong>{NOMBRES_ESTADO_ARBITRO[arbitro.estado].toLowerCase()}</strong>. Podés ver las
          jornadas, pero un administrador tiene que aprobarte para que puedas postularte.
        </div>
      ) : null}

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Calificación</span>
          <strong>{metricas.promedio === null ? '—' : metricas.promedio.toFixed(1)}</strong>
          <small>{metricas.calificaciones} calificaciones</small>
        </div>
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
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      ) : null}

      {pendientes.length ? (
        <section className="v3-card v3-mb">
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

      <section className="v3-card v3-mb">
        <div className="v3-card-head">
          <div>
            <h2 className="v3-card-title">Jornadas abiertas</h2>
            <p className="v3-card-sub">Postulate y quedá a la espera de que el administrador te asigne.</p>
          </div>
        </div>

        <div className="v3-stack">
          {abiertas.map((jornada) => {
            const postulacion = misPostulaciones.find((item) => item.jornadaId === jornada.id);
            const esFijo = fijos.some((fijo) => fijo.torneo === jornada.torneo && fijo.arbitroId === arbitro.id);
            return (
              <article key={jornada.id} className="v3-card" style={{ boxShadow: 'none' }}>
                <div className="v3-jornada-top">
                  <div>
                    <h2>
                      {jornada.torneo} {esFijo ? <Pill tono="wait">★ Fijo</Pill> : null}
                    </h2>
                    <p>
                      {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.zona}
                    </p>
                  </div>
                  <PillJornada estado={jornada.estado} />
                </div>
                <div className="v3-jornada-meta">
                  <span>{jornada.cancha}</span>
                  <span>
                    {jornada.modalidad} · {jornada.categoria}
                  </span>
                  <span>{jornada.cantidadPartidos} partidos</span>
                  <span>{formatearPesos(jornada.honorarioArbitro)}</span>
                  {jornada.urgencia ? <span className="v3-tag v3-tag--urgente">Urgente</span> : null}
                </div>
                {postulacion ? (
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
                        ? 'Elegido · esperando confirmación'
                        : postulacion.estado === 'pendiente'
                          ? 'Postulación enviada'
                          : 'No seleccionado'}
                    </Pill>
                    <span className="v3-small v3-muted">“{postulacion.mensaje}”</span>
                  </div>
                ) : (
                  <div className="v3-inline">
                    <label className="v3-field">
                      <span>Mensaje (opcional)</span>
                      <input
                        value={mensajes[jornada.id] ?? ''}
                        onChange={(evento) =>
                          setMensajes((actual) => ({ ...actual, [jornada.id]: evento.target.value }))
                        }
                        placeholder="Disponible, conozco la cancha…"
                      />
                    </label>
                    <button
                      type="button"
                      className="v3-btn v3-btn--primary"
                      onClick={() =>
                        void ejecutar(
                          `pos-${jornada.id}`,
                          () => postularse(jornada.id, mensajes[jornada.id] ?? ''),
                          'Postulación enviada.',
                        )
                      }
                      disabled={!aprobado || ocupado === `pos-${jornada.id}`}
                    >
                      {ocupado === `pos-${jornada.id}` ? 'Enviando…' : 'Postularme'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
          {!abiertas.length ? (
            <Vacio titulo="No hay jornadas abiertas">Cuando se publique una jornada, va a aparecer acá.</Vacio>
          ) : null}
        </div>
      </section>

      {confirmadas.length ? (
        <section className="v3-card v3-mb">
          <h2 className="v3-card-title">Próximas jornadas confirmadas</h2>
          <div className="v3-stack v3-mt">
            {confirmadas.map(({ asignacion, jornada }) => (
              <div key={asignacion.id} className="v3-arbitro-row">
                <div className="v3-arbitro-info">
                  <strong>{jornada.torneo}</strong>
                  <p>
                    {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cancha} · {jornada.zona}
                  </p>
                </div>
                <Pill tono="ok">Confirmada</Pill>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="v3-card">
        <h2 className="v3-card-title">Historial</h2>
        <p className="v3-card-sub">Jornadas realizadas y calificaciones.</p>
        <div className="v3-stack v3-mt">
          {realizadas.map(({ asignacion, jornada }) => {
            const recibida = calificaciones.find(
              (item) => item.jornadaId === jornada.id && item.autorRol === 'organizador',
            );
            const propia = calificaciones.find((item) => item.jornadaId === jornada.id && item.autorRol === 'arbitro');
            return (
              <article key={asignacion.id} className="v3-card" style={{ boxShadow: 'none' }}>
                <div className="v3-card-head">
                  <div>
                    <h2 className="v3-card-title">{jornada.torneo}</h2>
                    <p className="v3-card-sub">
                      {formatearFecha(jornada.fecha)} · {jornada.organizador} ·{' '}
                      {formatearPesos(jornada.honorarioArbitro)}
                    </p>
                  </div>
                  <Pill tono="ok">Realizada</Pill>
                </div>

                {recibida ? (
                  <div>
                    <p className="v3-small v3-muted">Calificación recibida</p>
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
              </article>
            );
          })}
          {!realizadas.length ? (
            <Vacio titulo="Todavía no tenés jornadas realizadas">Cuando cierres una jornada, va a aparecer acá.</Vacio>
          ) : null}
        </div>
      </section>
    </V3Shell>
  );
};

export default ArbitroHome;
