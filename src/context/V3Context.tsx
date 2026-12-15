import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured } from '../lib/supabase';
import { dbV3, localV3 } from '../lib/v3';
import { ADMIN_CLAVE, ADMIN_USUARIO } from '../lib/v3/config';
import type {
  ArbitroV3,
  AsignacionV3,
  Calificacion,
  EstadoArbitro,
  Fijo,
  Jornada,
  NuevaJornada,
  NuevoArbitro,
  NuevoOrganizador,
  OrganizadorCuenta,
  PostulacionV3,
  ResultadoCierre,
  SesionV3,
} from '../lib/v3/types';

interface V3State {
  session: SesionV3;
  arbitros: ArbitroV3[];
  organizadores: OrganizadorCuenta[];
  jornadas: Jornada[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
  listo: boolean;
  error: string | null;
  remoto: boolean;
  refresh: () => Promise<void>;
  login: (usuario: string, clave: string) => Promise<{ ok: boolean; rol?: SesionV3['rol']; error?: string }>;
  registrarOrganizador: (input: NuevoOrganizador) => Promise<OrganizadorCuenta>;
  entrarComoArbitro: (arbitroId: string) => void;
  entrarComoOrganizador: (organizadorId: string) => void;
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

function normalizar(valor: string): string {
  return valor.trim().toLowerCase();
}

export const V3Provider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SesionV3>(() => localV3.getSession());
  const [arbitros, setArbitros] = useState<ArbitroV3[]>([]);
  const [organizadores, setOrganizadores] = useState<OrganizadorCuenta[]>([]);
  const [jornadas, setJornadas] = useState<Jornada[]>([]);
  const [postulaciones, setPostulaciones] = useState<PostulacionV3[]>([]);
  const [asignaciones, setAsignaciones] = useState<AsignacionV3[]>([]);
  const [calificaciones, setCalificaciones] = useState<Calificacion[]>([]);
  const [fijos, setFijos] = useState<Fijo[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [arb, org, jor, pos, asi, cal, fij] = await Promise.all([
        dbV3.listArbitros(),
        dbV3.listOrganizadores(),
        dbV3.listJornadas(),
        dbV3.listPostulaciones(),
        dbV3.listAsignaciones(),
        dbV3.listCalificaciones(),
        dbV3.listFijos(),
      ]);
      setArbitros(arb);
      setOrganizadores(org);
      setJornadas(jor);
      setPostulaciones(pos);
      setAsignaciones(asi);
      setCalificaciones(cal);
      setFijos(fij);
      setError(null);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No pudimos leer los datos.');
    } finally {
      setSession(localV3.getSession());
      setListo(true);
    }
  }, []);

  useEffect(() => {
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

  const login = useCallback(async (usuario: string, clave: string) => {
    const u = usuario.trim();
    const c = clave;
    if (!u || !c) return { ok: false, error: 'Completá usuario y contraseña.' };

    if (normalizar(u) === normalizar(ADMIN_USUARIO) && c === ADMIN_CLAVE) {
      setSession(
        localV3.setSession({ rol: 'admin', adminNombre: ADMIN_USUARIO, arbitroId: null, organizadorId: null }),
      );
      return { ok: true, rol: 'admin' as const };
    }

    // Refrescar para tener datos actuales antes de validar.
    const [arbs, orgs] = await Promise.all([dbV3.listArbitros(), dbV3.listOrganizadores()]);
    setArbitros(arbs);
    setOrganizadores(orgs);

    const org = orgs.find((o) => normalizar(o.email) === normalizar(u) && o.clave === c);
    if (org) {
      setSession(localV3.setSession({ rol: 'organizador', adminNombre: '', arbitroId: null, organizadorId: org.id }));
      return { ok: true, rol: 'organizador' as const };
    }

    const arb = arbs.find((a) => normalizar(a.email) === normalizar(u) && (a.clave ?? '') === c);
    if (arb) {
      setSession(localV3.setSession({ rol: 'arbitro', adminNombre: '', arbitroId: arb.id, organizadorId: null }));
      return { ok: true, rol: 'arbitro' as const };
    }

    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }, []);

  const registrarOrganizador = useCallback(
    async (input: NuevoOrganizador) => {
      const org = await dbV3.crearOrganizador(input);
      setSession(localV3.setSession({ rol: 'organizador', adminNombre: '', arbitroId: null, organizadorId: org.id }));
      await refresh();
      return org;
    },
    [refresh],
  );

  const entrarComoArbitro = useCallback((arbitroId: string) => {
    setSession(localV3.setSession({ rol: 'arbitro', arbitroId, adminNombre: '', organizadorId: null }));
  }, []);

  const entrarComoOrganizador = useCallback((organizadorId: string) => {
    setSession(localV3.setSession({ rol: 'organizador', organizadorId, adminNombre: '', arbitroId: null }));
  }, []);

  const salir = useCallback(() => {
    setSession(localV3.setSession({ rol: null, adminNombre: '', arbitroId: null, organizadorId: null }));
  }, []);

  const crearArbitro = useCallback(
    async (input: NuevoArbitro) => {
      const arbitro = await dbV3.crearArbitro(input);
      setSession(localV3.setSession({ rol: 'arbitro', arbitroId: arbitro.id, adminNombre: '', organizadorId: null }));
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
      if (!arbitroActual) throw new Error('Iniciá sesión como árbitro para postularte.');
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
      if (!arbitroActual) throw new Error('Iniciá sesión como árbitro para confirmar.');
      await dbV3.confirmar(jornadaId, arbitroActual);
      await refresh();
    },
    [arbitroActual, refresh],
  );

  const cancelarAsignacion = useCallback(
    async (jornadaId: string) => {
      if (!arbitroActual) throw new Error('Iniciá sesión como árbitro para liberar la jornada.');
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
      if (!arbitroActual) throw new Error('Iniciá sesión como árbitro para calificar.');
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
    setSession(localV3.setSession({ rol: null, adminNombre: '', arbitroId: null, organizadorId: null }));
    await refresh();
  }, [refresh]);

  const value = useMemo<V3State>(
    () => ({
      session,
      arbitros,
      organizadores,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      listo,
      error,
      remoto: isSupabaseConfigured,
      refresh,
      login,
      registrarOrganizador,
      entrarComoArbitro,
      entrarComoOrganizador,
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
      organizadores,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      listo,
      error,
      refresh,
      login,
      registrarOrganizador,
      entrarComoArbitro,
      entrarComoOrganizador,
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
