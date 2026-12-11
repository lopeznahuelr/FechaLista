import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useApp } from '../context/AppContext';

const MODALIDADES = ['Fútbol 5', 'Fútbol 6', 'Fútbol 7', 'Fútbol 8', 'Fútbol 9', 'Fútbol 11'];
const ZONAS = ['CABA', 'Zona Norte', 'Zona Oeste', 'Zona Sur', 'La Plata', 'Costa'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const FRANJAS = ['Mañanas', 'Tardes', 'Noches', 'Fines de semana'];

interface FormState {
  nombre: string;
  telefono: string;
  zona: string;
  experiencia: string;
  ligas: string;
  carnet: boolean;
  modalidades: string[];
  zonasCobertura: string[];
  dias: string[];
  franja: string;
  bio: string;
  acepta: boolean;
}

const PASOS = [
  { eyebrow: 'Paso 1 de 5', title: 'Tus datos' },
  { eyebrow: 'Paso 2 de 5', title: 'Tu experiencia' },
  { eyebrow: 'Paso 3 de 5', title: 'Qué y dónde arbitrás' },
  { eyebrow: 'Paso 4 de 5', title: 'Tu disponibilidad' },
  { eyebrow: 'Paso 5 de 5', title: 'Tu perfil' },
];

const Registro: React.FC = () => {
  const { registrarArbitro } = useApp();
  const navigate = useNavigate();
  const [paso, setPaso] = useState(0);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState<FormState>({
    nombre: '',
    telefono: '',
    zona: '',
    experiencia: '3',
    ligas: '',
    carnet: false,
    modalidades: [],
    zonasCobertura: [],
    dias: [],
    franja: 'Fines de semana',
    bio: '',
    acepta: false,
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const toggle = (key: 'modalidades' | 'zonasCobertura' | 'dias', value: string) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const validar = (): string => {
    if (paso === 0) {
      if (!form.nombre.trim()) return 'Contanos tu nombre.';
      if (!form.telefono.trim()) return 'Necesitamos un WhatsApp de contacto.';
      if (!form.zona) return 'Elegí tu zona base.';
    }
    if (paso === 1 && !form.experiencia) return 'Indicá tus años de experiencia.';
    if (paso === 2 && form.modalidades.length === 0) return 'Elegí al menos una modalidad.';
    if (paso === 3 && form.dias.length === 0) return 'Marcá al menos un día disponible.';
    if (paso === 4 && !form.acepta) return 'Tenés que aceptar la política de privacidad.';
    return '';
  };

  const continuar = async () => {
    const problema = validar();
    if (problema) {
      setError(problema);
      return;
    }
    setError('');
    if (paso < PASOS.length - 1) {
      setPaso((p) => p + 1);
      return;
    }
    setEnviando(true);
    try {
      await registrarArbitro({
        nombre: form.nombre.trim(),
        zona: form.zona,
        modalidades: form.modalidades,
        experiencia: Number(form.experiencia),
        telefono: form.telefono.trim(),
        bio:
          form.bio.trim() ||
          `Árbitro de FechaLista. Disponible ${form.dias.join(', ').toLowerCase()} · ${form.franja.toLowerCase()}.`,
      });
      navigate('/arbitro');
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No pudimos crear el perfil. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const actual = PASOS[paso];

  return (
    <IonPage>
      <IonContent fullscreen className="fl-page">
        <div className="app-shell">
          <header className="app-top">
            <Link to="/" className="app-logo" aria-label="FechaLista — inicio">
              <img src="/images/FechaListaLogo.png" alt="FechaLista" />
            </Link>
            <Link to="/ingresar" className="app-switch">
              Ya tengo perfil
            </Link>
          </header>

          <main className="app-main fl-container registro-main">
            <div className="wizard-head">
              <p className="fl-eyebrow">{actual.eyebrow}</p>
              <h1 className="dash-title">{actual.title}</h1>
              <div className="wizard-progress" aria-hidden="true">
                {PASOS.map((p, index) => (
                  <span key={p.title} className={index <= paso ? 'is-done' : ''} />
                ))}
              </div>
            </div>

            <div className="panel wizard-panel">
              {paso === 0 && (
                <div className="form-grid">
                  <label className="field field--wide">
                    <span>Nombre y apellido</span>
                    <input
                      type="text"
                      autoFocus
                      placeholder="Ej.: Nicolás Ferrer"
                      value={form.nombre}
                      onChange={(e) => set('nombre', e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>WhatsApp</span>
                    <input
                      type="tel"
                      placeholder="+54 9 11 …"
                      value={form.telefono}
                      onChange={(e) => set('telefono', e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Zona base</span>
                    <select value={form.zona} onChange={(e) => set('zona', e.target.value)}>
                      <option value="">Elegí una zona</option>
                      {ZONAS.map((zona) => (
                        <option key={zona}>{zona}</option>
                      ))}
                    </select>
                  </label>
                  <p className="privacy-note field--wide">
                    🔒 Tu WhatsApp y tus datos personales no se muestran en el perfil público.
                  </p>
                </div>
              )}

              {paso === 1 && (
                <div className="form-grid">
                  <label className="field">
                    <span>Años arbitrando</span>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.experiencia}
                      onChange={(e) => set('experiencia', e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>¿Tenés carnet / certificación?</span>
                    <select value={form.carnet ? 'si' : 'no'} onChange={(e) => set('carnet', e.target.value === 'si')}>
                      <option value="si">Sí</option>
                      <option value="no">No</option>
                    </select>
                  </label>
                  <label className="field field--wide">
                    <span>Torneos o ligas donde dirigiste</span>
                    <textarea
                      rows={3}
                      placeholder="Ej.: Liga Castrol, torneos de Vicente López, futsal de Palermo…"
                      value={form.ligas}
                      onChange={(e) => set('ligas', e.target.value)}
                    />
                  </label>
                </div>
              )}

              {paso === 2 && (
                <div className="wizard-block">
                  <p className="field-label">Modalidades</p>
                  <div className="chip-row">
                    {MODALIDADES.map((modalidad) => (
                      <button
                        key={modalidad}
                        type="button"
                        className={`chip ${form.modalidades.includes(modalidad) ? 'is-on' : ''}`}
                        onClick={() => toggle('modalidades', modalidad)}
                      >
                        {modalidad}
                      </button>
                    ))}
                  </div>
                  <p className="field-label">Zonas donde podés arbitrar</p>
                  <div className="chip-row">
                    {ZONAS.map((zona) => (
                      <button
                        key={zona}
                        type="button"
                        className={`chip ${form.zonasCobertura.includes(zona) ? 'is-on' : ''}`}
                        onClick={() => toggle('zonasCobertura', zona)}
                      >
                        {zona}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {paso === 3 && (
                <div className="wizard-block">
                  <p className="field-label">Días disponibles</p>
                  <div className="chip-row">
                    {DIAS.map((dia) => (
                      <button
                        key={dia}
                        type="button"
                        className={`chip ${form.dias.includes(dia) ? 'is-on' : ''}`}
                        onClick={() => toggle('dias', dia)}
                      >
                        {dia}
                      </button>
                    ))}
                  </div>
                  <p className="field-label">Franja preferida</p>
                  <div className="chip-row">
                    {FRANJAS.map((franja) => (
                      <button
                        key={franja}
                        type="button"
                        className={`chip ${form.franja === franja ? 'is-on' : ''}`}
                        onClick={() => set('franja', franja)}
                      >
                        {franja}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {paso === 4 && (
                <div className="form-grid">
                  <label className="field field--wide">
                    <span>Bio corta (opcional)</span>
                    <textarea
                      rows={3}
                      placeholder="Contá en dos líneas cómo trabajás."
                      value={form.bio}
                      onChange={(e) => set('bio', e.target.value)}
                    />
                  </label>
                  <div className="resumen field--wide">
                    <p>
                      <strong>{form.nombre || 'Tu perfil'}</strong>
                    </p>
                    <p>
                      {form.zona || 'Zona'} · {form.experiencia} años ·{' '}
                      {form.modalidades.join(', ') || 'Sin modalidades'}
                    </p>
                    <p>
                      {form.dias.join(', ') || 'Sin días'} · {form.franja}
                    </p>
                  </div>
                  <label className="check field--wide">
                    <input type="checkbox" checked={form.acepta} onChange={(e) => set('acepta', e.target.checked)} />
                    <span>
                      Acepto la política de privacidad y que FechaLista use mis datos de contacto solo para coordinar
                      partidos.
                    </span>
                  </label>
                </div>
              )}

              {error && <p className="form-error">{error}</p>}

              <div className="wizard-actions">
                {paso > 0 && (
                  <button
                    type="button"
                    className="fl-btn fl-btn--ghost"
                    onClick={() => {
                      setError('');
                      setPaso((p) => p - 1);
                    }}
                  >
                    Volver
                  </button>
                )}
                <button
                  type="button"
                  className="fl-btn fl-btn--primary"
                  onClick={() => void continuar()}
                  disabled={enviando}
                >
                  {enviando ? 'Creando perfil…' : paso === PASOS.length - 1 ? 'Crear mi perfil' : 'Continuar'}
                </button>
              </div>
            </div>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Registro;
