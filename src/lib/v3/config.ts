/** Credenciales de acceso admin (demo/operación inicial). */
export const ADMIN_USUARIO = (import.meta.env.VITE_ADMIN_USUARIO as string | undefined) || 'Administrador';
export const ADMIN_CLAVE = (import.meta.env.VITE_ADMIN_CLAVE as string | undefined) || 'Admin.@1234';

/** Clave de acceso para perfiles de árbitro (mientras no hay auth real). */
export const ARBITRO_CLAVE = (import.meta.env.VITE_ARBITRO_CLAVE as string | undefined) || 'Arbitro.1234';
