import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import V3Shell from '../../components/v3/V3Shell';
import { Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { CATEGORIAS, DIAS, MODALIDADES, NOMBRES_ESTADO_ARBITRO, ZONAS } from '../../lib/v3/types';

const FRANJAS_DIA = ['Mañanas', 'Tardes', 'Noches'];
const OPCIONES_DISPONIBILIDAD = [
  ...DIAS.flatMap((dia) => FRANJAS_DIA.map((franja) => `${dia} ${franja}`)),
  'Fines de semana',
];

interface FormPerfil {
  nombre: string;
  apellido: string;
  whatsapp: string;
  email: string;
  dni: string;
  clave: string;
  zona: string;
  zonasCobertura: string[];
  modalidades: string[];
  categorias: string[];
  experiencia: number;
  bio: string;
  disponibilidad: string[];
  tarifa: string;
  fotoUrl: string;
}

const ArbitroPerfil: React.FC = () => {
  const { session, arbitros, crearArbitro, actualizarArbitro, listo } = useV3();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const esNuevo = params.get('nuevo') === '1';
  const arbitro = arbitros.find((item) => item.id === session.arbitroId);
  const rolShell = esNuevo && session.rol !== 'arbitro' ? 'publico' : 'arbitro';

  const [form, setForm] = useState<FormPerfil>(() => ({
    nombre: arbitro?.nombre ?? '',
    apellido: arbitro?.apellido ?? '',
    whatsapp: arbitro?.whatsapp ?? '',
    email: arbitro?.email ?? '',
    dni: arbitro?.dni ?? '',
    clave: '',
    zona: arbitro?.zona ?? 'CABA',
    zonasCobertura: arbitro?.zonasCobertura ?? [],
    modalidades: arbitro?.modalidades ?? [],
    categorias: arbitro?.categorias ?? [],
    experiencia: arbitro?.experiencia ?? 0,
    bio: arbitro?.bio ?? '',
    disponibilidad: arbitro?.disponibilidad ?? [],
    tarifa: arbitro?.tarifa ? String(arbitro.tarifa) : '',
    fotoUrl: arbitro?.fotoUrl ?? '',
  }));
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');

  if (!listo) {
    return (
      <V3Shell rol={rolShell}>
        <div className="v3-card">Cargando perfil…</div>
      </V3Shell>
    );
  }
  if (!esNuevo && (session.rol !== 'arbitro' || !arbitro)) return <Navigate to="/" replace />;

  const cambiar = <K extends keyof FormPerfil>(campo: K, valor: FormPerfil[K]) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  };

  const alternar = (campo: 'zonasCobertura' | 'modalidades' | 'categorias' | 'disponibilidad', valor: string) => {
    setForm((actual) => {
      const valores = actual[campo];
      const siguientes = valores.includes(valor) ? valores.filter((item) => item !== valor) : [...valores, valor];
      return { ...actual, [campo]: siguientes };
    });
  };

  const guardar = async () => {
    setProblema('');
    setAviso('');
    if (!form.nombre.trim() || !form.apellido.trim()) {
      setProblema('Completá nombre y apellido.');
      return;
    }
    if (!form.email.trim()) {
      setProblema('El email es obligatorio (lo vas a usar para iniciar sesión).');
      return;
    }
    if (!form.dni.trim()) {
      setProblema('El DNI es obligatorio.');
      return;
    }
    if (esNuevo && form.clave.trim().length < 6) {
      setProblema('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!form.zona) {
      setProblema('Elegí tu zona base.');
      return;
    }
    if (!form.modalidades.length) {
      setProblema('Elegí al menos una modalidad.');
      return;
    }

    const datos = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      whatsapp: form.whatsapp.trim(),
      email: form.email.trim(),
      dni: form.dni.trim(),
      zona: form.zona,
      zonasCobertura: form.zonasCobertura.length ? form.zonasCobertura : [form.zona],
      modalidades: form.modalidades,
      categorias: form.categorias,
      experiencia: Number(form.experiencia) || 0,
      bio: form.bio.trim(),
      disponibilidad: form.disponibilidad,
      tarifa: form.tarifa ? Number(form.tarifa) : null,
      fotoUrl: form.fotoUrl,
    };

    setGuardando(true);
    try {
      if (esNuevo || !arbitro) {
        await crearArbitro({ ...datos, clave: form.clave, estado: 'pendiente' });
        navigate('/arbitro');
      } else {
        const patch: Partial<typeof datos & { clave: string }> = { ...datos };
        if (form.clave.trim()) patch.clave = form.clave;
        await actualizarArbitro(arbitro.id, patch);
        setAviso('Perfil actualizado.');
      }
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos guardar el perfil.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <V3Shell rol={rolShell}>
      <Link to={esNuevo ? '/login' : '/arbitro'} className="v3-link">
        ← {esNuevo ? 'Volver al inicio de sesión' : 'Volver a mis jornadas'}
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">{esNuevo ? 'Crear mi perfil de árbitro' : 'Mi perfil'}</h1>
          <p className="v3-card-sub">
            {esNuevo
              ? 'Creá tu perfil con tus datos y una contraseña. Queda pendiente de validación por un administrador; mientras tanto podés ver la plataforma.'
              : 'Mantené actualizados tus datos, zona y disponibilidad.'}
          </p>
        </div>
        {arbitro ? (
          <Pill tono={arbitro.estado === 'aprobado' ? 'ok' : 'wait'}>{NOMBRES_ESTADO_ARBITRO[arbitro.estado]}</Pill>
        ) : null}
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <form
        className="v3-stack"
        onSubmit={(evento) => {
          evento.preventDefault();
          void guardar();
        }}
      >
        <section className="v3-card">
          <h2 className="v3-card-title">Cuenta y contacto</h2>
          <p className="v3-card-sub">El email y la contraseña son para iniciar sesión.</p>
          <div className="v3-mt">
            <FotoPicker
              valor={form.fotoUrl}
              nombre={form.nombre}
              apellido={form.apellido}
              onChange={(fotoUrl) => cambiar('fotoUrl', fotoUrl)}
            />
          </div>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Nombre *</span>
              <input value={form.nombre} onChange={(evento) => cambiar('nombre', evento.target.value)} />
            </label>
            <label className="v3-field">
              <span>Apellido *</span>
              <input value={form.apellido} onChange={(evento) => cambiar('apellido', evento.target.value)} />
            </label>
            <label className="v3-field">
              <span>Email (usuario) *</span>
              <input
                type="email"
                value={form.email}
                onChange={(evento) => cambiar('email', evento.target.value)}
                autoComplete="email"
              />
            </label>
            <label className="v3-field">
              <span>DNI *</span>
              <input
                value={form.dni}
                onChange={(evento) => cambiar('dni', evento.target.value)}
                placeholder="Sin puntos"
                inputMode="numeric"
              />
            </label>
            <label className="v3-field">
              <span>{esNuevo ? 'Contraseña *' : 'Nueva contraseña (opcional)'}</span>
              <input
                type="password"
                value={form.clave}
                onChange={(evento) => cambiar('clave', evento.target.value)}
                placeholder={esNuevo ? 'Mínimo 6 caracteres' : 'Dejar vacío para no cambiar'}
                autoComplete={esNuevo ? 'new-password' : 'new-password'}
              />
            </label>
            <label className="v3-field">
              <span>WhatsApp</span>
              <input
                value={form.whatsapp}
                onChange={(evento) => cambiar('whatsapp', evento.target.value)}
                placeholder="+54 9 11 ..."
              />
            </label>
          </div>
        </section>

        <section className="v3-card">
          <h2 className="v3-card-title">Dónde arbitrás</h2>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Zona base *</span>
              <select value={form.zona} onChange={(evento) => cambiar('zona', evento.target.value)}>
                {ZONAS.map((zona) => (
                  <option key={zona} value={zona}>
                    {zona}
                  </option>
                ))}
              </select>
            </label>
            <label className="v3-field">
              <span>Años de experiencia</span>
              <input
                type="number"
                min={0}
                max={60}
                value={form.experiencia}
                onChange={(evento) => cambiar('experiencia', Number(evento.target.value))}
              />
            </label>
          </div>

          <div className="v3-field v3-mt">
            <span>Zonas de cobertura</span>
            <div className="v3-check-group">
              <label className={form.zonasCobertura.length === ZONAS.length ? 'v3-check is-on' : 'v3-check'}>
                <input
                  type="checkbox"
                  checked={form.zonasCobertura.length === ZONAS.length}
                  onChange={() =>
                    cambiar('zonasCobertura', form.zonasCobertura.length === ZONAS.length ? [] : [...ZONAS])
                  }
                />
                Todas
              </label>
              {ZONAS.map((zona) => (
                <label key={zona} className={form.zonasCobertura.includes(zona) ? 'v3-check is-on' : 'v3-check'}>
                  <input
                    type="checkbox"
                    checked={form.zonasCobertura.includes(zona)}
                    onChange={() => alternar('zonasCobertura', zona)}
                  />
                  {zona}
                </label>
              ))}
            </div>
          </div>

          <div className="v3-field v3-mt">
            <span>Modalidades / tipos de cancha *</span>
            <div className="v3-check-group">
              <label className={form.modalidades.length === MODALIDADES.length ? 'v3-check is-on' : 'v3-check'}>
                <input
                  type="checkbox"
                  checked={form.modalidades.length === MODALIDADES.length}
                  onChange={() =>
                    cambiar('modalidades', form.modalidades.length === MODALIDADES.length ? [] : [...MODALIDADES])
                  }
                />
                Todas
              </label>
              {MODALIDADES.map((modalidad) => (
                <label key={modalidad} className={form.modalidades.includes(modalidad) ? 'v3-check is-on' : 'v3-check'}>
                  <input
                    type="checkbox"
                    checked={form.modalidades.includes(modalidad)}
                    onChange={() => alternar('modalidades', modalidad)}
                  />
                  {modalidad}
                </label>
              ))}
            </div>
          </div>

          <div className="v3-field v3-mt">
            <span>Categorías</span>
            <div className="v3-check-group">
              <label className={form.categorias.length === CATEGORIAS.length ? 'v3-check is-on' : 'v3-check'}>
                <input
                  type="checkbox"
                  checked={form.categorias.length === CATEGORIAS.length}
                  onChange={() =>
                    cambiar('categorias', form.categorias.length === CATEGORIAS.length ? [] : [...CATEGORIAS])
                  }
                />
                Todas
              </label>
              {CATEGORIAS.map((categoria) => (
                <label key={categoria} className={form.categorias.includes(categoria) ? 'v3-check is-on' : 'v3-check'}>
                  <input
                    type="checkbox"
                    checked={form.categorias.includes(categoria)}
                    onChange={() => alternar('categorias', categoria)}
                  />
                  {categoria}
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="v3-card">
          <h2 className="v3-card-title">Disponibilidad</h2>
          <p className="v3-card-sub">Marcá las franjas en las que podés recibir propuestas.</p>
          <div className="v3-check-group v3-mt">
            <label
              className={form.disponibilidad.length === OPCIONES_DISPONIBILIDAD.length ? 'v3-check is-on' : 'v3-check'}
            >
              <input
                type="checkbox"
                checked={form.disponibilidad.length === OPCIONES_DISPONIBILIDAD.length}
                onChange={() =>
                  cambiar(
                    'disponibilidad',
                    form.disponibilidad.length === OPCIONES_DISPONIBILIDAD.length ? [] : [...OPCIONES_DISPONIBILIDAD],
                  )
                }
              />
              Todas
            </label>
            {OPCIONES_DISPONIBILIDAD.map((opcion) => (
              <label key={opcion} className={form.disponibilidad.includes(opcion) ? 'v3-check is-on' : 'v3-check'}>
                <input
                  type="checkbox"
                  checked={form.disponibilidad.includes(opcion)}
                  onChange={() => alternar('disponibilidad', opcion)}
                />
                {opcion}
              </label>
            ))}
          </div>
        </section>

        <section className="v3-card">
          <h2 className="v3-card-title">Presentación</h2>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Tarifa de referencia (opcional)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.tarifa}
                onChange={(evento) => cambiar('tarifa', evento.target.value)}
                placeholder="30000"
              />
            </label>
            <label className="v3-field v3-field--ancho">
              <span>Bio</span>
              <textarea
                value={form.bio}
                onChange={(evento) => cambiar('bio', evento.target.value)}
                placeholder="Contá tu experiencia, ligas y disponibilidad."
              />
            </label>
          </div>
        </section>

        <div className="v3-copy">
          <button type="submit" className="v3-btn v3-btn--primary" disabled={guardando}>
            {guardando ? 'Guardando…' : esNuevo ? 'Crear mi perfil' : 'Guardar cambios'}
          </button>
          {!esNuevo ? (
            <Link to="/arbitro" className="v3-btn v3-btn--ghost">
              Volver
            </Link>
          ) : null}
        </div>
      </form>
    </V3Shell>
  );
};

export default ArbitroPerfil;
