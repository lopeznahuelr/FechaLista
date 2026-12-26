import { useState } from 'react';

import { direccionCompleta, type NuevaSede, type Sede } from '../../lib/v3/types';
import { normalizarProvincia } from '../../lib/v3/ubicaciones';

import UbicacionFields from './UbicacionFields';

interface SedePickerProps {
  sedes: Sede[];
  sedeId: string | null;
  /** Datos de una sede que se cargan solo para esta jornada, sin guardarla en el catálogo. */
  efimera: NuevaSede | null;
  onSeleccionar: (sede: Sede | null) => void;
  onCambiarEfimera: (sede: NuevaSede | null) => void;
}

const OPCION_NUEVA = '__nueva__';

const NUEVA_SEDE_VACIA: NuevaSede = {
  nombre: '',
  direccion: '',
  localidad: '',
  provincia: '',
  pais: 'Argentina',
};

/**
 * Selector de sede con el formato de dirección (dirección, localidad,
 * provincia y país) asociado. Las sedes del catálogo se muestran en modo de
 * solo lectura. "Otra sede" permite escribir los datos de una sede nueva que
 * queda guardada únicamente en la jornada, sin crear una sede en el catálogo.
 */
const SedePicker: React.FC<SedePickerProps> = ({ sedes, sedeId, efimera, onSeleccionar, onCambiarEfimera }) => {
  const [error, setError] = useState('');

  const sedeActual = sedes.find((sede) => sede.id === sedeId) ?? null;
  const enModoNueva = efimera !== null;

  const seleccionar = (sede: Sede | null) => {
    setError('');
    onSeleccionar(sede);
  };

  const cambiarEfimera = (patch: Partial<NuevaSede>) => {
    setError('');
    onCambiarEfimera({ ...(efimera ?? NUEVA_SEDE_VACIA), ...patch });
  };

  const direccionEfimera = efimera
    ? direccionCompleta({
        ...efimera,
        provincia: normalizarProvincia(efimera.pais, efimera.provincia),
      })
    : '';

  return (
    <>
      <label className="v3-field">
        <span>Sede *</span>
        <select
          value={enModoNueva ? OPCION_NUEVA : (sedeId ?? '')}
          onChange={(evento) => {
            const valor = evento.target.value;
            if (valor === OPCION_NUEVA) {
              onSeleccionar(null);
              onCambiarEfimera(NUEVA_SEDE_VACIA);
              return;
            }
            onCambiarEfimera(null);
            seleccionar(sedes.find((sede) => sede.id === valor) ?? null);
          }}
        >
          <option value="">Elegí una sede</option>
          {sedes.map((sede) => (
            <option key={sede.id} value={sede.id}>
              {sede.nombre}
            </option>
          ))}
          <option value={OPCION_NUEVA}>Otra sede (cargar nueva)</option>
        </select>
      </label>

      {sedeActual ? (
        <>
          <label className="v3-field">
            <span>Dirección</span>
            <input
              className="v3-field-readonly"
              value={sedeActual.direccion}
              readOnly
              aria-readonly="true"
              placeholder="Se completa al elegir una sede"
              tabIndex={-1}
            />
          </label>
          <label className="v3-field">
            <span>Localidad</span>
            <input
              className="v3-field-readonly"
              value={sedeActual.localidad}
              readOnly
              aria-readonly="true"
              placeholder="Se completa al elegir una sede"
              tabIndex={-1}
            />
          </label>
          <label className="v3-field">
            <span>Provincia</span>
            <input
              className="v3-field-readonly"
              value={sedeActual.provincia}
              readOnly
              aria-readonly="true"
              placeholder="Se completa al elegir una sede"
              tabIndex={-1}
            />
          </label>
          <label className="v3-field">
            <span>País</span>
            <input
              className="v3-field-readonly"
              value={sedeActual.pais}
              readOnly
              aria-readonly="true"
              placeholder="Se completa al elegir una sede"
              tabIndex={-1}
            />
          </label>
          <p className="v3-small v3-muted v3-field--ancho">
            Dirección completa: <strong>{direccionCompleta(sedeActual)}</strong>
          </p>
        </>
      ) : null}

      {efimera ? (
        <div className="v3-sede-nueva v3-field--ancho">
          <p className="v3-small v3-muted">
            Cargá los datos de la sede para esta jornada. No se guarda en el catálogo de sedes.
          </p>
          <div className="v3-form v3-mt">
            <label className="v3-field">
              <span>Nombre de la sede *</span>
              <input
                value={efimera.nombre}
                onChange={(evento) => cambiarEfimera({ nombre: evento.target.value })}
                placeholder="Ej: Ciao Futsal"
              />
            </label>
            <label className="v3-field">
              <span>Dirección de la sede *</span>
              <input
                value={efimera.direccion}
                onChange={(evento) => cambiarEfimera({ direccion: evento.target.value })}
                placeholder="Calle, número"
              />
            </label>
            <label className="v3-field">
              <span>Localidad de la sede *</span>
              <input
                value={efimera.localidad}
                onChange={(evento) => cambiarEfimera({ localidad: evento.target.value })}
                placeholder="Ej: Villa Crespo"
              />
            </label>
            <UbicacionFields
              pais={efimera.pais}
              provincia={efimera.provincia}
              labelProvincia="Provincia de la sede *"
              labelPais="País de la sede *"
              classNamePais="v3-field"
              classNameProvincia="v3-field"
              onChange={(patch) => cambiarEfimera(patch)}
            />
          </div>
          {direccionEfimera ? (
            <p className="v3-small v3-muted">
              Dirección completa: <strong>{direccionEfimera}</strong>
            </p>
          ) : null}
          {error ? <div className="v3-alert v3-alert--error v3-mt">{error}</div> : null}
        </div>
      ) : null}
    </>
  );
};

export default SedePicker;
