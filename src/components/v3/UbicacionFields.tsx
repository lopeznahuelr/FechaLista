import { PAISES, PROVINCIAS_ARGENTINA, esArgentina, normalizarProvinciaArgentina } from '../../lib/v3/ubicaciones';

interface UbicacionFieldsProps {
  pais: string;
  provincia: string;
  onChange: (patch: { pais?: string; provincia?: string }) => void;
  labelPais: string;
  labelProvincia: string;
  classNamePais?: string;
  classNameProvincia?: string;
}

/**
 * Desplegables de país y provincia. Con Argentina se ofrecen todas las
 * provincias más Capital Federal; en otros países la provincia es texto libre.
 */
const UbicacionFields: React.FC<UbicacionFieldsProps> = ({
  pais,
  provincia,
  onChange,
  labelPais,
  labelProvincia,
  classNamePais = 'v3-field v3-field--ancho',
  classNameProvincia = 'v3-field',
}) => {
  const argentina = esArgentina(pais);
  const provinciaNormalizada = argentina ? normalizarProvinciaArgentina(provincia) : provincia;
  const opcionesPaises = pais && !PAISES.some((item) => item === pais) ? [pais, ...PAISES] : [...PAISES];
  const opcionesProvincias =
    argentina && provinciaNormalizada && !PROVINCIAS_ARGENTINA.some((item) => item === provinciaNormalizada)
      ? [provinciaNormalizada, ...PROVINCIAS_ARGENTINA]
      : [...PROVINCIAS_ARGENTINA];

  const cambiarPais = (siguientePais: string) => {
    if (siguientePais === pais) return;
    // Al pasar a Argentina conserva la provincia si ya era válida; al salir de
    // Argentina se limpia para no arrastrar una provincia argentina a otro país.
    const siguienteEsArgentina = esArgentina(siguientePais);
    let siguienteProvincia = '';
    if (siguienteEsArgentina) {
      const candidata = normalizarProvinciaArgentina(provincia);
      if (PROVINCIAS_ARGENTINA.some((item) => item === candidata)) siguienteProvincia = candidata;
    } else if (!argentina) {
      siguienteProvincia = provincia;
    }
    onChange({ pais: siguientePais, provincia: siguienteProvincia });
  };

  return (
    <>
      <label className={classNameProvincia}>
        <span>{labelProvincia}</span>
        {argentina ? (
          <select value={provinciaNormalizada} onChange={(evento) => onChange({ provincia: evento.target.value })}>
            <option value="">Elegí una provincia</option>
            {opcionesProvincias.map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion}
              </option>
            ))}
          </select>
        ) : (
          <input
            value={provincia}
            onChange={(evento) => onChange({ provincia: evento.target.value })}
            placeholder="Provincia / estado"
          />
        )}
      </label>
      <label className={classNamePais}>
        <span>{labelPais}</span>
        <select value={pais} onChange={(evento) => cambiarPais(evento.target.value)}>
          <option value="">Elegí un país</option>
          {opcionesPaises.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>
      </label>
    </>
  );
};

export default UbicacionFields;
