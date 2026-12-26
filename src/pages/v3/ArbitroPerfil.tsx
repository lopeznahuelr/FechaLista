import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import FotoPicker from '../../components/v3/FotoPicker';
import V3Shell from '../../components/v3/V3Shell';
import { Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import {
  CATEGORIAS,
  DIAS,
  HACE_CUANTO_ARBITRA,
  MAX_BIO_ARBITRO,
  MODALIDADES,
  MOVILIDADES_ARBITRO,
  NOMBRES_ESTADO_ARBITRO,
  PARTIDOS_POR_MES,
  TITULOS_ARBITRO,
  ZONAS,
  esMayorDeEdad,
} from '../../lib/v3/types';

const FRANJAS_DIA = ['Mañanas', 'Tardes', 'Noches'];
const OPCIONES_DISPONIBILIDAD = [
  ...DIAS.flatMap((dia) => FRANJAS_DIA.map((franja) => `${dia} ${franja}`)),
  'Fines de semana',
];

const PASOS_REGISTRO = [
  { titulo: 'Tus datos', subtitulo: 'Necesitamos estos datos para identificarte y poder contactarte.' },
  {
    titulo: 'Tu experiencia',
    subtitulo: 'Contanos desde cuándo arbitrás y cómo te manejás. Los campos sin asterisco son opcionales.',
  },
  { titulo: 'Qué y dónde arbitrás', subtitulo: 'Decinos qué partidos arbitrás y en qué zonas podés trabajar.' },
  { titulo: 'Tu disponibilidad', subtitulo: 'Marcá las franjas en las que podés recibir propuestas.' },
  {
    titulo: 'Tu perfil',
    subtitulo: 'Completá tu perfil para que organizadores y equipos te conozcan mejor.',
  },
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
  fechaNacimiento: string;
  haceCuantoArbitra: string;
  tituloArbitro: string;
  torneosTrabajados: string;
  partidosPorMes: string;
  movilidad: string;
  bio: string;
  disponibilidad: string[];
  tarifa: string;
  fotoUrl: string;
}

const ArbitroPerfil: React.FC = () => {
  const { session, arbitros, categorias: categoriasCatalogo, crearArbitro, actualizarArbitro, listo } = useV3();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const esNuevo = params.get('nuevo') === '1';
  const opcionesCategorias = categoriasCatalogo.length ? categoriasCatalogo.map((item) => item.nombre) : CATEGORIAS;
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
    fechaNacimiento: arbitro?.fechaNacimiento ?? '',
    haceCuantoArbitra: arbitro?.haceCuantoArbitra ?? '',
    tituloArbitro: arbitro?.tituloArbitro ?? '',
    torneosTrabajados: arbitro?.torneosTrabajados ?? '',
    partidosPorMes: arbitro?.partidosPorMes ?? '',
    movilidad: arbitro?.movilidad ?? '',
    bio: arbitro?.bio ?? '',
    disponibilidad: arbitro?.disponibilidad ?? [],
    tarifa: arbitro?.tarifa ? String(arbitro.tarifa) : '',
    fotoUrl: arbitro?.fotoUrl ?? '',
  }));
  const [paso, setPaso] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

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

  const validarPaso = (indice: number): string | null => {
    if (indice === 0) {
      if (!form.nombre.trim() || !form.apellido.trim()) return 'Completá nombre y apellido.';
      if (!form.email.trim()) return 'El email es obligatorio (lo vas a usar para iniciar sesión).';
      if (!form.dni.trim()) return 'El DNI es obligatorio.';
      if (!form.fechaNacimiento.trim()) return 'La fecha de nacimiento es obligatoria.';
      if (!esMayorDeEdad(form.fechaNacimiento)) {
        return 'Tenés que ser mayor de 18 años para registrarte como árbitro.';
      }
      if (esNuevo && form.clave.trim().length < 6) {
        return 'La contraseña debe tener al menos 6 caracteres.';
      }
    }
    if (indice === 2) {
      if (!form.zona) return 'Elegí tu zona base.';
      if (!form.modalidades.length) return 'Elegí al menos una modalidad.';
      if (!form.movilidad) return 'Indicá cómo te movés normalmente.';
    }
    if (indice === PASOS_REGISTRO.length - 1) {
      if (form.bio.trim().length > MAX_BIO_ARBITRO) {
        return 'La biografía no puede superar los 500 caracteres.';
      }
      if (esNuevo && !aceptaTerminos) {
        return 'Tenés que aceptar los términos y condiciones para crear tu cuenta.';
      }
    }
    return null;
  };

  const avanzar = () => {
    setProblema('');
    setAviso('');
    const error = validarPaso(paso);
    if (error) {
      setProblema(error);
      return;
    }
    setPaso((actual) => Math.min(actual + 1, PASOS_REGISTRO.length - 1));
  };

  const retroceder = () => {
    setProblema('');
    setAviso('');
    setPaso((actual) => Math.max(actual - 1, 0));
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
    if (!form.fechaNacimiento.trim()) {
      setProblema('La fecha de nacimiento es obligatoria.');
      return;
    }
    if (!esMayorDeEdad(form.fechaNacimiento)) {
      setProblema('Tenés que ser mayor de 18 años para registrarte como árbitro.');
      return;
    }
    if (!form.movilidad) {
      setProblema('Indicá cómo te movés normalmente.');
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
    if (form.bio.trim().length > MAX_BIO_ARBITRO) {
      setProblema('La biografía no puede superar los 500 caracteres.');
      return;
    }
    if (esNuevo && !aceptaTerminos) {
      setProblema('Tenés que aceptar los términos y condiciones para crear tu cuenta.');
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
      fechaNacimiento: form.fechaNacimiento,
      haceCuantoArbitra: form.haceCuantoArbitra,
      tituloArbitro: form.tituloArbitro,
      torneosTrabajados: form.torneosTrabajados.trim(),
      partidosPorMes: form.partidosPorMes,
      movilidad: form.movilidad,
      bio: form.bio.trim(),
      disponibilidad: form.disponibilidad,
      tarifa: form.tarifa ? Number(form.tarifa) : null,
      fotoUrl: form.fotoUrl,
    };

    setGuardando(true);
    try {
      if (esNuevo || !arbitro) {
        await crearArbitro({ ...datos, clave: form.clave, estado: 'pendiente' });
        navigate('/arbitro/disponibles');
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

  const mostrarPaso = (indice: number) => !esNuevo || paso === indice;
  const esUltimoPaso = paso === PASOS_REGISTRO.length - 1;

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

      {esNuevo ? (
        <>
          <ol className="v3-steps" aria-label="Pasos del registro">
            {PASOS_REGISTRO.map((item, indice) => (
              <li
                key={item.titulo}
                className={['v3-step', indice === paso ? 'is-active' : '', indice < paso ? 'is-done' : '']
                  .filter(Boolean)
                  .join(' ')}
                aria-current={indice === paso ? 'step' : undefined}
              >
                <span className="v3-step-num">{indice < paso ? '✓' : indice + 1}</span>
                <span className="v3-step-label">{item.titulo}</span>
              </li>
            ))}
          </ol>
          <div className="v3-alert v3-alert--info v3-step-info">
            <strong>
              Paso {paso + 1} de {PASOS_REGISTRO.length} — {PASOS_REGISTRO[paso].titulo}
            </strong>
            <p>{PASOS_REGISTRO[paso].subtitulo}</p>
          </div>
        </>
      ) : null}

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <form
        className="v3-stack"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (esNuevo && !esUltimoPaso) {
            avanzar();
            return;
          }
          void guardar();
        }}
      >
        {mostrarPaso(0) ? (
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
                <span>Fecha de nacimiento *</span>
                <input
                  type="date"
                  value={form.fechaNacimiento}
                  onChange={(evento) => cambiar('fechaNacimiento', evento.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                />
              </label>
              <label className="v3-field">
                <span>{esNuevo ? 'Contraseña *' : 'Nueva contraseña (opcional)'}</span>
                <input
                  type="password"
                  value={form.clave}
                  onChange={(evento) => cambiar('clave', evento.target.value)}
                  placeholder={esNuevo ? 'Mínimo 6 caracteres' : 'Dejar vacío para no cambiar'}
                  autoComplete="new-password"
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
        ) : null}

        {mostrarPaso(1) ? (
          <section className="v3-card">
            <h2 className="v3-card-title">Tu experiencia como árbitro</h2>
            <p className="v3-card-sub">
              Contanos desde cuándo arbitrás y cómo te manejás. Los campos sin asterisco son opcionales.
            </p>
            <div className="v3-form v3-mt">
              <label className="v3-field">
                <span>¿Hace cuánto arbitrás?</span>
                <select
                  value={form.haceCuantoArbitra}
                  onChange={(evento) => cambiar('haceCuantoArbitra', evento.target.value)}
                >
                  <option value="">Elegí una opción</option>
                  {HACE_CUANTO_ARBITRA.map((opcion) => (
                    <option key={opcion} value={opcion}>
                      {opcion}
                    </option>
                  ))}
                </select>
              </label>
              <label className="v3-field">
                <span>Partidos aproximados por mes</span>
                <select
                  value={form.partidosPorMes}
                  onChange={(evento) => cambiar('partidosPorMes', evento.target.value)}
                >
                  <option value="">Elegí una opción</option>
                  {PARTIDOS_POR_MES.map((opcion) => (
                    <option key={opcion} value={opcion}>
                      {opcion}
                    </option>
                  ))}
                </select>
              </label>
              <div className="v3-field v3-field--ancho">
                <span>¿Tenés título o certificación de árbitro?</span>
                <div className="v3-check-group">
                  {TITULOS_ARBITRO.map((opcion) => (
                    <label key={opcion} className={form.tituloArbitro === opcion ? 'v3-check is-on' : 'v3-check'}>
                      <input
                        type="radio"
                        name="tituloArbitro"
                        value={opcion}
                        checked={form.tituloArbitro === opcion}
                        onChange={() => cambiar('tituloArbitro', opcion)}
                      />
                      {opcion}
                    </label>
                  ))}
                </div>
              </div>
              <label className="v3-field v3-field--ancho">
                <span>¿Con qué torneos, ligas o competencias trabajaste?</span>
                <textarea
                  value={form.torneosTrabajados}
                  onChange={(evento) => cambiar('torneosTrabajados', evento.target.value)}
                  placeholder="Ej.: Liga Castrol, torneos de fútbol 5, etc."
                />
              </label>
            </div>
          </section>
        ) : null}

        {mostrarPaso(2) ? (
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
                <span>¿Cómo te movés normalmente? *</span>
                <select value={form.movilidad} onChange={(evento) => cambiar('movilidad', evento.target.value)}>
                  <option value="">Elegí una opción</option>
                  {MOVILIDADES_ARBITRO.map((opcion) => (
                    <option key={opcion} value={opcion}>
                      {opcion}
                    </option>
                  ))}
                </select>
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
                  <label
                    key={modalidad}
                    className={form.modalidades.includes(modalidad) ? 'v3-check is-on' : 'v3-check'}
                  >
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
                <label className={form.categorias.length === opcionesCategorias.length ? 'v3-check is-on' : 'v3-check'}>
                  <input
                    type="checkbox"
                    checked={form.categorias.length === opcionesCategorias.length}
                    onChange={() =>
                      cambiar(
                        'categorias',
                        form.categorias.length === opcionesCategorias.length ? [] : [...opcionesCategorias],
                      )
                    }
                  />
                  Todas
                </label>
                {opcionesCategorias.map((categoria) => (
                  <label
                    key={categoria}
                    className={form.categorias.includes(categoria) ? 'v3-check is-on' : 'v3-check'}
                  >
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
        ) : null}

        {mostrarPaso(3) ? (
          <section className="v3-card">
            <h2 className="v3-card-title">Disponibilidad</h2>
            <p className="v3-card-sub">Marcá las franjas en las que podés recibir propuestas.</p>
            <div className="v3-check-group v3-mt">
              <label
                className={
                  form.disponibilidad.length === OPCIONES_DISPONIBILIDAD.length ? 'v3-check is-on' : 'v3-check'
                }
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
        ) : null}

        {mostrarPaso(4) ? (
          <>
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
                    maxLength={MAX_BIO_ARBITRO}
                    aria-label="Bio"
                  />
                  <small className="v3-field-hint">
                    {form.bio.length}/{MAX_BIO_ARBITRO} caracteres
                  </small>
                </label>
              </div>
            </section>

            {esNuevo ? (
              <>
                <section className="v3-card">
                  <h2 className="v3-card-title">Revisá tus datos</h2>
                  <p className="v3-card-sub">Confirmá que todo esté correcto antes de crear tu perfil.</p>
                  <div className="v3-datos v3-mt">
                    <div className="v3-dato">
                      <span>Nombre y apellido</span>
                      <strong>{`${form.nombre} ${form.apellido}`.trim() || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato">
                      <span>Email</span>
                      <strong>{form.email || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato">
                      <span>DNI</span>
                      <strong>{form.dni || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato">
                      <span>Fecha de nacimiento</span>
                      <strong>{form.fechaNacimiento || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato">
                      <span>Zona base</span>
                      <strong>{form.zona || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato">
                      <span>Movilidad</span>
                      <strong>{form.movilidad || 'Sin completar'}</strong>
                    </div>
                    <div className="v3-dato v3-registro-dato--ancho">
                      <span>Modalidades</span>
                      <strong>{form.modalidades.join(' · ') || 'Sin cargar'}</strong>
                    </div>
                    <div className="v3-dato v3-registro-dato--ancho">
                      <span>Disponibilidad</span>
                      <strong>{form.disponibilidad.join(' · ') || 'Sin cargar'}</strong>
                    </div>
                  </div>
                </section>

                <div className="v3-terminos-acepto">
                  <label className="v3-check">
                    <input
                      type="checkbox"
                      checked={aceptaTerminos}
                      onChange={(evento) => setAceptaTerminos(evento.target.checked)}
                      aria-label="Acepto los términos y condiciones"
                    />
                    Acepto los
                  </label>
                  <Link to="/terminos" target="_blank" rel="noopener noreferrer" className="v3-link">
                    términos y condiciones
                  </Link>
                  <span className="v3-muted">*</span>
                </div>
              </>
            ) : null}
          </>
        ) : null}

        <div className="v3-copy">
          {esNuevo ? (
            <>
              {paso > 0 ? (
                <button type="button" className="v3-btn v3-btn--ghost" onClick={retroceder}>
                  ← Anterior
                </button>
              ) : null}
              {!esUltimoPaso ? (
                <button type="button" className="v3-btn v3-btn--primary" onClick={avanzar}>
                  Siguiente →
                </button>
              ) : (
                <button type="submit" className="v3-btn v3-btn--primary" disabled={guardando}>
                  {guardando ? 'Guardando…' : 'Crear mi perfil'}
                </button>
              )}
            </>
          ) : (
            <>
              <button type="submit" className="v3-btn v3-btn--primary" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <Link to="/arbitro" className="v3-btn v3-btn--ghost">
                Volver
              </Link>
            </>
          )}
        </div>
      </form>
    </V3Shell>
  );
};

export default ArbitroPerfil;
