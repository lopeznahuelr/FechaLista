import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';

const AdminTorneos: React.FC = () => {
  const { session, torneos, crearTorneo, listo } = useV3();
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState('');
  const [aviso, setAviso] = useState('');

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando torneos…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const agregar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setProblema('');
    setAviso('');
    if (!nombre.trim()) {
      setProblema('Escribí el nombre del torneo.');
      return;
    }
    setGuardando(true);
    try {
      await crearTorneo(nombre);
      setAviso(`Torneo "${nombre.trim()}" agregado.`);
      setNombre('');
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos agregar el torneo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <V3Shell rol="admin">
      <Link to="/admin" className="v3-link">
        ← Volver a jornadas
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <h1 className="v3-card-title">Torneos</h1>
          <p className="v3-card-sub">
            Estos torneos aparecen en el selector al publicar una jornada. Solo un administrador puede agregarlos.
          </p>
        </div>
      </div>

      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      {aviso ? <div className="v3-alert v3-alert--ok">{aviso}</div> : null}

      <div className="v3-split">
        <form className="v3-card" onSubmit={agregar}>
          <h2 className="v3-card-title">Agregar torneo</h2>
          <p className="v3-card-sub">
            El torneo queda disponible para las próximas jornadas. Los torneos temporales se cargan con la opción “Otro”
            y no se guardan acá.
          </p>
          <label className="v3-field v3-mt">
            <span>Nombre del torneo *</span>
            <input
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              placeholder="Ej: Liga Metropolitana"
            />
          </label>
          <button type="submit" className="v3-btn v3-btn--primary v3-mt" disabled={guardando}>
            {guardando ? 'Agregando…' : 'Agregar torneo'}
          </button>
        </form>

        <aside className="v3-card">
          <div className="v3-card-head">
            <div>
              <h2 className="v3-card-title">Torneos disponibles</h2>
              <p className="v3-card-sub">{torneos.length} en el selector</p>
            </div>
          </div>
          <div className="v3-stack v3-mt">
            {torneos.map((torneo) => (
              <div key={torneo.id} className="v3-arbitro-row">
                <strong>{torneo.nombre}</strong>
              </div>
            ))}
            {!torneos.length ? (
              <div className="v3-vacio">
                <strong>Todavía no hay torneos</strong>
                <p>Agregá el primero para que aparezca en las jornadas.</p>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </V3Shell>
  );
};

export default AdminTorneos;
