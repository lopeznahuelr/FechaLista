import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import PartidosEditor from '../../components/v3/PartidosEditor';
import SedePicker from '../../components/v3/SedePicker';
import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import {
  TORNEO_OTRO,
  direccionCompleta,
  formatearPesos,
  partidoNuevo,
  totalJornada,
  validarTorneoPublicacion,
  type NuevaJornada,
  type NuevaSede,
  type NuevoPartido,
  type Sede,
} from '../../lib/v3/types';
import { normalizarProvincia } from '../../lib/v3/ubicaciones';

function fechaPorDefecto(dias = 5): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

const PRIMER_PARTIDO: NuevoPartido = { ...partidoNuevo('09:40', 1), categoria: 'Juvenil' };

const AdminJornadaNueva: React.FC = () => {
  const { session, arbitros, fijos, torneos, sedes, crearJornada, listo } = useV3();
  const navigate = useNavigate();

  const [form, setForm] = useState<NuevaJornada>({
    torneoId: null,
    torneo: '',
    organizadorId: null,
    fecha: fechaPorDefecto(),
    hora: PRIMER_PARTIDO.hora,
    cancha: PRIMER_PARTIDO.cancha,
    modalidad: PRIMER_PARTIDO.modalidad,
    tipoTorneo: PRIMER_PARTIDO.tipoTorneo,
    categoria: PRIMER_PARTIDO.categoria,
    cantidadPartidos: 1,
    duracionMin: PRIMER_PARTIDO.duracionMin,
    sedeId: null,
    sedeNombre: '',
    direccion: '',
    honorarioArbitro: 75000,
    comisionFechaLisa: 5000,
    urgencia: false,
    observaciones: '',
    partidos: [PRIMER_PARTIDO],
  });
  const [sedeEfimera, setSedeEfimera] = useState<NuevaSede | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [torneoOtro, setTorneoOtro] = useState(false);
  const [torneoTemporal, setTorneoTemporal] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const cambiar = <K extends keyof NuevaJornada>(campo: K, valor: NuevaJornada[K]) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  };

  const torneoEfectivo = (torneoOtro ? torneoTemporal : form.torneo).trim();

  const fijosDelTorneo = fijos
    .filter((fijo) => fijo.torneo === torneoEfectivo)
    .map((fijo) => arbitros.find((arbitro) => arbitro.id === fijo.arbitroId))
    .filter((arbitro) => Boolean(arbitro));

  const guardar = async () => {
    setProblema('');
    if (!torneoEfectivo) {
      setProblema(torneoOtro ? 'Completá el nombre del torneo temporal.' : 'Elegí un torneo.');
      return;
    }
    const torneoValidado = validarTorneoPublicacion({
      torneos,
      torneoId: torneoOtro ? null : form.torneoId,
      torneoNombre: torneoEfectivo,
      rol: 'admin',
    });
    if (!torneoValidado.ok) {
      setProblema(torneoValidado.error ?? 'El torneo organizador no es válido.');
      return;
    }
    if (!form.sedeId && !form.sedeNombre.trim()) {
      setProblema('Elegí una sede o cargá los datos de otra sede para la jornada.');
      return;
    }
    if (!form.sedeId && !form.direccion.trim()) {
      setProblema('Completá la dirección de la sede para la jornada.');
      return;
    }
    if (sedeEfimera) {
      const completa =
        sedeEfimera.nombre.trim() &&
        sedeEfimera.direccion.trim() &&
        sedeEfimera.localidad.trim() &&
        sedeEfimera.provincia.trim() &&
        sedeEfimera.pais.trim();
      if (!completa) {
        setProblema('Completá nombre, dirección, localidad, provincia y país de la sede.');
        return;
      }
    }
    if (!form.partidos.length || form.partidos.some((partido) => !partido.hora.trim())) {
      setProblema('La jornada necesita al menos un partido con horario.');
      return;
    }
    const partidos = form.partidos.map((partido, indice) => ({
      ...partido,
      orden: indice + 1,
      cancha: partido.cancha.trim(),
    }));
    setGuardando(true);
    try {
      const jornada = await crearJornada({
        ...form,
        torneoId: torneoValidado.torneoId,
        torneo: torneoValidado.torneoNombre,
        observaciones: form.observaciones.trim(),
        partidos,
      });
      navigate(`/admin/jornada/${jornada.id}`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear la jornada.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <V3Shell rol="admin">
      <Link to="/admin/jornadas" className="v3-link">
        ← Volver a jornadas
      </Link>
      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">Nueva jornada</h1>
          <p className="v3-card-sub">
            Una jornada puede tener varios partidos. El código para la organización se genera solo.
          </p>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      <div className="v3-split">
        <form
          className="v3-card"
          onSubmit={(evento) => {
            evento.preventDefault();
            void guardar();
          }}
        >
          <h2 className="v3-card-title">Datos de la jornada</h2>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Torneo organizador *</span>
              <select
                value={torneoOtro ? TORNEO_OTRO : (form.torneoId ?? '')}
                onChange={(evento) => {
                  if (evento.target.value === TORNEO_OTRO) {
                    setTorneoOtro(true);
                    setForm((actual) => ({ ...actual, torneoId: null, torneo: '' }));
                    return;
                  }
                  const torneo = torneos.find((item) => item.id === evento.target.value);
                  setTorneoOtro(false);
                  setForm((actual) => ({
                    ...actual,
                    torneoId: torneo?.id ?? null,
                    torneo: torneo?.nombre ?? '',
                  }));
                }}
              >
                <option value="">Elegí un torneo</option>
                {torneos.map((torneo) => (
                  <option key={torneo.id} value={torneo.id}>
                    {torneo.nombre}
                  </option>
                ))}
                <option value={TORNEO_OTRO}>Otro (torneo temporal)</option>
              </select>
            </label>
            {torneoOtro ? (
              <label className="v3-field">
                <span>Nombre del torneo temporal *</span>
                <input
                  value={torneoTemporal}
                  onChange={(evento) => setTorneoTemporal(evento.target.value)}
                  placeholder="Ej: Liga del barrio"
                />
              </label>
            ) : null}
            <label className="v3-field">
              <span>Fecha</span>
              <input type="date" value={form.fecha} onChange={(evento) => cambiar('fecha', evento.target.value)} />
            </label>
            <SedePicker
              sedes={sedes}
              sedeId={form.sedeId}
              efimera={sedeEfimera}
              onSeleccionar={(sede: Sede | null) => {
                setSedeEfimera(null);
                setForm((actual) => ({
                  ...actual,
                  sedeId: sede?.id ?? null,
                  sedeNombre: sede?.nombre ?? '',
                  direccion: sede ? direccionCompleta(sede) : '',
                }));
              }}
              onCambiarEfimera={(sede: NuevaSede | null) => {
                setSedeEfimera(sede);
                setForm((actual) => ({
                  ...actual,
                  sedeId: null,
                  sedeNombre: sede?.nombre ?? '',
                  direccion: sede
                    ? direccionCompleta({
                        ...sede,
                        provincia: normalizarProvincia(sede.pais, sede.provincia),
                      })
                    : '',
                }));
              }}
            />
            <PartidosEditor
              partidos={form.partidos}
              onChange={(partidos) => setForm((actual) => ({ ...actual, partidos }))}
            />
            <label className="v3-field">
              <span>Honorario del árbitro</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.honorarioArbitro}
                onChange={(evento) => cambiar('honorarioArbitro', Number(evento.target.value))}
              />
            </label>
            <label className="v3-field">
              <span>Comisión FechaLista</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.comisionFechaLisa}
                onChange={(evento) => cambiar('comisionFechaLisa', Number(evento.target.value))}
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Observaciones</span>
              <textarea
                value={form.observaciones}
                onChange={(evento) => cambiar('observaciones', evento.target.value)}
                placeholder="Llegar 30 minutos antes, planilla en mesa de control…"
              />
            </label>
            <label className="v3-check v3-field--ancho">
              <input
                type="checkbox"
                checked={form.urgencia}
                onChange={(evento) => cambiar('urgencia', evento.target.checked)}
              />
              Es urgente (se publica destacada)
            </label>
          </div>

          <button type="submit" className="v3-btn v3-btn--primary v3-mt" disabled={guardando}>
            {guardando ? 'Creando…' : 'Crear jornada'}
          </button>
        </form>

        <aside className="v3-stack">
          <div className="v3-card">
            <h2 className="v3-card-title">Resumen</h2>
            <div className="v3-datos v3-mt">
              <div className="v3-dato">
                <span>Árbitro recibe</span>
                <strong>{formatearPesos(form.honorarioArbitro)}</strong>
              </div>
              <div className="v3-dato">
                <span>Comisión</span>
                <strong>{formatearPesos(form.comisionFechaLisa)}</strong>
              </div>
              <div className="v3-dato">
                <span>Total organización</span>
                <strong>
                  {formatearPesos(
                    totalJornada({
                      honorarioArbitro: form.honorarioArbitro,
                      comisionFechaLisa: form.comisionFechaLisa,
                    }),
                  )}
                </strong>
              </div>
              <div className="v3-dato">
                <span>Partidos</span>
                <strong>
                  {form.partidos.length} ·{' '}
                  {form.partidos.reduce((suma, partido) => suma + (partido.duracionMin || 0), 0)} min en total
                </strong>
              </div>
              <div className="v3-dato">
                <span>Dirección</span>
                <strong>{form.direccion || 'Elegí una sede o cargá otra sede'}</strong>
              </div>
            </div>
            <p className="v3-small v3-muted v3-mt">
              Al crear la jornada se genera un código tipo <strong>FL-XXXXX</strong> para compartir con la organización.
            </p>
          </div>

          <div className="v3-card">
            <h2 className="v3-card-title">Fijos de {torneoEfectivo || 'sin torneo'}</h2>
            {fijosDelTorneo.length ? (
              <ul className="v3-stack v3-mt">
                {fijosDelTorneo.map((arbitro) => (
                  <li key={arbitro!.id} className="v3-small">
                    • <strong>{`${arbitro!.nombre} ${arbitro!.apellido}`}</strong> · {arbitro!.zona}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="v3-card-sub v3-mt">
                No hay árbitros fijos para este torneo. Se pueden marcar desde Árbitros.
              </p>
            )}
          </div>
        </aside>
      </div>
    </V3Shell>
  );
};

export default AdminJornadaNueva;
