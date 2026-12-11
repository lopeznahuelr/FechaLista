import { localDb } from './localDb';
import { remoteDb } from './remoteDb';
import { isSupabaseConfigured } from './supabase';

/**
 * Capa de datos activa.
 *
 * Sin `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` la demo corre con
 * localStorage en un solo dispositivo. Con esas variables, web y Android
 * comparten el mismo backend.
 */
export const db = isSupabaseConfigured ? remoteDb : localDb;
