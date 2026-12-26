import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Pill, Vacio } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  NOMBRES_ESTADO_ARBITRO,
  formatearFecha,
  formatearPesos,
  jornadasDisponiblesParaArbitro,
  ubicacionDeJornada,
  type Jornada,
} from '../../lib/v3/types';

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const DIAS_SEMANA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

function partesFecha(fecha: string): { dia: string; mes: string; diaSemana: string } | null {
  const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  const fechaLocal = new Date(anio, mes - 1, dia);
  return {
    dia: String(dia).padStart(2, '0'),
    mes: MESES[mes - 1] ?? '',
    diaSemana: DIAS_SEMANA[fechaLocal.getDay()] ?? '',
  };
}

const ArbitroDisponibles: React.FC = () => {
  const { session, arbitros, jornadas, sedes, postulaciones, asignaciones, fijos, postularse, listo } = useV3();

  const [mensajes, setMensajes] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState('');
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="arbitro">
        <div className="v3-card">Cargando.</div>
      </V3Shell>
    );
  }

  const arbitro = arbitros.find((item) => item.id === session.arbitroId);
  if (session.rol !== 'arbitro' || !arbitro) return <Navigate to="/" replace />;

  const aprobado = arbitro.estado === 'aprobado';
  const disponibles = jornadasDisponiblesParaArbitro({
    jornadas,
    arbitroId: arbitro.id,
    postulaciones,
    asignaciones,
  });

  const postular = async (jornada: Jornada) => {
    setProblema('');
    setAviso('');
    setOcupado(jornada.id);
    try {
      await postularse(jornada.id, mensajes[jornada.id] ?? '');
      setMensajes((actual) => {
        const copia = { ...actual };
        delete copia[jornada.id];
        return copia;
      });
      setAviso('Postulación enviada. La vas a ver en Mis jornadas.');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos enviar tu postulación.');
    } finally {
      setOcupado('');
    }
  };

  return (
    <V3Shell rol="arbitro">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Jornadas disponibles</h1>
          <p className="v3-card-sub">
            Postulate a las jornadas abiertas. Cuando una organización publica una jornada, aparece acá.
          </p>
        </div>
        <Link className="v3-btn v3-btn--ghost" to="/arbitro">
          Ver mis jornadas
        </Link>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}
      {!aprobado ? (
        <div className="v3-alert v3-alert--info">
          Tu perfil está <strong>{NOMBRES_ESTADO_ARBITRO[arbitro.estado].toLowerCase()}</strong>. Podés ver las jornadas
          disponibles, pero un administrador tiene que aprobarte para que puedas postularte.
        </div>
      ) : null}

      {disponibles.length ? (
        <section className="v3-stack" aria-label="Jornadas disponibles para postularse">
          {disponibles.map((jornada) => {
            const partes = partesFecha(jornada.fecha);
            const esFijo = fijos.some((fijo) => fijo.torneo === jornada.torneo && fijo.arbitroId === arbitro.id);
            const sede = jornada.sedeId ? sedes.find((item) => item.id === jornada.sedeId) : undefined;
            const ubicacion = ubicacionDeJornada(jornada, sede);
            const enviando = ocupado === jornada.id;
            return (
              <article key={jornada.id} className="v3-card v3-disponible">
                <div className="v3-disponible-head">
                  <div
                    className="v3-fecha-bloque"
                    aria-label={`Fecha: ${formatearFecha(jornada.fecha)}`}
                    title={formatearFecha(jornada.fecha)}
                  >
                    <span className="v3-fecha-dia">{partes?.dia ?? '--'}</span>
                    <span className="v3-fecha-mes">{partes?.mes ?? ''}</span>
                    <span className="v3-fecha-semana">{partes?.diaSemana ?? ''}</span>
                  </div>
                  <div className="v3-disponible-info">
                    <div className="v3-disponible-titulo">
                      <h2>{jornada.torneo}</h2>
                      <div className="v3-tags">
                        {esFijo ? <Pill tono="wait">★ Fijo</Pill> : null}
                        {jornada.urgencia ? <span className="v3-tag v3-tag--urgente">Urgente</span> : null}
                      </div>
                    </div>
                    <p className="v3-disponible-meta">
                      {jornada.hora} · {jornada.cancha || 'Cancha a confirmar'}
                      {jornada.sedeNombre ? ` · ${jornada.sedeNombre}` : ''}
                      {ubicacion ? ` · ${ubicacion}` : ''}
                    </p>
                    <p className="v3-disponible-meta">
                      {jornada.modalidad} · {jornada.categoria} · {jornada.cantidadPartidos}{' '}
                      {jornada.cantidadPartidos === 1 ? 'partido' : 'partidos'}
                    </p>
                    <p className="v3-disponible-pago">
                      <strong>{formatearPesos(jornada.honorarioArbitro)}</strong>
                      <span>por jornada</span>
                    </p>
                  </div>
                </div>

                <div className="v3-disponible-foot">
                  <label className="v3-field">
                    <span>Mensaje (opcional)</span>
                    <input
                      value={mensajes[jornada.id] ?? ''}
                      onChange={(evento) => setMensajes((actual) => ({ ...actual, [jornada.id]: evento.target.value }))}
                      placeholder="Disponible, conozco la cancha."
                    />
                  </label>
                  <button
                    type="button"
                    className="v3-btn v3-btn--primary"
                    onClick={() => void postular(jornada)}
                    disabled={!aprobado || enviando}
                  >
                    {enviando ? 'Enviando…' : 'Postularme'}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <Vacio titulo="No hay jornadas disponibles por ahora">
          Cuando una organización publique una jornada, va a aparecer acá ordenada por fecha.
        </Vacio>
      )}
    </V3Shell>
  );
};

export default ArbitroDisponibles;
