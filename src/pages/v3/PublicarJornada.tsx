import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PartidosEditor from '../../components/v3/PartidosEditor';
import SedePicker from '../../components/v3/SedePicker';
import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import {
  TORNEO_OTRO,
  direccionCompleta,
  formatearFecha,
  formatearPesos,
  partidoNuevo,
  torneoDisponibleParaPublicar,
  totalJornada,
  validarTorneoPublicacion,
  type Jornada,
  type NuevaJornada,
  type NuevaSede,
  type NuevoPartido,
  type RolPublicacionTorneo,
  type Sede,
} from '../../lib/v3/types';
import { normalizarProvincia } from '../../lib/v3/ubicaciones';

function fechaPorDefecto(dias = 5): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

const PRIMER_PARTIDO: NuevoPartido = { ...partidoNuevo('20:00', 1), categoria: 'Mayores' };

const PublicarJornada: React.FC = () => {
  const { session, organizadores, torneos, sedes, crearJornada, listo } = useV3();
  const navigate = useNavigate();

  const org = useMemo(
    () => (session.rol === 'organizador' ? organizadores.find((item) => item.id === session.organizadorId) : undefined),
    [organizadores, session.organizadorId, session.rol],
  );

  const rolShell = session.rol === 'organizador' ? 'organizador' : session.rol === 'admin' ? 'admin' : 'publico';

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
    honorarioArbitro: 60000,
    comisionFechaLisa: 4000,
    urgencia: false,
    observaciones: '',
    partidos: [PRIMER_PARTIDO],
  });
  const [sedeEfimera, setSedeEfimera] = useState<NuevaSede | null>(null);
  const [creada, setCreada] = useState<Jornada | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [torneoOtro, setTorneoOtro] = useState(false);
  const [torneoTemporal, setTorneoTemporal] = useState('');

  const nombreTorneo = torneoOtro
    ? torneoTemporal
    : (torneos.find((torneo) => torneo.id === form.torneoId)?.nombre ?? form.torneo);
  const rolPublicacion: RolPublicacionTorneo = org ? 'organizacion' : session.rol === 'admin' ? 'admin' : 'anonimo';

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
    if (!nombreTorneo.trim()) {
      setProblema(
        torneoOtro
          ? 'Completá el nombre del torneo organizador temporal.'
          : 'Elegí un torneo organizador del catálogo.',
      );
      return;
    }
    const torneoValidado = validarTorneoPublicacion({
      torneos,
      torneoId: torneoOtro ? null : form.torneoId,
      torneoNombre: nombreTorneo,
      rol: rolPublicacion,
      organizadorId: org?.id ?? null,
    });
    if (!torneoValidado.ok) {
      setProblema(torneoValidado.error ?? 'El torneo organizador no es válido.');
      return;
    }
    if (!form.fecha) {
      setProblema('Completá la fecha.');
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
        organizadorId: org?.id ?? null,
        observaciones: form.observaciones.trim(),
        partidos,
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
      <Link
        to={rolShell === 'admin' ? '/admin/jornadas' : rolShell === 'organizador' ? '/organizador' : '/'}
        className="v3-link"
      >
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
              {formatearFecha(creada.fecha)} {creada.hora} · {creada.sedeNombre || creada.direccion}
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
                  <strong>{creada.cantidadPartidos}</strong>
                </div>
                <div className="v3-dato">
                  <span>Dirección</span>
                  <strong>{creada.direccion || 'Sin dirección'}</strong>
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
                    {torneos.map((torneo) => {
                      const disponible = torneoDisponibleParaPublicar(torneo, rolPublicacion, org?.id ?? null);
                      return (
                        <option key={torneo.id} value={torneo.id} disabled={!disponible}>
                          {torneo.nombre}
                          {disponible
                            ? ''
                            : rolPublicacion === 'anonimo'
                              ? ' (requiere iniciar sesión)'
                              : ' (asociado a otra organización)'}
                        </option>
                      );
                    })}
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
                  <span>Fecha *</span>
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
                  <strong>{form.partidos.length}</strong>
                </div>
                <div className="v3-dato">
                  <span>Dirección</span>
                  <strong>{form.direccion || 'Elegí una sede o cargá otra sede'}</strong>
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
