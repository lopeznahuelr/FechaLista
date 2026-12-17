import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import { CATEGORIAS, MODALIDADES, TORNEO_OTRO, formatearPesos, type NuevaJornada } from '../../lib/v3/types';

function fechaPorDefecto(dias = 5): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

const AdminJornadaNueva: React.FC = () => {
  const { session, arbitros, fijos, torneos, crearJornada, listo } = useV3();
  const navigate = useNavigate();

  const [form, setForm] = useState<NuevaJornada>({
    torneo: '',
    organizador: '',
    organizadorContacto: '',
    organizadorId: null,
    fecha: fechaPorDefecto(),
    hora: '09:40',
    zona: 'Mataderos, CABA',
    cancha: '',
    modalidad: 'Fútbol 5',
    categoria: 'Juvenil',
    cantidadPartidos: 5,
    duracionMin: 50,
    honorarioArbitro: 75000,
    comisionFechaLisa: 5000,
    urgencia: false,
    observaciones: '',
  });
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
    if (!form.organizador.trim()) {
      setProblema('Falta el nombre de la organización.');
      return;
    }
    if (!form.cancha.trim() || !form.zona.trim()) {
      setProblema('Completá cancha y zona.');
      return;
    }
    if (form.cantidadPartidos < 1) {
      setProblema('La jornada necesita al menos un partido.');
      return;
    }
    setGuardando(true);
    try {
      const jornada = await crearJornada({
        ...form,
        torneo: torneoEfectivo,
        organizador: form.organizador.trim(),
        organizadorContacto: form.organizadorContacto.trim(),
        cancha: form.cancha.trim(),
        zona: form.zona.trim(),
        observaciones: form.observaciones.trim(),
      });
      navigate(`/admin/jornada/${jornada.id}`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear la jornada.');
    } finally {
      setGuardando(false);
    }
  };

  const total = form.honorarioArbitro + form.comisionFechaLisa;

  return (
    <V3Shell rol="admin">
      <Link to="/admin" className="v3-link">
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
              <span>Torneo *</span>
              <select
                value={torneoOtro ? TORNEO_OTRO : form.torneo}
                onChange={(evento) => {
                  if (evento.target.value === TORNEO_OTRO) {
                    setTorneoOtro(true);
                    return;
                  }
                  setTorneoOtro(false);
                  cambiar('torneo', evento.target.value);
                }}
              >
                <option value="">Elegí un torneo</option>
                {torneos.map((torneo) => (
                  <option key={torneo.id} value={torneo.nombre}>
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
              <span>Organización</span>
              <input
                value={form.organizador}
                onChange={(evento) => cambiar('organizador', evento.target.value)}
                placeholder="Nombre de la organización"
              />
            </label>
            <label className="v3-field">
              <span>Contacto de la organización</span>
              <input
                value={form.organizadorContacto}
                onChange={(evento) => cambiar('organizadorContacto', evento.target.value)}
                placeholder="WhatsApp o email"
              />
            </label>
            <label className="v3-field">
              <span>Fecha</span>
              <input type="date" value={form.fecha} onChange={(evento) => cambiar('fecha', evento.target.value)} />
            </label>
            <label className="v3-field">
              <span>Hora de inicio</span>
              <input type="time" value={form.hora} onChange={(evento) => cambiar('hora', evento.target.value)} />
            </label>
            <label className="v3-field">
              <span>Zona</span>
              <input
                value={form.zona}
                onChange={(evento) => cambiar('zona', evento.target.value)}
                placeholder="Mataderos, CABA"
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Cancha / lugar</span>
              <input
                value={form.cancha}
                onChange={(evento) => cambiar('cancha', evento.target.value)}
                placeholder="Club / cancha"
              />
            </label>
            <label className="v3-field">
              <span>Modalidad</span>
              <select value={form.modalidad} onChange={(evento) => cambiar('modalidad', evento.target.value)}>
                {MODALIDADES.map((modalidad) => (
                  <option key={modalidad} value={modalidad}>
                    {modalidad}
                  </option>
                ))}
              </select>
            </label>
            <label className="v3-field">
              <span>Categoría</span>
              <select value={form.categoria} onChange={(evento) => cambiar('categoria', evento.target.value)}>
                {CATEGORIAS.map((categoria) => (
                  <option key={categoria} value={categoria}>
                    {categoria === 'Libre' ? 'Libre (todas las categorías)' : categoria}
                  </option>
                ))}
              </select>
            </label>
            <label className="v3-field">
              <span>Cantidad de partidos</span>
              <input
                type="number"
                min={1}
                max={20}
                value={form.cantidadPartidos}
                onChange={(evento) => cambiar('cantidadPartidos', Number(evento.target.value))}
              />
            </label>
            <label className="v3-field">
              <span>Duración por partido (min)</span>
              <input
                type="number"
                min={10}
                max={180}
                value={form.duracionMin}
                onChange={(evento) => cambiar('duracionMin', Number(evento.target.value))}
              />
            </label>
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
                <strong>{formatearPesos(total)}</strong>
              </div>
              <div className="v3-dato">
                <span>Partidos</span>
                <strong>
                  {form.cantidadPartidos} × {form.duracionMin} min
                </strong>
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
