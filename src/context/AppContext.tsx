import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { db } from '../lib/db';
import { localDb } from '../lib/localDb';
import { remoteDb } from '../lib/remoteDb';
import { ARBITROS_DEMO, ORGANIZADOR_DEMO } from '../lib/seed';
import { isSupabaseConfigured } from '../lib/supabase';
import type { Arbitro, Asignacion, Partido, Postulacion, Session } from '../lib/types';

interface AppState {
  session: Session;
  arbitros: Arbitro[];
  partidos: Partido[];
  postulaciones: Postulacion[];
  asignaciones: Asignacion[];
  listo: boolean;
  error: string | null;
  remoto: boolean;
  refresh: () => Promise<void>;
  entrarComoOrganizador: () => void;
  entrarComoArbitro: (arbitroId: string) => void;
  registrarArbitro: (input: Omit<Arbitro, 'id'>) => Promise<Arbitro>;
  crearPerfilDemo: () => Promise<Arbitro>;
  salir: () => void;
  publicarPartido: (input: Omit<Partido, 'id' | 'estado' | 'createdAt' | 'organizador'>) => Promise<Partido>;
  postularse: (partidoId: string, arbitroId: string, mensaje: string) => Promise<void>;
  elegir: (partidoId: string, postulacionId: string) => Promise<void>;
  confirmar: (partidoId: string, arbitroId: string) => Promise<void>;
  resetDemo: () => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session>(() => localDb.getSession());
  const [arbitros, setArbitros] = useState<Arbitro[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [postulaciones, setPostulaciones] = useState<Postulacion[]>([]);
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      if (isSupabaseConfigured) {
        const userId = await remoteDb.getUserId();
        if (localDb.getSession().userId !== userId) localDb.setSession({ userId });
      }

      const [a, p, po, as] = await Promise.all([
        db.listArbitros(),
        db.listPartidos(),
        db.listPostulaciones(),
        db.listAsignaciones(),
      ]);
      setArbitros(a);
      setPartidos(p);
      setPostulaciones(po);
      setAsignaciones(as);
      setError(null);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No pudimos leer los datos de la demo.');
    } finally {
      setSession(localDb.getSession());
      setListo(true);
    }
  }, []);

  useEffect(() => {
    // Carga inicial del store local/Supabase al montar la app.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // Sincroniza web ↔ Android sin depender de realtime.
    const intervalo = window.setInterval(() => void refresh(), 3000);
    const alVolver = () => void refresh();
    window.addEventListener('focus', alVolver);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', alVolver);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [refresh]);

  const entrarComoOrganizador = useCallback(() => {
    setSession(
      localDb.setSession({
        rol: 'organizador',
        organizador: ORGANIZADOR_DEMO,
      }),
    );
  }, []);

  const entrarComoArbitro = useCallback((arbitroId: string) => {
    setSession(localDb.setSession({ rol: 'arbitro', arbitroId }));
  }, []);

  const registrarArbitro = useCallback(
    async (input: Omit<Arbitro, 'id'>) => {
      const arbitro = await db.crearArbitro(input);
      setSession(localDb.setSession({ rol: 'arbitro', arbitroId: arbitro.id }));
      await refresh();
      return arbitro;
    },
    [refresh],
  );

  const crearPerfilDemo = useCallback(async () => {
    const libre = ARBITROS_DEMO.find((demo) => !arbitros.some((actual) => actual.nombre === demo.nombre));
    const base = libre ?? ARBITROS_DEMO[0];
    return registrarArbitro({
      nombre: base.nombre,
      zona: base.zona,
      modalidades: base.modalidades,
      experiencia: base.experiencia,
      telefono: base.telefono,
      bio: base.bio,
    });
  }, [arbitros, registrarArbitro]);

  const salir = useCallback(() => {
    setSession(localDb.setSession({ rol: null, arbitroId: null, organizador: ORGANIZADOR_DEMO }));
  }, []);

  const publicarPartido = useCallback(
    async (input: Omit<Partido, 'id' | 'estado' | 'createdAt' | 'organizador'>) => {
      const partido = await db.crearPartido(input);
      await refresh();
      return partido;
    },
    [refresh],
  );

  const postularse = useCallback(
    async (partidoId: string, arbitroId: string, mensaje: string) => {
      await db.postularse(partidoId, arbitroId, mensaje);
      await refresh();
    },
    [refresh],
  );

  const elegir = useCallback(
    async (partidoId: string, postulacionId: string) => {
      await db.elegir(partidoId, postulacionId);
      await refresh();
    },
    [refresh],
  );

  const confirmar = useCallback(
    async (partidoId: string, arbitroId: string) => {
      await db.confirmar(partidoId, arbitroId);
      await refresh();
    },
    [refresh],
  );

  const resetDemo = useCallback(async () => {
    await db.reset();
    setSession(localDb.setSession({ rol: null, arbitroId: null, organizador: ORGANIZADOR_DEMO }));
    await refresh();
  }, [refresh]);

  const value = useMemo<AppState>(
    () => ({
      session,
      arbitros,
      partidos,
      postulaciones,
      asignaciones,
      listo,
      error,
      remoto: isSupabaseConfigured,
      refresh,
      entrarComoOrganizador,
      entrarComoArbitro,
      registrarArbitro,
      crearPerfilDemo,
      salir,
      publicarPartido,
      postularse,
      elegir,
      confirmar,
      resetDemo,
    }),
    [
      session,
      arbitros,
      partidos,
      postulaciones,
      asignaciones,
      listo,
      error,
      refresh,
      entrarComoOrganizador,
      entrarComoArbitro,
      registrarArbitro,
      crearPerfilDemo,
      salir,
      publicarPartido,
      postularse,
      elegir,
      confirmar,
      resetDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>.');
  return ctx;
}
