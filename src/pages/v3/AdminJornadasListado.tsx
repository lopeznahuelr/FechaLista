import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import JornadaCard from '../../components/v3/JornadaCard';
import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import { formatearFecha, type EstadoJornada } from '../../lib/v3/types';

const ETIQUETA_FILTRO: Record<EstadoJornada | 'todas', string> = {
  todas: 'Todas',
  publicada: 'Buscando árbitro',
  asignada: 'Árbitro elegido',
  confirmada: 'Confirmadas',
  realizada: 'Realizadas',
  cancelada: 'Canceladas',
  rechazada: 'Rechazadas',
};

const AdminJornadasListado: React.FC = () => {
  const { session, jornadas, postulaciones, rechazarJornada, listo } = useV3();
  const [filtro, setFiltro] = useState<EstadoJornada | 'todas'>('todas');
  const [busqueda, setBusqueda] = useState('');

  const ordenadas = useMemo(
    () => [...jornadas].sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`)),
    [jornadas],
  );

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando jornadas…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const termino = busqueda.trim().toLowerCase();
  const visibles = ordenadas
    .filter((jornada) => filtro === 'todas' || jornada.estado === filtro)
    .filter((jornada) => {
      if (!termino) return true;
      return `${jornada.torneo} ${jornada.codigo} ${jornada.sedeNombre} ${jornada.direccion} ${jornada.cancha}`
        .toLowerCase()
        .includes(termino);
    });

  const cerradasEstados = ['realizada', 'cancelada', 'rechazada'];
  const activas = visibles.filter((jornada) => !cerradasEstados.includes(jornada.estado));
  const cerradas = visibles.filter((jornada) => cerradasEstados.includes(jornada.estado));

  const postulantesDe = (jornadaId: string) =>
    postulaciones.filter((postulacion) => postulacion.jornadaId === jornadaId && postulacion.estado !== 'descartada')
      .length;

  const conteo = (estado: EstadoJornada) => jornadas.filter((jornada) => jornada.estado === estado).length;
  const pendientes = postulaciones.filter((postulacion) => {
    if (postulacion.estado !== 'pendiente') return false;
    const jornada = jornadas.find((item) => item.id === postulacion.jornadaId);
    return Boolean(jornada && (jornada.estado === 'publicada' || jornada.estado === 'asignada'));
  }).length;
  const proxima = [...jornadas]
    .filter((jornada) => !cerradasEstados.includes(jornada.estado))
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))[0];

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Jornadas</h1>
          <p className="v3-card-sub">
            Todas las jornadas con sus partidos, sede, dirección y postulaciones en un solo lugar.
          </p>
        </div>
        <Link className="v3-btn v3-btn--accent" to="/admin/nueva">
          + Nueva jornada
        </Link>
      </div>

      <div className="v3-kpis">
        <div className="v3-kpi">
          <span>Total</span>
          <strong>{jornadas.length}</strong>
          <small>jornadas cargadas</small>
        </div>
        <div className="v3-kpi">
          <span>Buscando árbitro</span>
          <strong>{conteo('publicada')}</strong>
          <small>sin asignar</small>
        </div>
        <div className="v3-kpi">
          <span>Confirmadas</span>
          <strong>{conteo('confirmada')}</strong>
          <small>listas para jugarse</small>
        </div>
        <div className="v3-kpi">
          <span>Realizadas</span>
          <strong>{conteo('realizada')}</strong>
          <small>cerradas</small>
        </div>
        <div className="v3-kpi">
          <span>Postulaciones pendientes</span>
          <strong>{pendientes}</strong>
          <small>en jornadas abiertas</small>
        </div>
        <div className="v3-kpi">
          <span>Próxima jornada</span>
          <strong>{proxima ? formatearFecha(proxima.fecha) : '—'}</strong>
          <small>{proxima ? `${proxima.torneo} · ${proxima.hora}` : 'sin jornadas activas'}</small>
        </div>
        <div className="v3-kpi">
          <span>Rechazadas</span>
          <strong>{conteo('rechazada')}</strong>
          <small>ocultas al público</small>
        </div>
      </div>

      <div className="v3-lista-controles">
        <label className="v3-field v3-buscador">
          <span>Buscar</span>
          <input
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Torneo, código, sede o dirección"
          />
        </label>
        <div className="v3-copy">
          {(['todas', 'publicada', 'asignada', 'confirmada', 'realizada', 'cancelada', 'rechazada'] as const).map(
            (opcion) => (
              <button
                key={opcion}
                type="button"
                className={filtro === opcion ? 'v3-btn v3-btn--sm v3-btn--primary' : 'v3-btn v3-btn--sm v3-btn--ghost'}
                onClick={() => setFiltro(opcion)}
              >
                {ETIQUETA_FILTRO[opcion]}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="v3-stack">
        {activas.map((jornada) => (
          <JornadaCard
            key={jornada.id}
            jornada={jornada}
            postulantes={postulantesDe(jornada.id)}
            onRechazar={(motivo) => rechazarJornada(jornada.id, motivo)}
          />
        ))}
        {!activas.length && !cerradas.length ? (
          <div className="v3-vacio">
            <strong>No hay jornadas para mostrar</strong>
            <p>Creá una jornada o ajustá la búsqueda y el filtro.</p>
            <Link className="v3-btn v3-btn--primary v3-mt" to="/admin/nueva">
              + Nueva jornada
            </Link>
          </div>
        ) : null}
      </div>

      {cerradas.length ? (
        <>
          <h2 className="v3-card-title v3-mt">Jornadas cerradas</h2>
          <div className="v3-stack v3-mt">
            {cerradas.map((jornada) => (
              <JornadaCard
                key={jornada.id}
                jornada={jornada}
                postulantes={postulantesDe(jornada.id)}
                onRechazar={(motivo) => rechazarJornada(jornada.id, motivo)}
              />
            ))}
          </div>
        </>
      ) : null}
    </V3Shell>
  );
};

export default AdminJornadasListado;
