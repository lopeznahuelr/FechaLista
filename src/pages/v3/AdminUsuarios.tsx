import { Navigate, useSearchParams } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';

import AdminAdministradores from './AdminAdministradores';
import AdminArbitros from './AdminArbitros';
import AdminOrganizadores from './AdminOrganizadores';

const AdminUsuarios: React.FC = () => {
  const { session, arbitros, organizadores, listo } = useV3();
  const [params, setParams] = useSearchParams();
  const tipoParam = params.get('tipo');
  const tipo =
    tipoParam === 'organizaciones'
      ? 'organizaciones'
      : tipoParam === 'administradores'
        ? 'administradores'
        : 'arbitros';

  if (!listo) {
    return (
      <V3Shell rol="admin">
        <div className="v3-card">Cargando usuarios…</div>
      </V3Shell>
    );
  }
  if (session.rol !== 'admin') return <Navigate to="/" replace />;

  const pendientesArbitros = arbitros.filter((arbitro) => arbitro.estado === 'pendiente').length;
  const pendientesOrganizaciones = organizadores.filter((org) => org.estado === 'pendiente').length;

  return (
    <V3Shell rol="admin">
      <div className="v3-actions">
        <div>
          <h1 className="v3-card-title">Usuarios</h1>
          <p className="v3-card-sub">
            Árbitros, organizaciones y administradores en un solo lugar. Aprobá cuentas, editá sus datos y gestioná
            quiénes acceden al panel.
          </p>
        </div>
      </div>

      <div className="v3-tabs" role="tablist" aria-label="Tipo de usuario">
        <button
          type="button"
          role="tab"
          aria-selected={tipo === 'arbitros'}
          className={tipo === 'arbitros' ? 'v3-tab is-active' : 'v3-tab'}
          onClick={() => setParams({ tipo: 'arbitros' })}
        >
          Árbitros
          {pendientesArbitros ? <span className="v3-tab-badge">{pendientesArbitros}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tipo === 'organizaciones'}
          className={tipo === 'organizaciones' ? 'v3-tab is-active' : 'v3-tab'}
          onClick={() => setParams({ tipo: 'organizaciones' })}
        >
          Organizaciones
          {pendientesOrganizaciones ? <span className="v3-tab-badge">{pendientesOrganizaciones}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tipo === 'administradores'}
          className={tipo === 'administradores' ? 'v3-tab is-active' : 'v3-tab'}
          onClick={() => setParams({ tipo: 'administradores' })}
        >
          Administradores
        </button>
      </div>

      {tipo === 'arbitros' ? (
        <AdminArbitros embebido />
      ) : tipo === 'organizaciones' ? (
        <AdminOrganizadores embebido />
      ) : (
        <AdminAdministradores embebido />
      )}
    </V3Shell>
  );
};

export default AdminUsuarios;
