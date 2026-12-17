import { Link, useParams } from 'react-router-dom';

import CalificarForm from '../../components/v3/CalificarForm';
import { ListaResenas } from '../../components/v3/Resenas';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  formatearFecha,
  formatearPesos,
  metricasArbitro,
  totalJornada,
  type EstadoAsignacion,
} from '../../lib/v3/types';

const TONO_ASIGNACION: Record<EstadoAsignacion, string> = {
  pendiente: 'wait',
  confirmada: 'ok',
  realizada: 'ok',
  ausente: 'danger',
  cancelada: 'neutral',
};

const ETIQUETA_ASIGNACION: Record<EstadoAsignacion, string> = {
  pendiente: 'Confirmación pendiente',
  confirmada: 'Fecha confirmada',
  realizada: 'Servicio realizado',
  ausente: 'El árbitro no asistió',
  cancelada: 'Asignación cancelada',
};

const JornadaPublica: React.FC = () => {
  const { codigo } = useParams<{ codigo: string }>();
  const { arbitros, jornadas, asignaciones, calificaciones, calificarOrganizador, listo, remoto } = useV3();

  if (!listo) {
    return (
      <V3Shell rol="publico" compacto>
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }

  const jornada = jornadas.find((item) => item.codigo.toUpperCase() === (codigo ?? '').toUpperCase());
  if (!jornada) {
    return (
      <V3Shell rol="publico" compacto>
        <Vacio titulo="No encontramos esa jornada">
          Revisá el código o pedí un link nuevo. <Link to="/">Volver al inicio</Link>
        </Vacio>
      </V3Shell>
    );
  }

  const asignacion = asignaciones.find((item) => item.jornadaId === jornada.id);
  const arbitro = asignacion ? arbitros.find((item) => item.id === asignacion.arbitroId) : null;
  const metricas = arbitro ? metricasArbitro(arbitro.id, asignaciones, calificaciones) : null;
  const calificacion = calificaciones.find((item) => item.jornadaId === jornada.id && item.autorRol === 'organizador');
  const cerrada = jornada.estado === 'realizada' || jornada.estado === 'cancelada';

  return (
    <V3Shell rol="publico" compacto>
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">{jornada.torneo}</h1>
          <p className="v3-card-sub">
            Jornada {jornada.codigo} · {jornada.organizador}
          </p>
        </div>
        <PillJornada estado={jornada.estado} />
      </div>

      <div className="v3-split">
        <section className="v3-card">
          <div className="v3-card-head">
            <h2 className="v3-card-title">Detalle</h2>
            <span className="v3-code">{jornada.codigo}</span>
          </div>
          <div className="v3-datos">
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
              <span>Honorario del árbitro</span>
              <strong>{formatearPesos(jornada.honorarioArbitro)}</strong>
            </div>
            <div className="v3-dato">
              <span>Total</span>
              <strong>
                {formatearPesos(totalJornada(jornada))} (incluye {formatearPesos(jornada.comisionFechaLisa)} de gestión)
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

        <aside className="v3-stack">
          <section className="v3-card">
            <h2 className="v3-card-title">Árbitro</h2>
            {arbitro && asignacion ? (
              <>
                <div className="v3-arbitro-row v3-mt">
                  <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} foto={arbitro.fotoUrl} />
                  <div className="v3-arbitro-info">
                    <strong>
                      {arbitro.nombre} {arbitro.apellido}
                    </strong>
                    <p>
                      {arbitro.zona} · {arbitro.experiencia} años de experiencia
                    </p>
                    <p>
                      {metricas ? <Estrellas valor={metricas.promedio} cantidad={metricas.calificaciones} /> : null}
                    </p>
                  </div>
                </div>
                <Pill tono={TONO_ASIGNACION[asignacion.estado]}>{ETIQUETA_ASIGNACION[asignacion.estado]}</Pill>
                {metricas ? (
                  <p className="v3-small v3-muted v3-mt">
                    {metricas.realizadas} servicios realizados · {metricas.ausencias} ausencias
                  </p>
                ) : null}
              </>
            ) : (
              <Vacio titulo="Estamos buscando árbitro">
                El administrador está revisando postulaciones. Esta página se actualiza sola.
              </Vacio>
            )}
          </section>

          <section className="v3-card">
            <h2 className="v3-card-title">Calificación del servicio</h2>
            {calificacion ? (
              <>
                <Estrellas valor={calificacion.puntaje} />
                <p className="v3-small">{calificacion.comentario || 'Sin comentario.'}</p>
                <p className="v3-small v3-muted">Registrada por {calificacion.autorNombre || jornada.organizador}.</p>
              </>
            ) : cerrada && asignacion ? (
              <CalificarForm
                titulo="¿Cómo fue el servicio?"
                descripcion="Puntuá al árbitro del 1 al 5. Si querés, contá un poco más."
                onEnviar={(puntaje, comentario) =>
                  calificarOrganizador(jornada.id, puntaje, comentario, jornada.organizador)
                }
              />
            ) : (
              <p className="v3-card-sub">
                Cuando el servicio se cierre vas a poder calificar al árbitro desde este mismo link.
              </p>
            )}
          </section>

          {arbitro ? (
            <section className="v3-card">
              <h2 className="v3-card-title">Reseñas del árbitro</h2>
              <div className="v3-mt">
                <ListaResenas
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
                  vacio="Todavía no tiene reseñas de organizaciones."
                />
              </div>
            </section>
          ) : null}

          <div className="v3-alert v3-alert--info">
            Guardá este link: es tu acceso a la jornada, sin usuario ni contraseña.
            {remoto ? ' Los cambios se sincronizan entre dispositivos.' : ''}
          </div>
        </aside>
      </div>
    </V3Shell>
  );
};

export default JornadaPublica;
