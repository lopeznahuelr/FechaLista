import { useV3 } from '../../context/V3Context';
import { CATEGORIAS, MODALIDADES, TIPOS_TORNEO, partidoNuevo, type NuevoPartido } from '../../lib/v3/types';

interface PartidosEditorProps {
  partidos: NuevoPartido[];
  onChange: (partidos: NuevoPartido[]) => void;
}

function conActual(opciones: string[], actual: string): string[] {
  return actual && !opciones.includes(actual) ? [actual, ...opciones] : opciones;
}

function sumarMinutos(hora: string, minutos: number): string {
  const [h, m] = hora.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hora;
  const total = (h * 60 + m + minutos) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Editor de la relación Jornada 1 — N Partidos. Cada partido tiene su propio
 * horario, formato, categoría, cancha y duración.
 */
const PartidosEditor: React.FC<PartidosEditorProps> = ({ partidos, onChange }) => {
  const { categorias, tiposTorneo } = useV3();
  const opcionesCategoria = categorias.length ? categorias.map((categoria) => categoria.nombre) : CATEGORIAS;
  const opcionesTipoTorneo = tiposTorneo.length ? tiposTorneo.map((tipo) => tipo.nombre) : TIPOS_TORNEO;

  const actualizar = (indice: number, patch: Partial<NuevoPartido>) => {
    onChange(partidos.map((partido, i) => (i === indice ? { ...partido, ...patch } : partido)));
  };

  const agregar = () => {
    const ultimo = partidos[partidos.length - 1];
    const nuevo = partidoNuevo(
      ultimo ? sumarMinutos(ultimo.hora, ultimo.duracionMin || 50) : '09:00',
      partidos.length + 1,
    );
    if (ultimo) {
      nuevo.modalidad = ultimo.modalidad;
      nuevo.tipoTorneo = ultimo.tipoTorneo;
      nuevo.categoria = ultimo.categoria;
      nuevo.cancha = ultimo.cancha;
      nuevo.duracionMin = ultimo.duracionMin;
    }
    onChange([...partidos, nuevo]);
  };

  const quitar = (indice: number) => {
    onChange(partidos.filter((_, i) => i !== indice).map((partido, i) => ({ ...partido, orden: i + 1 })));
  };

  return (
    <div className="v3-partidos-editor v3-field--ancho">
      <div className="v3-partidos-head">
        <div>
          <strong>Partidos de la jornada</strong>
          <p className="v3-small v3-muted">Generalmente es uno. Si hay más, agregalos con su horario y cancha.</p>
        </div>
        <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={agregar}>
          + Agregar partido
        </button>
      </div>

      <div className="v3-stack v3-mt">
        {partidos.map((partido, indice) => (
          <div key={indice} className="v3-partido-card">
            <div className="v3-partido-head">
              <strong>Partido {indice + 1}</strong>
              {partidos.length > 1 ? (
                <button type="button" className="v3-btn v3-btn--sm v3-btn--danger" onClick={() => quitar(indice)}>
                  Quitar
                </button>
              ) : null}
            </div>
            <div className="v3-form">
              <label className="v3-field">
                <span>Hora *</span>
                <input
                  type="time"
                  value={partido.hora}
                  onChange={(evento) => actualizar(indice, { hora: evento.target.value })}
                  required
                />
              </label>
              <label className="v3-field">
                <span>Modalidad</span>
                <select
                  value={partido.modalidad}
                  onChange={(evento) => actualizar(indice, { modalidad: evento.target.value })}
                >
                  {MODALIDADES.map((modalidad) => (
                    <option key={modalidad} value={modalidad}>
                      {modalidad}
                    </option>
                  ))}
                </select>
              </label>
              <label className="v3-field">
                <span>Tipo de torneo</span>
                <select
                  value={partido.tipoTorneo}
                  onChange={(evento) => actualizar(indice, { tipoTorneo: evento.target.value })}
                >
                  {conActual(opcionesTipoTorneo, partido.tipoTorneo).map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="v3-field">
                <span>Categoría</span>
                <select
                  value={partido.categoria}
                  onChange={(evento) => actualizar(indice, { categoria: evento.target.value })}
                >
                  {conActual(opcionesCategoria, partido.categoria).map((categoria) => (
                    <option key={categoria} value={categoria}>
                      {categoria === 'Libre' ? 'Libre (todas las categorías)' : categoria}
                    </option>
                  ))}
                </select>
              </label>
              <label className="v3-field">
                <span>Cancha</span>
                <input
                  value={partido.cancha}
                  onChange={(evento) => actualizar(indice, { cancha: evento.target.value })}
                  placeholder="Ej: Cancha 2"
                />
              </label>
              <label className="v3-field">
                <span>Duración (min)</span>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={partido.duracionMin}
                  onChange={(evento) => actualizar(indice, { duracionMin: Number(evento.target.value) })}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PartidosEditor;
