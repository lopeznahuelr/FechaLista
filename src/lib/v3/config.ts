/**
 * Credenciales de la cuenta administradora inicial (semilla).
 * Las cuentas de administrador viven en la base y se gestionan desde el panel.
 */
export const ADMIN_USUARIO = (import.meta.env.VITE_ADMIN_USUARIO as string | undefined) || 'Administrador';
export const ADMIN_CLAVE = (import.meta.env.VITE_ADMIN_CLAVE as string | undefined) || 'Admin.@1234';

/** Cuenta administradora inicial usada como semilla en modo local y como respaldo. */
export const ADMIN_INICIAL = {
  id: 'admin-inicial',
  nombre: 'Administrador',
  email: ADMIN_USUARIO.trim().toLowerCase(),
  clave: ADMIN_CLAVE,
} as const;

/** Clave de acceso para perfiles de árbitro (mientras no hay auth real). */
export const ARBITRO_CLAVE = (import.meta.env.VITE_ARBITRO_CLAVE as string | undefined) || 'Arbitro.1234';
