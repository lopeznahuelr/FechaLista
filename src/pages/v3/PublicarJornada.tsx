import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import {
  CATEGORIAS,
  MODALIDADES,
  TORNEO_OTRO,
  formatearPesos,
  totalJornada,
  type Jornada,
  type NuevaJornada,
} from '../../lib/v3/types';

function fechaPorDefecto(dias = 5): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

const PublicarJornada: React.FC = () => {
  const { session, organizadores, torneos, crearJornada, listo } = useV3();
  const navigate = useNavigate();

  const org = useMemo(
    () => (session.rol === 'organizador' ? organizadores.find((item) => item.id === session.organizadorId) : undefined),
    [organizadores, session.organizadorId, session.rol],
  );

  const rolShell = session.rol === 'organizador' ? 'organizador' : session.rol === 'admin' ? 'admin' : 'publico';

  const [form, setForm] = useState<NuevaJornada>({
    torneo: '',
    organizador: '',
    organizadorContacto: '',
    organizadorId: null,
    fecha: fechaPorDefecto(),
    hora: '20:00',
    zona: 'CABA',
    cancha: '',
    modalidad: 'Fútbol 5',
    categoria: 'Mayores',
    cantidadPartidos: 2,
    duracionMin: 50,
    honorarioArbitro: 60000,
    comisionFechaLisa: 4000,
    urgencia: false,
    observaciones: '',
  });
  const [creada, setCreada] = useState<Jornada | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [torneoOtro, setTorneoOtro] = useState(false);
  const [torneoTemporal, setTorneoTemporal] = useState('');

  // Cuando hay una organización logueada, sus datos son el valor por defecto
  // de los campos. No se copian al estado para no pisar lo que escribe la persona.
  const nombreOrganizacion = form.organizador || org?.nombre || '';
  const nombreTorneo = torneoOtro ? torneoTemporal : form.torneo;
  const contactoOrganizacion = form.organizadorContacto || org?.whatsapp || '';

  if (!listo) {
    return (
      <V3Shell rol={rolShell}>
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  }

  const cambiar = <K extends keyof NuevaJornada>(campo: K, valor: NuevaJornada[K]) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  };

  const guardar = async () => {
    setProblema('');
    if (!nombreOrganizacion.trim()) {
      setProblema('Completá el nombre de la organización o torneo.');
      return;
    }
    if (!nombreTorneo.trim()) {
      setProblema('Elegí un torneo o cargá el nombre de uno temporal.');
      return;
    }
    if (!form.cancha.trim() || !form.zona.trim()) {
      setProblema('Completá cancha y zona.');
      return;
    }
    if (!form.fecha || !form.hora) {
      setProblema('Completá fecha y hora.');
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
        torneo: nombreTorneo.trim(),
        organizador: nombreOrganizacion.trim(),
        organizadorContacto: contactoOrganizacion.trim(),
        organizadorId: org?.id ?? null,
        cancha: form.cancha.trim(),
        zona: form.zona.trim(),
        observaciones: form.observaciones.trim(),
      });
      setCreada(jornada);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear la jornada.');
    } finally {
      setGuardando(false);
    }
  };

  const copiar = async () => {
    if (!creada) return;
    const link = `${window.location.origin}/j/${creada.codigo}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el link:', link);
    }
  };

  const total = form.honorarioArbitro + form.comisionFechaLisa;

  return (
    <V3Shell rol={rolShell}>
      <Link to={rolShell === 'organizador' ? '/organizador' : '/'} className="v3-link">
        ← Volver
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">{creada ? 'Jornada publicada' : 'Publicar una jornada'}</h1>
          <p className="v3-card-sub">
            {creada
              ? 'Ya está visible para los árbitros. Guardá el código y compartí el link.'
              : 'Cargá la fecha. Se genera un código y un link para seguirla, sin necesidad de crear una cuenta.'}
          </p>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      {creada ? (
        <div className="v3-split">
          <section className="v3-card">
            <h2 className="v3-card-title">{creada.torneo}</h2>
            <p className="v3-card-sub">
              {creada.organizador} · {creada.fecha} {creada.hora} · {creada.cancha}
            </p>
            <div className="v3-alert v3-alert--info v3-mt">
              <strong>Código de jornada:</strong> <span className="v3-code">{creada.codigo}</span>
              <p className="v3-small" style={{ margin: '8px 0 0' }}>
                Compartí este link con la organización o con quien necesite ver la fecha.
              </p>
            </div>
            <div className="v3-copy v3-mt">
              <button type="button" className="v3-btn v3-btn--accent" onClick={() => void copiar()}>
                {copiado ? 'Link copiado' : 'Copiar link'}
              </button>
              <button type="button" className="v3-btn v3-btn--primary" onClick={() => navigate(`/j/${creada.codigo}`)}>
                Ver la jornada
              </button>
              <button type="button" className="v3-btn v3-btn--ghost" onClick={() => setCreada(null)}>
                Publicar otra
              </button>
            </div>
          </section>

          <aside className="v3-stack">
            {!org ? (
              <section className="v3-card">
                <h2 className="v3-card-title">¿Querés seguirla desde tu panel?</h2>
                <p className="v3-card-sub">
                  Creá tu cuenta de organización para no perderte nada: tus jornadas, postulantes y calificaciones en un
                  solo lugar.
                </p>
                <div className="v3-stack v3-mt">
                  <Link to="/login?modo=organizador" className="v3-btn v3-btn--primary v3-btn--block">
                    Crear mi cuenta de organización
                  </Link>
                  <Link to="/login" className="v3-btn v3-btn--ghost v3-btn--block">
                    Ya tengo cuenta
                  </Link>
                </div>
              </section>
            ) : null}

            <section className="v3-card">
              <h2 className="v3-card-title">Resumen</h2>
              <div className="v3-datos v3-mt">
                <div className="v3-dato">
                  <span>Árbitro recibe</span>
                  <strong>{formatearPesos(creada.honorarioArbitro)}</strong>
                </div>
                <div className="v3-dato">
                  <span>Gestión FechaLista</span>
                  <strong>{formatearPesos(creada.comisionFechaLisa)}</strong>
                </div>
                <div className="v3-dato">
                  <span>Total</span>
                  <strong>{formatearPesos(totalJornada(creada))}</strong>
                </div>
                <div className="v3-dato">
                  <span>Partidos</span>
                  <strong>
                    {creada.cantidadPartidos} × {creada.duracionMin} min
                  </strong>
                </div>
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <>
          {!org ? (
            <div className="v3-alert v3-alert--info">
              Podés publicar sin cuenta. Si querés hacer seguimiento y recibir postulaciones en tu panel,{' '}
              <Link to="/login?modo=organizador" className="v3-link">
                creá tu cuenta de organización
              </Link>
              .
            </div>
          ) : null}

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
                  <span>Organización *</span>
                  <input
                    value={nombreOrganizacion}
                    onChange={(evento) => cambiar('organizador', evento.target.value)}
                    placeholder="Nombre de la organización"
                  />
                </label>
                <label className="v3-field">
                  <span>Contacto</span>
                  <input
                    value={contactoOrganizacion}
                    onChange={(evento) => cambiar('organizadorContacto', evento.target.value)}
                    placeholder="WhatsApp o email"
                  />
                </label>
                <label className="v3-field">
                  <span>Fecha *</span>
                  <input type="date" value={form.fecha} onChange={(evento) => cambiar('fecha', evento.target.value)} />
                </label>
                <label className="v3-field">
                  <span>Hora de inicio *</span>
                  <input type="time" value={form.hora} onChange={(evento) => cambiar('hora', evento.target.value)} />
                </label>
                <label className="v3-field">
                  <span>Zona *</span>
                  <input
                    value={form.zona}
                    onChange={(evento) => cambiar('zona', evento.target.value)}
                    placeholder="CABA / Zona / Barrio"
                  />
                </label>
                <label className="v3-field v3-field--ancho">
                  <span>Cancha / lugar *</span>
                  <input
                    value={form.cancha}
                    onChange={(evento) => cambiar('cancha', evento.target.value)}
                    placeholder="Ej: Ciao Futsal, Cancha 2"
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
                <label className="v3-check">
                  <input
                    type="checkbox"
                    checked={form.urgencia}
                    onChange={(evento) => cambiar('urgencia', evento.target.checked)}
                  />
                  Es urgente
                </label>
                <label className="v3-field v3-field--ancho">
                  <span>Observaciones</span>
                  <textarea
                    value={form.observaciones}
                    onChange={(evento) => cambiar('observaciones', evento.target.value)}
                    placeholder="Llegar 30 minutos antes, planilla en mesa…"
                  />
                </label>
              </div>
              <button type="submit" className="v3-btn v3-btn--primary v3-mt" disabled={guardando}>
                {guardando ? 'Creando…' : 'Publicar jornada'}
              </button>
            </form>

            <aside className="v3-card">
              <h2 className="v3-card-title">Resumen</h2>
              <div className="v3-datos v3-mt">
                <div className="v3-dato">
                  <span>Árbitro recibe</span>
                  <strong>{formatearPesos(form.honorarioArbitro)}</strong>
                </div>
                <div className="v3-dato">
                  <span>Gestión FechaLista</span>
                  <strong>{formatearPesos(form.comisionFechaLisa)}</strong>
                </div>
                <div className="v3-dato">
                  <span>Total</span>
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
                Al publicar se genera un código <strong>FL-XXXXX</strong> para compartir la fecha y ver las
                postulaciones.
              </p>
            </aside>
          </div>
        </>
      )}
    </V3Shell>
  );
};

export default PublicarJornada;
