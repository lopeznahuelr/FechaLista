import { Navigate } from 'react-router-dom';

/** Compatibilidad: las sedes se administran dentro del catálogo unificado. */
const AdminSedes: React.FC = () => <Navigate to="/admin/catalogo?seccion=sedes" replace />;

export default AdminSedes;
