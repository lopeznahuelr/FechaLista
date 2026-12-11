import { isSupabaseConfigured } from '../supabase';

import { localV3 } from './local';
import { remoteV3 } from './remote';

/**
 * Capa de datos de la v3.
 *
 * Sin Supabase configurado corre 100 % en localStorage (ideal para tests).
 * Con Supabase configurado usa las tablas `v3_*` del proyecto.
 */
export const dbV3 = isSupabaseConfigured ? remoteV3 : localV3;

export { localV3 } from './local';
export * from './types';
export * from './seed';
