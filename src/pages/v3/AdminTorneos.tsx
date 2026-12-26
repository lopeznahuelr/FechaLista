import { Navigate } from 'react-router-dom';

/** Compatibilidad: los torneos se administran dentro del catálogo unificado. */
const AdminTorneos: React.FC = () => <Navigate to="/admin/catalogo?seccion=torneos" replace />;

export default AdminTorneos;
