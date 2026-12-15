import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';
import { CATEGORIAS, MODALIDADES, TORNEOS, formatearPesos, type NuevaJornada } from '../../lib/v3/types';

function fechaPorDefecto(dias = 5): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

const OrganizadorNueva: React.FC = () => {
  const { session, organizadores, crearJornada, listo } = useV3();
  const navigate = useNavigate();
  const org = organizadores.find((o) => o.id === session.organizadorId);

  const [form, setForm] = useState<NuevaJornada>({
    torneo: 'Ciao Futsal',
    organizador: org?.nombre ?? '',
    organizadorContacto: org?.whatsapp ?? '',
    organizadorId: session.organizadorId,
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
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');

  if (!listo)
    return (
      <V3Shell rol="organizador">
        <div className="v3-card">Cargando…</div>
      </V3Shell>
    );
  if (session.rol !== 'organizador' || !session.organizadorId) return <Navigate to="/" replace />;

  const cambiar = <K extends keyof NuevaJornada>(campo: K, valor: NuevaJornada[K]) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  };

  const guardar = async () => {
    setProblema('');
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
        torneo: form.torneo.trim() || org?.nombre || 'Torneo',
        organizador: org?.nombre || form.organizador.trim(),
        organizadorContacto: form.organizadorContacto.trim() || org?.whatsapp || '',
        organizadorId: session.organizadorId,
        cancha: form.cancha.trim(),
        zona: form.zona.trim(),
        observaciones: form.observaciones.trim(),
      });
      navigate(`/j/${jornada.codigo}`);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos crear la jornada.');
    } finally {
      setGuardando(false);
    }
  };

  const total = form.honorarioArbitro + form.comisionFechaLisa;

  return (
    <V3Shell rol="organizador">
      <Link to="/organizador" className="v3-link">
        ← Volver
      </Link>
      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">Nueva jornada</h1>
          <p className="v3-card-sub">Cargá los datos de la fecha. Se genera un código para seguirla y compartirla.</p>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}

      <div className="v3-split">
        <form
          className="v3-card"
          onSubmit={(e) => {
            e.preventDefault();
            void guardar();
          }}
        >
          <h2 className="v3-card-title">Datos de la jornada</h2>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Torneo / nombre</span>
              <input
                value={form.torneo}
                onChange={(e) => cambiar('torneo', e.target.value)}
                placeholder="Ej: Ciao Futsal"
                list="torneos-list"
              />
              <datalist id="torneos-list">
                {TORNEOS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
            <label className="v3-field">
              <span>Contacto</span>
              <input
                value={form.organizadorContacto}
                onChange={(e) => cambiar('organizadorContacto', e.target.value)}
                placeholder="WhatsApp o email"
              />
            </label>
            <label className="v3-field">
              <span>Fecha</span>
              <input type="date" value={form.fecha} onChange={(e) => cambiar('fecha', e.target.value)} />
            </label>
            <label className="v3-field">
              <span>Hora de inicio</span>
              <input type="time" value={form.hora} onChange={(e) => cambiar('hora', e.target.value)} />
            </label>
            <label className="v3-field">
              <span>Zona</span>
              <input
                value={form.zona}
                onChange={(e) => cambiar('zona', e.target.value)}
                placeholder="CABA / Zona / Barrio"
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Cancha / lugar *</span>
              <input
                value={form.cancha}
                onChange={(e) => cambiar('cancha', e.target.value)}
                placeholder="Ej: Ciao Futsal, Cancha 2"
              />
            </label>
            <label className="v3-field">
              <span>Modalidad</span>
              <select value={form.modalidad} onChange={(e) => cambiar('modalidad', e.target.value)}>
                {MODALIDADES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="v3-field">
              <span>Categoría</span>
              <select value={form.categoria} onChange={(e) => cambiar('categoria', e.target.value)}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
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
                onChange={(e) => cambiar('cantidadPartidos', Number(e.target.value))}
              />
            </label>
            <label className="v3-field">
              <span>Duración por partido (min)</span>
              <input
                type="number"
                min={10}
                max={180}
                value={form.duracionMin}
                onChange={(e) => cambiar('duracionMin', Number(e.target.value))}
              />
            </label>
            <label className="v3-field">
              <span>Honorario del árbitro</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.honorarioArbitro}
                onChange={(e) => cambiar('honorarioArbitro', Number(e.target.value))}
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Observaciones</span>
              <textarea
                value={form.observaciones}
                onChange={(e) => cambiar('observaciones', e.target.value)}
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
            Al publicar se genera un código (FL-XXXXX) para seguir la jornada y calificar al árbitro al finalizar.
          </p>
        </aside>
      </div>
    </V3Shell>
  );
};

export default OrganizadorNueva;
