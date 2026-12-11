import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import AppShell, { EstadoPill } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { formatearDinero, formatearFecha, TORNEOS_DEMO } from '../lib/seed';

const MODALIDADES = ['Fútbol 5', 'Fútbol 6', 'Fútbol 7', 'Fútbol 8', 'Fútbol 9', 'Fútbol 11'];
const CATEGORIAS = ['Mayores', 'Sub-20', 'Sub-18', 'Sub-16', 'Sub-14', 'Femenino', 'Mixto'];

function fechaPorDefecto(): string {
  const d = new Date();
  d.setDate(d.getDate() + 5);
  return d.toISOString().slice(0, 10);
}

const Organizador: React.FC = () => {
  const { session, partidos, postulaciones, asignaciones, entrarComoOrganizador, publicarPartido, listo } = useApp();

  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [form, setForm] = useState({
    torneo: TORNEOS_DEMO[0],
    categoria: CATEGORIAS[0],
    modalidad: MODALIDADES[3],
    fecha: fechaPorDefecto(),
    hora: '20:00',
    cancha: '',
    zona: '',
    honorario: '30000',
    notas: '',
  });

  useEffect(() => {
    if (listo && session.rol !== 'organizador') entrarComoOrganizador();
  }, [listo, session.rol, entrarComoOrganizador]);

  const misPartidos = useMemo(
    () => partidos.filter((p) => p.organizador === session.organizador),
    [partidos, session.organizador],
  );

  const pendientes = postulaciones.filter(
    (p) => p.estado === 'pendiente' && misPartidos.some((partido) => partido.id === p.partidoId),
  ).length;

  const confirmados = misPartidos.filter((p) => p.estado === 'confirmado').length;

  const publicar = async (event: React.FormEvent) => {
    event.preventDefault();
    setGuardando(true);
    setProblema('');
    try {
      await publicarPartido({
        torneo: form.torneo,
        categoria: form.categoria,
        modalidad: form.modalidad,
        fecha: form.fecha,
        hora: form.hora,
        cancha: form.cancha || 'Cancha a confirmar',
        zona: form.zona || 'CABA',
        honorario: Number(form.honorario) || 0,
        notas: form.notas,
      });
      setAbierto(false);
      setForm((f) => ({ ...f, cancha: '', zona: '', notas: '' }));
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos publicar el partido.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <AppShell roleLabel="Organizador" roleTone="organizador">
      <section className="dash-head">
        <div>
          <p className="fl-eyebrow">Panel del organizador</p>
          <h1 className="dash-title">Tus próximas fechas</h1>
          <p className="fl-lead">
            {session.organizador} · publicá un partido y elegí entre los árbitros que se postulan.
          </p>
        </div>
        <button type="button" className="fl-btn fl-btn--primary" onClick={() => setAbierto((v) => !v)}>
          {abierto ? 'Cerrar formulario' : '+ Publicar partido'}
        </button>
      </section>

      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-value">{misPartidos.length}</span>
          <span className="stat-label">{misPartidos.length === 1 ? 'partido publicado' : 'partidos publicados'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pendientes}</span>
          <span className="stat-label">
            {pendientes === 1 ? 'postulación por revisar' : 'postulaciones por revisar'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{confirmados}</span>
          <span className="stat-label">{confirmados === 1 ? 'fecha confirmada' : 'fechas confirmadas'}</span>
        </div>
      </div>

      {abierto && (
        <form className="panel publicar" onSubmit={publicar}>
          <div className="panel-head">
            <h2>Publicar un partido</h2>
            <p>Los árbitros de la red lo ven al instante y se pueden postular.</p>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>Torneo</span>
              <select value={form.torneo} onChange={(e) => setForm({ ...form, torneo: e.target.value })}>
                {TORNEOS_DEMO.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Categoría</span>
              <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {CATEGORIAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Modalidad</span>
              <select value={form.modalidad} onChange={(e) => setForm({ ...form, modalidad: e.target.value })}>
                {MODALIDADES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Fecha</span>
              <input
                type="date"
                required
                value={form.fecha}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Hora</span>
              <input
                type="time"
                required
                value={form.hora}
                onChange={(e) => setForm({ ...form, hora: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Honorario (ARS)</span>
              <input
                type="number"
                min="0"
                step="500"
                required
                value={form.honorario}
                onChange={(e) => setForm({ ...form, honorario: e.target.value })}
              />
            </label>
            <label className="field field--wide">
              <span>Cancha</span>
              <input
                type="text"
                required
                placeholder="Ej.: Complejo El Potrero — Cancha 2"
                value={form.cancha}
                onChange={(e) => setForm({ ...form, cancha: e.target.value })}
              />
            </label>
            <label className="field field--wide">
              <span>Zona</span>
              <input
                type="text"
                required
                placeholder="Ej.: Villa Urquiza, CABA"
                value={form.zona}
                onChange={(e) => setForm({ ...form, zona: e.target.value })}
              />
            </label>
            <label className="field field--wide">
              <span>Notas para el árbitro (opcional)</span>
              <textarea
                rows={2}
                placeholder="Indicaciones de llegada, estacionamiento, reglas del torneo…"
                value={form.notas}
                onChange={(e) => setForm({ ...form, notas: e.target.value })}
              />
            </label>
          </div>
          {problema && <p className="form-error">{problema}</p>}
          <button type="submit" className="fl-btn fl-btn--primary fl-btn--block" disabled={guardando}>
            {guardando ? 'Publicando…' : 'Publicar y buscar árbitro'}
          </button>
        </form>
      )}

      <section className="dash-section">
        <div className="section-head">
          <h2>Partidos</h2>
          <Link to="/arbitro" className="app-switch">
            Ver como árbitro →
          </Link>
        </div>

        <div className="match-list">
          {misPartidos.map((partido) => {
            const postulantes = postulaciones.filter((p) => p.partidoId === partido.id && p.estado !== 'descartado');
            const asignacion = asignaciones.find((a) => a.partidoId === partido.id);
            const elegido = asignacion ? postulaciones.find((p) => p.arbitroId === asignacion.arbitroId) : null;
            return (
              <Link key={partido.id} to={`/organizador/partido/${partido.id}`} className="match-card">
                <div className="match-date">
                  <strong>{formatearFecha(partido.fecha)}</strong>
                  <span>{partido.hora} hs</span>
                </div>
                <div className="match-body">
                  <div className="match-title-row">
                    <h3>
                      {partido.torneo} · {partido.categoria}
                    </h3>
                    <EstadoPill estado={partido.estado} />
                  </div>
                  <p className="match-meta">
                    {partido.modalidad} · {partido.cancha} · {partido.zona}
                  </p>
                  <div className="match-foot">
                    <span>{formatearDinero(partido.honorario)}</span>
                    <span>
                      {asignacion?.estado === 'confirmada'
                        ? 'Árbitro confirmado'
                        : asignacion
                          ? 'Esperando confirmación'
                          : `${postulantes.length} postulante${postulantes.length === 1 ? '' : 's'}`}
                    </span>
                  </div>
                </div>
                {elegido && (
                  <span className="match-arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
};

export default Organizador;
