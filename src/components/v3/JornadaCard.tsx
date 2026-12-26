import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  formatearFecha,
  formatearPesos,
  nombreSedeDeJornada,
  totalJornada,
  ubicacionDeJornada,
  type Jornada,
} from '../../lib/v3/types';

import { PillJornada } from './ui';

interface JornadaCardProps {
  jornada: Jornada;
  postulantes: number;
  onRechazar?: (motivo: string) => void | Promise<void>;
}

const JornadaCard: React.FC<JornadaCardProps> = ({ jornada, postulantes, onRechazar }) => {
  const [copiado, setCopiado] = useState(false);
  const [mostrarRechazo, setMostrarRechazo] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const link = `${window.location.origin}/j/${jornada.codigo}`;
  const puedeRechazar = Boolean(onRechazar) && ['publicada', 'asignada', 'confirmada'].includes(jornada.estado);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el link:', link);
    }
  };

  const rechazar = async () => {
    if (!onRechazar) return;
    setError('');
    setOcupado(true);
    try {
      await onRechazar(motivo);
      setMostrarRechazo(false);
      setMotivo('');
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No se pudo rechazar la jornada.');
    } finally {
      setOcupado(false);
    }
  };

  const ubicacion = ubicacionDeJornada(jornada);

  return (
    <article className="v3-card">
      <div className="v3-jornada-top">
        <div>
          <h2>{jornada.torneo}</h2>
          <p>
            {formatearFecha(jornada.fecha)} {jornada.hora}
          </p>
        </div>
        <PillJornada estado={jornada.estado} />
      </div>

      {jornada.estado === 'rechazada' ? (
        <div className="v3-alert v3-alert--error">
          <strong>Jornada rechazada.</strong>{' '}
          {jornada.motivoRechazo ? `Motivo: ${jornada.motivoRechazo}` : 'Sin motivo informado.'}
        </div>
      ) : null}

      <div className="v3-jornada-meta">
        <span>
          <span className="v3-muted">Cancha / lugar:</span> {jornada.cancha || 'Sin definir'}
          {jornada.sedeNombre ? ` (${nombreSedeDeJornada(jornada)})` : ''}
        </span>
        {ubicacion ? (
          <span>
            <span className="v3-muted">Ubicación:</span> {ubicacion}
          </span>
        ) : null}
        {jornada.direccion ? (
          <span>
            <span className="v3-muted">Dirección:</span> {jornada.direccion}
          </span>
        ) : null}
        <span>
          <span className="v3-muted">Formato:</span> {jornada.modalidad} · {jornada.categoria} · tipo{' '}
          {jornada.tipoTorneo}
        </span>
        <span>
          <span className="v3-muted">Partidos:</span> {jornada.cantidadPartidos}
        </span>
      </div>

      <div className="v3-tags">
        <span className="v3-tag">Árbitro: {formatearPesos(jornada.honorarioArbitro)}</span>
        <span className="v3-tag">Total: {formatearPesos(totalJornada(jornada))}</span>
        {jornada.urgencia ? <span className="v3-tag v3-tag--urgente">Urgente</span> : null}
        <span className="v3-code">{jornada.codigo}</span>
      </div>

      {error ? <div className="v3-alert v3-alert--error">{error}</div> : null}
      {mostrarRechazo ? (
        <div className="v3-stack v3-mt">
          <label className="v3-field">
            <span>Motivo del rechazo (opcional)</span>
            <input
              value={motivo}
              onChange={(evento) => setMotivo(evento.target.value)}
              placeholder="Ej: jornada duplicada"
            />
          </label>
          <div className="v3-copy">
            <button
              type="button"
              className="v3-btn v3-btn--sm v3-btn--danger"
              onClick={() => void rechazar()}
              disabled={ocupado}
            >
              Confirmar rechazo
            </button>
            <button
              type="button"
              className="v3-btn v3-btn--sm v3-btn--ghost"
              onClick={() => setMostrarRechazo(false)}
              disabled={ocupado}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      <div className="v3-jornada-foot">
        <span className="v3-muted v3-small">
          {postulantes === 0 ? 'Sin postulaciones' : `${postulantes} postulación${postulantes === 1 ? '' : 'es'}`}
        </span>
        <div className="v3-copy">
          <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={copiar}>
            {copiado ? 'Copiado' : 'Copiar link'}
          </button>
          {puedeRechazar ? (
            <button
              type="button"
              className="v3-btn v3-btn--sm v3-btn--danger"
              onClick={() => setMostrarRechazo(true)}
              disabled={ocupado}
            >
              Rechazar
            </button>
          ) : null}
          <Link className="v3-btn v3-btn--sm v3-btn--primary" to={`/admin/jornada/${jornada.id}`}>
            Abrir
          </Link>
        </div>
      </div>
    </article>
  );
};

export default JornadaCard;
