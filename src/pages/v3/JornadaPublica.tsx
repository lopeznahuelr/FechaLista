import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import CalificarForm from '../../components/v3/CalificarForm';
import { ResenaCard } from '../../components/v3/Resenas';
import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Estrellas, Pill, PillJornada, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  formatearFecha,
  formatearMesAnio,
  formatearPesos,
  metricasArbitro,
  nombreSedeDeJornada,
  partidosDeJornada,
  totalJornada,
  ubicacionDeJornada,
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
  const {
    session,
    arbitros,
    jornadas,
    partidos,
    sedes,
    asignaciones,
    calificaciones,
    calificarOrganizador,
    cerrarJornada,
    listo,
    remoto,
  } = useV3();
  const [finalizando, setFinalizando] = useState(false);
  const [problemaFinalizar, setProblemaFinalizar] = useState('');
  const rolShell =
    session.rol === 'admin' || session.rol === 'arbitro' || session.rol === 'organizador' ? session.rol : 'publico';
  const logueado = rolShell !== 'publico';

  if (!listo) {
    return (
      <V3Shell rol={rolShell} compacto sinNavegacion={!logueado}>
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }

  const jornada = jornadas.find((item) => item.codigo.toUpperCase() === (codigo ?? '').toUpperCase());
  if (!jornada) {
    return (
      <V3Shell rol={rolShell} compacto sinNavegacion={!logueado}>
        <Vacio titulo="No encontramos esa jornada">
          Revisá el código o pedí un link nuevo. <Link to="/">Volver al inicio</Link>
        </Vacio>
      </V3Shell>
    );
  }

  if (jornada.estado === 'rechazada') {
    return (
      <V3Shell rol={rolShell} compacto sinNavegacion={!logueado}>
        <Vacio titulo="Jornada no disponible">
          Esta jornada fue rechazada por el administrador.
          {jornada.motivoRechazo ? ` Motivo: ${jornada.motivoRechazo}` : ''} <Link to="/">Volver al inicio</Link>
        </Vacio>
      </V3Shell>
    );
  }

  const sede = sedes.find((item) => item.id === jornada.sedeId);
  const partidosJornada = partidosDeJornada(jornada, partidos);
  const asignacion = asignaciones.find((item) => item.jornadaId === jornada.id);
  const arbitro = asignacion ? arbitros.find((item) => item.id === asignacion.arbitroId) : null;
  const metricas = arbitro ? metricasArbitro(arbitro.id, asignaciones, calificaciones, jornadas) : null;
  const calificacion = calificaciones.find((item) => item.jornadaId === jornada.id && item.autorRol === 'organizador');
  const cerrada = jornada.estado === 'realizada' || jornada.estado === 'cancelada';
  const puedeFinalizar = Boolean(asignacion) && !calificacion && ['asignada', 'confirmada'].includes(jornada.estado);

  const finalizarJornada = async () => {
    setProblemaFinalizar('');
    setFinalizando(true);
    try {
      await cerrarJornada(jornada.id, 'realizada');
    } catch (error) {
      setProblemaFinalizar(error instanceof Error ? error.message : 'No pudimos finalizar la jornada.');
    } finally {
      setFinalizando(false);
    }
  };

  const ultimaResena = arbitro
    ? calificaciones
        .filter((item) => item.receptorRol === 'arbitro' && item.receptorId === arbitro.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    : undefined;

  const volver =
    session.rol === 'arbitro'
      ? { to: '/arbitro', texto: '← Volver a mis jornadas' }
      : session.rol === 'organizador'
        ? { to: '/organizador', texto: '← Volver a mis jornadas' }
        : session.rol === 'admin'
          ? { to: '/admin/jornadas', texto: '← Volver a jornadas' }
          : null;

  if (cerrada) {
    return (
      <V3Shell rol={rolShell} compacto sinNavegacion={!logueado}>
        {volver ? (
          <Link to={volver.to} className="v3-link">
            {volver.texto}
          </Link>
        ) : null}
        <div className={volver ? 'v3-actions v3-mt' : 'v3-actions'}>
          <div>
            <h1 className="v3-card-title">Esta jornada ya finalizó</h1>
            <p className="v3-card-sub">
              {jornada.torneo} · Jornada {jornada.codigo}
            </p>
          </div>
          <PillJornada estado={jornada.estado} />
        </div>

        {calificacion ? (
          <section className="v3-card">
            <h2 className="v3-card-title">Calificación del servicio</h2>
            <Estrellas valor={calificacion.puntaje} />
            <p className="v3-small">{calificacion.comentario || 'Sin comentario.'}</p>
            <p className="v3-small v3-muted">Calificación de la organización.</p>
          </section>
        ) : asignacion ? (
          <section className="v3-card">
            <CalificarForm
              titulo="¿Cómo fue el servicio?"
              descripcion="Puntuá al árbitro del 1 al 5. Si querés, contá un poco más."
              onEnviar={(puntaje, comentario) => calificarOrganizador(jornada.id, puntaje, comentario)}
            />
          </section>
        ) : null}
      </V3Shell>
    );
  }

  return (
    <V3Shell rol={rolShell} compacto sinNavegacion={!logueado}>
      {volver ? (
        <Link to={volver.to} className="v3-link">
          {volver.texto}
        </Link>
      ) : null}
      <div className={volver ? 'v3-actions v3-mt' : 'v3-actions'}>
        <div>
          <h1 className="v3-card-title">{jornada.torneo}</h1>
          <p className="v3-card-sub">Jornada {jornada.codigo}</p>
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
              <span>Sede</span>
              <strong>{nombreSedeDeJornada(jornada, sede)}</strong>
            </div>
            <div className="v3-dato">
              <span>Dirección</span>
              <strong>{jornada.direccion || 'Sin dirección'}</strong>
            </div>
            {sede?.nombre && jornada.cancha ? (
              <div className="v3-dato">
                <span>Cancha</span>
                <strong>{jornada.cancha}</strong>
              </div>
            ) : null}
            <div className="v3-dato">
              <span>Ubicación</span>
              <strong>{ubicacionDeJornada(jornada, sede) || 'Sin definir'}</strong>
            </div>
            <div className="v3-dato">
              <span>Partidos</span>
              <strong>{partidosJornada.length}</strong>
            </div>
            <div className="v3-dato">
              <span>Honorario del árbitro</span>
              <strong>{formatearPesos(jornada.honorarioArbitro)}</strong>
            </div>
            {session.rol !== 'arbitro' ? (
              <div className="v3-dato">
                <span>Total</span>
                <strong>
                  {formatearPesos(totalJornada(jornada))} (incluye {formatearPesos(jornada.comisionFechaLisa)} de
                  gestión)
                </strong>
              </div>
            ) : null}
          </div>
          {partidosJornada.length ? (
            <div className="v3-mt">
              <h3 className="v3-card-title">Partidos</h3>
              <div className="v3-stack v3-mt">
                {partidosJornada.map((partido, indice) => (
                  <div key={partido.id} className="v3-partido-resumen">
                    <strong>Partido {indice + 1}</strong>
                    <span>
                      {partido.hora} h · {partido.modalidad} · {partido.categoria}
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
                      {arbitro.zona}
                      {arbitro.haceCuantoArbitra ? ` · ${arbitro.haceCuantoArbitra} arbitrando` : ''}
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
                <div className="v3-ultima-resena">
                  <h3 className="v3-ultima-resena-title">Última reseña</h3>
                  {ultimaResena ? (
                    <ResenaCard
                      resena={{
                        id: ultimaResena.id,
                        puntaje: ultimaResena.puntaje,
                        comentario: ultimaResena.comentario,
                        autorNombre: '',
                        autorRol: ultimaResena.autorRol,
                        anonima: true,
                        ocultarAutor: true,
                        fecha: ultimaResena.createdAt,
                        fechaTexto: formatearMesAnio(ultimaResena.createdAt),
                      }}
                    />
                  ) : (
                    <p className="v3-card-sub">Todavía no tiene reseñas de organizaciones.</p>
                  )}
                </div>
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
                <p className="v3-small v3-muted">Calificación de la organización.</p>
              </>
            ) : puedeFinalizar ? (
              <div>
                {problemaFinalizar ? <div className="v3-alert v3-alert--error">{problemaFinalizar}</div> : null}
                <p className="v3-card-sub">
                  Cuando termine el servicio, finalizá la jornada para poder calificar al árbitro.
                </p>
                <button
                  type="button"
                  className="v3-btn v3-btn--primary v3-mt"
                  onClick={() => void finalizarJornada()}
                  disabled={finalizando}
                >
                  {finalizando ? 'Finalizando…' : 'Finalizar jornada'}
                </button>
              </div>
            ) : (
              <p className="v3-card-sub">
                Cuando el servicio se cierre vas a poder calificar al árbitro desde este mismo link.
              </p>
            )}
          </section>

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
