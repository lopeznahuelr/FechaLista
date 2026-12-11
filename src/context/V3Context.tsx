import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured } from '../lib/supabase';
import { dbV3, localV3 } from '../lib/v3';
import { CODIGO_ADMIN } from '../lib/v3/config';
import type {
  ArbitroV3,
  AsignacionV3,
  Calificacion,
  EstadoArbitro,
  Fijo,
  Jornada,
  NuevaJornada,
  NuevoArbitro,
  PostulacionV3,
  ResultadoCierre,
  SesionV3,
} from '../lib/v3/types';

interface V3State {
  session: SesionV3;
  arbitros: ArbitroV3[];
  jornadas: Jornada[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
  listo: boolean;
  error: string | null;
  remoto: boolean;
  refresh: () => Promise<void>;
  entrarComoAdmin: (nombre: string, codigo: string) => boolean;
  entrarComoArbitro: (arbitroId: string) => void;
  salir: () => void;
  crearArbitro: (input: NuevoArbitro) => Promise<ArbitroV3>;
  actualizarArbitro: (arbitroId: string, patch: Partial<ArbitroV3>) => Promise<void>;
  cambiarEstadoArbitro: (arbitroId: string, estado: EstadoArbitro) => Promise<void>;
  crearJornada: (input: NuevaJornada) => Promise<Jornada>;
  postularse: (jornadaId: string, mensaje: string) => Promise<void>;
  elegir: (jornadaId: string, postulacionId: string) => Promise<void>;
  confirmar: (jornadaId: string) => Promise<void>;
  cancelarAsignacion: (jornadaId: string) => Promise<void>;
  cerrarJornada: (jornadaId: string, resultado: ResultadoCierre) => Promise<void>;
  calificarOrganizador: (jornadaId: string, puntaje: number, comentario: string, autorNombre?: string) => Promise<void>;
  calificarArbitro: (jornadaId: string, puntaje: number, comentario: string) => Promise<void>;
  alternarFijo: (torneo: string, organizador: string, arbitroId: string, nota?: string) => Promise<void>;
  resetDemo: () => Promise<void>;
}

const V3Context = createContext<V3State | null>(null);

export const V3Provider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SesionV3>(() => localV3.getSession());
  const [arbitros, setArbitros] = useState<ArbitroV3[]>([]);
  const [jornadas, setJornadas] = useState<Jornada[]>([]);
  const [postulaciones, setPostulaciones] = useState<PostulacionV3[]>([]);
  const [asignaciones, setAsignaciones] = useState<AsignacionV3[]>([]);
  const [calificaciones, setCalificaciones] = useState<Calificacion[]>([]);
  const [fijos, setFijos] = useState<Fijo[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [arb, jor, pos, asi, cal, fij] = await Promise.all([
        dbV3.listArbitros(),
        dbV3.listJornadas(),
        dbV3.listPostulaciones(),
        dbV3.listAsignaciones(),
        dbV3.listCalificaciones(),
        dbV3.listFijos(),
      ]);
      setArbitros(arb);
      setJornadas(jor);
      setPostulaciones(pos);
      setAsignaciones(asi);
      setCalificaciones(cal);
      setFijos(fij);
      setError(null);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No pudimos leer los datos de la plataforma.');
    } finally {
      setSession(localV3.getSession());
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

  const entrarComoAdmin = useCallback((nombre: string, codigo: string) => {
    if (codigo.trim().toUpperCase() !== CODIGO_ADMIN.toUpperCase()) return false;
    setSession(localV3.setSession({ rol: 'admin', adminNombre: nombre.trim() || 'Admin', arbitroId: null }));
    return true;
  }, []);

  const entrarComoArbitro = useCallback((arbitroId: string) => {
    setSession(localV3.setSession({ rol: 'arbitro', arbitroId, adminNombre: '' }));
  }, []);

  const salir = useCallback(() => {
    setSession(localV3.setSession({ rol: null, adminNombre: '', arbitroId: null }));
  }, []);

  const crearArbitro = useCallback(
    async (input: NuevoArbitro) => {
      const arbitro = await dbV3.crearArbitro(input);
      setSession(localV3.setSession({ rol: 'arbitro', arbitroId: arbitro.id, adminNombre: '' }));
      await refresh();
      return arbitro;
    },
    [refresh],
  );

  const actualizarArbitro = useCallback(
    async (arbitroId: string, patch: Partial<ArbitroV3>) => {
      await dbV3.actualizarArbitro(arbitroId, patch);
      await refresh();
    },
    [refresh],
  );

  const cambiarEstadoArbitro = useCallback(
    async (arbitroId: string, estado: EstadoArbitro) => {
      await dbV3.cambiarEstadoArbitro(arbitroId, estado);
      await refresh();
    },
    [refresh],
  );

  const crearJornada = useCallback(
    async (input: NuevaJornada) => {
      const jornada = await dbV3.crearJornada(input);
      await refresh();
      return jornada;
    },
    [refresh],
  );

  const arbitroActual = session.arbitroId;

  const postularse = useCallback(
    async (jornadaId: string, mensaje: string) => {
      if (!arbitroActual) throw new Error('Entrá como árbitro para postularte.');
      await dbV3.postularse(jornadaId, arbitroActual, mensaje);
      await refresh();
    },
    [arbitroActual, refresh],
  );

  const elegir = useCallback(
    async (jornadaId: string, postulacionId: string) => {
      await dbV3.elegir(jornadaId, postulacionId);
      await refresh();
    },
    [refresh],
  );

  const confirmar = useCallback(
    async (jornadaId: string) => {
      if (!arbitroActual) throw new Error('Entrá como árbitro para confirmar.');
      await dbV3.confirmar(jornadaId, arbitroActual);
      await refresh();
    },
    [arbitroActual, refresh],
  );

  const cancelarAsignacion = useCallback(
    async (jornadaId: string) => {
      if (!arbitroActual) throw new Error('Entrá como árbitro para liberar la jornada.');
      await dbV3.cancelarAsignacion(jornadaId, arbitroActual);
      await refresh();
    },
    [arbitroActual, refresh],
  );

  const cerrarJornada = useCallback(
    async (jornadaId: string, resultado: ResultadoCierre) => {
      await dbV3.cerrarJornada(jornadaId, resultado);
      await refresh();
    },
    [refresh],
  );

  const calificarOrganizador = useCallback(
    async (jornadaId: string, puntaje: number, comentario: string, autorNombre = '') => {
      await dbV3.calificarOrganizador(jornadaId, puntaje, comentario, autorNombre);
      await refresh();
    },
    [refresh],
  );

  const calificarArbitro = useCallback(
    async (jornadaId: string, puntaje: number, comentario: string) => {
      if (!arbitroActual) throw new Error('Entrá como árbitro para calificar.');
      await dbV3.calificarArbitro(jornadaId, arbitroActual, puntaje, comentario);
      await refresh();
    },
    [arbitroActual, refresh],
  );

  const alternarFijo = useCallback(
    async (torneo: string, organizador: string, arbitroId: string, nota = '') => {
      await dbV3.alternarFijo(torneo, organizador, arbitroId, nota);
      await refresh();
    },
    [refresh],
  );

  const resetDemo = useCallback(async () => {
    await dbV3.reset();
    setSession(localV3.setSession({ rol: null, adminNombre: '', arbitroId: null }));
    await refresh();
  }, [refresh]);

  const value = useMemo<V3State>(
    () => ({
      session,
      arbitros,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      listo,
      error,
      remoto: isSupabaseConfigured,
      refresh,
      entrarComoAdmin,
      entrarComoArbitro,
      salir,
      crearArbitro,
      actualizarArbitro,
      cambiarEstadoArbitro,
      crearJornada,
      postularse,
      elegir,
      confirmar,
      cancelarAsignacion,
      cerrarJornada,
      calificarOrganizador,
      calificarArbitro,
      alternarFijo,
      resetDemo,
    }),
    [
      session,
      arbitros,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      listo,
      error,
      refresh,
      entrarComoAdmin,
      entrarComoArbitro,
      salir,
      crearArbitro,
      actualizarArbitro,
      cambiarEstadoArbitro,
      crearJornada,
      postularse,
      elegir,
      confirmar,
      cancelarAsignacion,
      cerrarJornada,
      calificarOrganizador,
      calificarArbitro,
      alternarFijo,
      resetDemo,
    ],
  );

  return <V3Context.Provider value={value}>{children}</V3Context.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useV3(): V3State {
  const ctx = useContext(V3Context);
  if (!ctx) throw new Error('useV3 debe usarse dentro de <V3Provider>.');
  return ctx;
}
