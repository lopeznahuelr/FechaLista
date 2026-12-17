import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  formatearFecha,
  formatearPesos,
  metricasArbitro,
  totalJornada,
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
    jornadas,
    postulaciones,
    asignaciones,
    calificaciones,
    fijos,
    elegir,
    cerrarJornada,
    listo,
  } = useV3();

  const [problema, setProblema] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);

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
          <Link to="/admin">Volver a la lista</Link>
        </Vacio>
      </V3Shell>
    );
  }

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
      <Link to="/admin" className="v3-link">
        ← Volver a jornadas
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">{jornada.torneo}</h1>
          <p className="v3-card-sub">
            {jornada.organizador} · {formatearFecha(jornada.fecha)} {jornada.hora} · {jornada.cantidadPartidos} partidos
          </p>
        </div>
        <PillJornada estado={jornada.estado} />
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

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
                <span>Organización</span>
                <strong>{jornada.organizador}</strong>
              </div>
              <div className="v3-dato">
                <span>Contacto</span>
                <strong>{jornada.organizadorContacto || 'Sin dato'}</strong>
              </div>
              <div className="v3-dato">
                <span>Fecha y hora</span>
                <strong>
                  {formatearFecha(jornada.fecha)} · {jornada.hora}
                </strong>
              </div>
              <div className="v3-dato">
                <span>Lugar</span>
                <strong>
                  {jornada.cancha} ({jornada.zona})
                </strong>
              </div>
              <div className="v3-dato">
                <span>Formato</span>
                <strong>
                  {jornada.modalidad} · {jornada.categoria}
                </strong>
              </div>
              <div className="v3-dato">
                <span>Partidos</span>
                <strong>
                  {jornada.cantidadPartidos} × {jornada.duracionMin} min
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
            {jornada.observaciones ? (
              <p className="v3-card-sub v3-mt">
                <strong>Observaciones:</strong> {jornada.observaciones}
              </p>
            ) : null}
            {jornada.urgencia ? <Pill tono="wait">Urgente</Pill> : null}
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
                  const metricas = metricasArbitro(arbitro.id, asignaciones, calificaciones);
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
          </section>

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
