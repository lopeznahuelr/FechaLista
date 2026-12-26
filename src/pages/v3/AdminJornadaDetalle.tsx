import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  buscarTorneoDeJornada,
  formatearFecha,
  formatearPesos,
  metricasArbitro,
  nombreSedeDeJornada,
  partidosDeJornada,
  totalJornada,
  ubicacionDeJornada,
  type EstadoAsignacion,
  type ResultadoCierre,
} from '../../lib/v3/types';

const TONO_ASIGNACION: Record<EstadoAsignacion, string> = {
  pendiente: 'wait',
  confirmada: 'ok',
  realizada: 'ok',
  ausente: 'danger',
  cancelada: 'neutral',
};

const ETIQUETA_ASIGNACION: Record<EstadoAsignacion, string> = {
  pendiente: 'Esperando confirmación',
  confirmada: 'Confirmada por el árbitro',
  realizada: 'Servicio realizado',
  ausente: 'No asistió',
  cancelada: 'Asignación cancelada',
};

const AdminJornadaDetalle: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    session,
    arbitros,
    organizadores,
    jornadas,
    torneos,
    partidos,
    sedes,
    postulaciones,
    asignaciones,
    calificaciones,
    fijos,
    elegir,
    asignarArbitro,
    cerrarJornada,
    rechazarJornada,
    listo,
  } = useV3();

  const [problema, setProblema] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [mostrarRechazo, setMostrarRechazo] = useState(false);
  const [arbitroManualId, setArbitroManualId] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const jornada = jornadas.find((item) => item.id === id);
  if (!jornada) {
    return (
      <V3Shell rol="admin">
        <Vacio titulo="No encontramos esa jornada">
          <Link to="/admin/jornadas">Volver a la lista</Link>
        </Vacio>
      </V3Shell>
    );
  }

  const sede = sedes.find((item) => item.id === jornada.sedeId);
  const torneo = buscarTorneoDeJornada(torneos, jornada);
  const organizadorAsociado = torneo?.organizadorId
    ? organizadores.find((item) => item.id === torneo.organizadorId)
    : undefined;
  const partidosJornada = partidosDeJornada(jornada, partidos);
  const postulantes = postulaciones
    .filter((postulacion) => postulacion.jornadaId === jornada.id && postulacion.estado !== 'descartada')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const asignacion = asignaciones.find((item) => item.jornadaId === jornada.id);
  const arbitroAsignado = asignacion ? arbitros.find((arbitro) => arbitro.id === asignacion.arbitroId) : null;
  const calificacionesJornada = calificaciones.filter((item) => item.jornadaId === jornada.id);
  const calificacionOrganizacion = calificacionesJornada.find((item) => item.autorRol === 'organizador');
  const calificacionArbitro = calificacionesJornada.find((item) => item.autorRol === 'arbitro');
  const linkOrganizacion = `${window.location.origin}/j/${jornada.codigo}`;
  const asignable = jornada.estado === 'publicada' || jornada.estado === 'asignada';
  const cerrable = Boolean(asignacion && (asignacion.estado === 'pendiente' || asignacion.estado === 'confirmada'));
  const puedeRechazar = ['publicada', 'asignada', 'confirmada'].includes(jornada.estado);
  const arbitrosAprobados = arbitros
    .filter((arbitro) => arbitro.estado === 'aprobado')
    .sort((a, b) => `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`));

  const rechazar = async () => {
    setProblema('');
    setOcupado(true);
    try {
      await rechazarJornada(jornada.id, motivoRechazo);
      setMostrarRechazo(false);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos rechazar la jornada.');
    } finally {
      setOcupado(false);
    }
  };

  const elegirArbitro = async (postulacionId: string) => {
    setProblema('');
    setOcupado(true);
    try {
      await elegir(jornada.id, postulacionId);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos elegir al árbitro.');
    } finally {
      setOcupado(false);
    }
  };

  const asignarArbitroManual = async () => {
    if (!arbitroManualId) {
      setProblema('Elegí un árbitro para asignar.');
      return;
    }
    setProblema('');
    setOcupado(true);
    try {
      await asignarArbitro(jornada.id, arbitroManualId);
      setArbitroManualId('');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos asignar al árbitro.');
    } finally {
      setOcupado(false);
    }
  };

  const cerrar = async (resultado: ResultadoCierre) => {
    setProblema('');
    setOcupado(true);
    try {
      await cerrarJornada(jornada.id, resultado);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos cerrar la jornada.');
    } finally {
      setOcupado(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(linkOrganizacion);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el link:', linkOrganizacion);
    }
  };

  return (
    <V3Shell rol="admin">
      <Link to="/admin/jornadas" className="v3-link">
        ← Volver a jornadas
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">{jornada.torneo}</h1>
          <p className="v3-card-sub">
            {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cantidadPartidos} partidos
          </p>
        </div>
        <PillJornada estado={jornada.estado} />
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {jornada.estado === 'rechazada' ? (
        <div className="v3-alert v3-alert--error">
          <strong>Jornada rechazada.</strong>{' '}
          {jornada.motivoRechazo ? `Motivo: ${jornada.motivoRechazo}` : 'No se cargó un motivo.'}
        </div>
      ) : null}

      <div className="v3-split">
        <div className="v3-stack">
          <section className="v3-card">
            <div className="v3-card-head">
              <h2 className="v3-card-title">Jornada</h2>
              <div className="v3-copy">
                <span className="v3-code">{jornada.codigo}</span>
                <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={copiar}>
                  {copiado ? 'Copiado' : 'Copiar link'}
                </button>
                <Link className="v3-btn v3-btn--sm v3-btn--ghost" to={`/j/${jornada.codigo}`}>
                  Ver como organización
                </Link>
              </div>
            </div>
            <div className="v3-datos">
              <div className="v3-dato">
                <span>Torneo organizador</span>
                <strong>{jornada.torneo}</strong>
              </div>
              <div className="v3-dato">
                <span>Cuenta de organización</span>
                <strong>{organizadorAsociado?.nombre || 'Sin cuenta asociada'}</strong>
              </div>
              <div className="v3-dato">
                <span>Fecha y hora</span>
                <strong>
                  {formatearFecha(jornada.fecha)} · {jornada.hora}
                </strong>
              </div>
              <div className="v3-dato">
                <span>Sede</span>
                <strong>{nombreSedeDeJornada(jornada, sede)}</strong>
              </div>
              <div className="v3-dato">
                <span>Dirección</span>
                <strong>{jornada.direccion || 'Sin dirección'}</strong>
              </div>
              <div className="v3-dato">
                <span>Ubicación</span>
                <strong>{ubicacionDeJornada(jornada, sede) || 'Sin definir'}</strong>
              </div>
              <div className="v3-dato">
                <span>Partidos</span>
                <strong>
                  {partidosJornada.length} · {jornada.duracionMin} min por partido
                </strong>
              </div>
              <div className="v3-dato">
                <span>Honorario árbitro</span>
                <strong>{formatearPesos(jornada.honorarioArbitro)}</strong>
              </div>
              <div className="v3-dato">
                <span>Total organización</span>
                <strong>
                  {formatearPesos(totalJornada(jornada))} (comisión {formatearPesos(jornada.comisionFechaLisa)})
                </strong>
              </div>
            </div>
            {partidosJornada.length ? (
              <div className="v3-mt">
                <h3 className="v3-card-title">Partidos</h3>
                <div className="v3-stack v3-mt">
                  {partidosJornada.map((partido, indice) => (
                    <div key={partido.id} className="v3-partido-resumen">
                      <strong>Partido {indice + 1}</strong>
                      <span>
                        {partido.hora} h · {partido.modalidad} · {partido.categoria} · tipo {partido.tipoTorneo}
                      </span>
                      <span className="v3-muted">
                        {partido.cancha || 'Cancha a confirmar'} · {partido.duracionMin} min
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {jornada.observaciones ? (
              <p className="v3-card-sub v3-mt">
                <strong>Observaciones:</strong> {jornada.observaciones}
              </p>
            ) : null}
            {jornada.urgencia ? <Pill tono="wait">Urgente</Pill> : null}
          </section>
        </div>

        <aside className="v3-stack">
          <section className="v3-card">
            <h2 className="v3-card-title">Árbitro asignado</h2>
            {asignacion && arbitroAsignado ? (
              <>
                <div className="v3-arbitro-row v3-mt">
                  <Avatar
                    nombre={arbitroAsignado.nombre}
                    apellido={arbitroAsignado.apellido}
                    foto={arbitroAsignado.fotoUrl}
                  />
                  <div className="v3-arbitro-info">
                    <strong>
                      {arbitroAsignado.nombre} {arbitroAsignado.apellido}
                    </strong>
                    <p>{arbitroAsignado.whatsapp || 'Sin WhatsApp'}</p>
                    <p>{NOMBRES_ESTADO_ARBITRO[arbitroAsignado.estado]}</p>
                  </div>
                </div>
                <Pill tono={TONO_ASIGNACION[asignacion.estado]}>{ETIQUETA_ASIGNACION[asignacion.estado]}</Pill>
                {cerrable ? (
                  <div className="v3-stack v3-mt">
                    <button
                      type="button"
                      className="v3-btn v3-btn--primary"
                      onClick={() => void cerrar('realizada')}
                      disabled={ocupado}
                    >
                      Marcar realizada
                    </button>
                    <button
                      type="button"
                      className="v3-btn v3-btn--danger"
                      onClick={() => void cerrar('ausente')}
                      disabled={ocupado}
                    >
                      No asistió
                    </button>
                    <button
                      type="button"
                      className="v3-btn v3-btn--ghost"
                      onClick={() => void cerrar('cancelada')}
                      disabled={ocupado}
                    >
                      Cancelar jornada
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <Vacio titulo="Sin árbitro asignado">
                Elegí una postulación para avanzar. La jornada queda en “Árbitro elegido” hasta que confirme.
              </Vacio>
            )}
            {!asignacion && (jornada.estado === 'publicada' || jornada.estado === 'asignada') ? (
              <div className="v3-stack v3-mt">
                <button
                  type="button"
                  className="v3-btn v3-btn--ghost"
                  onClick={() => void cerrar('cancelada')}
                  disabled={ocupado}
                >
                  Cancelar jornada
                </button>
              </div>
            ) : null}
            {asignable && arbitrosAprobados.length ? (
              <div className="v3-mt">
                <label className="v3-field">
                  <span>{asignacion ? 'Reasignar árbitro manualmente' : 'Asignar árbitro manualmente'}</span>
                  <select
                    value={arbitroManualId}
                    onChange={(evento) => setArbitroManualId(evento.target.value)}
                    disabled={ocupado}
                  >
                    <option value="">Elegí un árbitro aprobado</option>
                    {arbitrosAprobados.map((arbitro) => (
                      <option key={arbitro.id} value={arbitro.id}>
                        {arbitro.nombre} {arbitro.apellido} · {arbitro.zona}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="v3-btn v3-btn--sm v3-btn--primary v3-mt"
                  onClick={() => void asignarArbitroManual()}
                  disabled={ocupado || !arbitroManualId}
                >
                  {asignacion ? 'Reasignar' : 'Asignar árbitro'}
                </button>
              </div>
            ) : null}
          </section>

          <section className="v3-card">
            <div className="v3-card-head">
              <div>
                <h2 className="v3-card-title">Postulaciones</h2>
                <p className="v3-card-sub">
                  {postulantes.length
                    ? `${postulantes.length} árbitro${postulantes.length === 1 ? '' : 's'} se postuló a esta jornada.`
                    : 'Todavía no hay postulaciones.'}
                </p>
              </div>
            </div>

            {postulantes.length ? (
              <div>
                {postulantes.map((postulacion) => {
                  const arbitro = arbitros.find((item) => item.id === postulacion.arbitroId);
                  if (!arbitro) return null;
                  const metricas = metricasArbitro(arbitro.id, asignaciones, calificaciones, jornadas);
                  const esFijo = fijos.some((fijo) => fijo.torneo === jornada.torneo && fijo.arbitroId === arbitro.id);
                  const esElegido = postulacion.estado === 'elegida';
                  return (
                    <div key={postulacion.id} className="v3-arbitro-row">
                      <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} foto={arbitro.fotoUrl} />
                      <div className="v3-arbitro-info">
                        <strong>
                          {arbitro.nombre} {arbitro.apellido} {esFijo ? <Pill tono="wait">★ Fijo</Pill> : null}{' '}
                          <Pill tono={arbitro.estado === 'aprobado' ? 'ok' : 'wait'}>
                            {NOMBRES_ESTADO_ARBITRO[arbitro.estado]}
                          </Pill>
                        </strong>
                        <p>
                          {arbitro.zona} · {arbitro.modalidades.join(', ')} · {arbitro.categorias.join(', ')}
                        </p>
                        <p>
                          <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} /> ·{' '}
                          {metricas.realizadas} realizadas · {metricas.ausencias} ausencias
                        </p>
                        {postulacion.mensaje ? <p>“{postulacion.mensaje}”</p> : null}
                      </div>
                      <div className="v3-arbitro-acciones">
                        {esElegido ? (
                          <Pill tono="ok">Elegido</Pill>
                        ) : asignable ? (
                          <button
                            type="button"
                            className="v3-btn v3-btn--sm v3-btn--primary"
                            onClick={() => void elegirArbitro(postulacion.id)}
                            disabled={ocupado}
                          >
                            Elegir
                          </button>
                        ) : (
                          <Pill tono="neutral">Fuera de plazo</Pill>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Vacio titulo="Sin postulaciones por ahora">
                Compartí el código {jornada.codigo} o esperá a que los árbitros la vean en su bandeja.
              </Vacio>
            )}
          </section>

          {puedeRechazar ? (
            <section className="v3-card">
              <h2 className="v3-card-title">Rechazar jornada</h2>
              <p className="v3-card-sub">
                Usalo si la jornada está duplicada o si la organización ya consiguió árbitro por otro medio. Queda
                oculta para el público y deja de recibir postulaciones.
              </p>
              {mostrarRechazo ? (
                <div className="v3-stack v3-mt">
                  <label className="v3-field">
                    <span>Motivo del rechazo (opcional)</span>
                    <input
                      value={motivoRechazo}
                      onChange={(evento) => setMotivoRechazo(evento.target.value)}
                      placeholder="Ej: jornada duplicada"
                    />
                  </label>
                  <div className="v3-copy">
                    <button
                      type="button"
                      className="v3-btn v3-btn--danger"
                      onClick={() => void rechazar()}
                      disabled={ocupado}
                    >
                      Confirmar rechazo
                    </button>
                    <button
                      type="button"
                      className="v3-btn v3-btn--ghost"
                      onClick={() => setMostrarRechazo(false)}
                      disabled={ocupado}
                    >
                      Volver
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="v3-btn v3-btn--danger v3-mt"
                  onClick={() => setMostrarRechazo(true)}
                  disabled={ocupado}
                >
                  Rechazar jornada
                </button>
              )}
            </section>
          ) : null}

          <section className="v3-card">
            <h2 className="v3-card-title">Link para la organización</h2>
            <p className="v3-card-sub">
              La organización entra sin cuenta. Puede ver la jornada y calificar al árbitro al cerrar el servicio.
            </p>
            <div className="v3-alert v3-alert--info v3-mt">
              <span className="v3-code">{jornada.codigo}</span>
            </div>
            <button type="button" className="v3-btn v3-btn--accent v3-btn--block" onClick={copiar}>
              {copiado ? 'Link copiado' : 'Copiar link'}
            </button>
          </section>

          {calificacionesJornada.length ? (
            <section className="v3-card">
              <h2 className="v3-card-title">Calificaciones</h2>
              {calificacionOrganizacion ? (
                <div className="v3-mt">
                  <p className="v3-small v3-muted">Organización → árbitro</p>
                  <Estrellas valor={calificacionOrganizacion.puntaje} />
                  <p className="v3-small">{calificacionOrganizacion.comentario || 'Sin comentario.'}</p>
                </div>
              ) : null}
              {calificacionArbitro ? (
                <div className="v3-mt">
                  <p className="v3-small v3-muted">Árbitro → organización</p>
                  <Estrellas valor={calificacionArbitro.puntaje} />
                  <p className="v3-small">{calificacionArbitro.comentario || 'Sin comentario.'}</p>
                </div>
              ) : null}
            </section>
          ) : null}
        </aside>
      </div>
    </V3Shell>
  );
};

export default AdminJornadaDetalle;
