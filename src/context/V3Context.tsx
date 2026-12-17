import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured } from '../lib/supabase';
import { dbV3, localV3 } from '../lib/v3';
import { ADMIN_INICIAL } from '../lib/v3/config';
import type {
  AdministradorCuenta,
  ArbitroV3,
  AsignacionV3,
  Calificacion,
  EstadoArbitro,
  Fijo,
  Jornada,
  NuevaJornada,
  NuevoAdministrador,
  NuevoArbitro,
  NuevoOrganizador,
  OrganizadorCuenta,
  PostulacionV3,
  ResultadoCierre,
  SesionV3,
  TorneoV3,
} from '../lib/v3/types';

interface V3State {
  session: SesionV3;
  administradores: AdministradorCuenta[];
  arbitros: ArbitroV3[];
  organizadores: OrganizadorCuenta[];
  jornadas: Jornada[];
  postulaciones: PostulacionV3[];
  asignaciones: AsignacionV3[];
  calificaciones: Calificacion[];
  fijos: Fijo[];
  torneos: TorneoV3[];
  listo: boolean;
  error: string | null;
  remoto: boolean;
  refresh: () => Promise<void>;
  login: (usuario: string, clave: string) => Promise<{ ok: boolean; rol?: SesionV3['rol']; error?: string }>;
  registrarOrganizador: (input: NuevoOrganizador) => Promise<OrganizadorCuenta>;
  salir: () => void;
  crearArbitro: (input: NuevoArbitro) => Promise<ArbitroV3>;
  actualizarArbitro: (arbitroId: string, patch: Partial<ArbitroV3>) => Promise<void>;
  cambiarEstadoArbitro: (arbitroId: string, estado: EstadoArbitro) => Promise<void>;
  actualizarOrganizador: (organizadorId: string, patch: Partial<OrganizadorCuenta>) => Promise<void>;
  cambiarEstadoOrganizador: (organizadorId: string, estado: EstadoArbitro) => Promise<void>;
  crearAdministrador: (input: NuevoAdministrador) => Promise<AdministradorCuenta>;
  actualizarAdministrador: (administradorId: string, patch: Partial<AdministradorCuenta>) => Promise<void>;
  crearJornada: (input: NuevaJornada) => Promise<Jornada>;
  postularse: (jornadaId: string, mensaje: string) => Promise<void>;
  elegir: (jornadaId: string, postulacionId: string) => Promise<void>;
  confirmar: (jornadaId: string) => Promise<void>;
  cancelarAsignacion: (jornadaId: string) => Promise<void>;
  cerrarJornada: (jornadaId: string, resultado: ResultadoCierre) => Promise<void>;
  calificarOrganizador: (jornadaId: string, puntaje: number, comentario: string, autorNombre?: string) => Promise<void>;
  calificarArbitro: (jornadaId: string, puntaje: number, comentario: string) => Promise<void>;
  alternarFijo: (torneo: string, organizador: string, arbitroId: string, nota?: string) => Promise<void>;
  crearTorneo: (nombre: string) => Promise<TorneoV3>;
}

const V3Context = createContext<V3State | null>(null);

function normalizar(valor: string): string {
  return valor.trim().toLowerCase();
}

function administradorSemilla(): AdministradorCuenta {
  return {
    ...ADMIN_INICIAL,
    fotoUrl: '',
    estado: 'activo',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Lee las cuentas de administrador. Si la migración todavía no está aplicada
 * (o la tabla quedó vacía), mantiene el acceso de la cuenta inicial para no
 * dejar el panel bloqueado.
 */
async function cargarAdministradores(): Promise<AdministradorCuenta[]> {
  try {
    const lista = await dbV3.listAdministradores();
    return lista.length ? lista : [administradorSemilla()];
  } catch {
    return [administradorSemilla()];
  }
}

export const V3Provider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SesionV3>(() => localV3.getSession());
  const [administradores, setAdministradores] = useState<AdministradorCuenta[]>([]);
  const [arbitros, setArbitros] = useState<ArbitroV3[]>([]);
  const [organizadores, setOrganizadores] = useState<OrganizadorCuenta[]>([]);
  const [jornadas, setJornadas] = useState<Jornada[]>([]);
  const [postulaciones, setPostulaciones] = useState<PostulacionV3[]>([]);
  const [asignaciones, setAsignaciones] = useState<AsignacionV3[]>([]);
  const [calificaciones, setCalificaciones] = useState<Calificacion[]>([]);
  const [fijos, setFijos] = useState<Fijo[]>([]);
  const [torneos, setTorneos] = useState<TorneoV3[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [adm, arb, org, jor, pos, asi, cal, fij, tor] = await Promise.all([
        cargarAdministradores(),
        dbV3.listArbitros(),
        dbV3.listOrganizadores(),
        dbV3.listJornadas(),
        dbV3.listPostulaciones(),
        dbV3.listAsignaciones(),
        dbV3.listCalificaciones(),
        dbV3.listFijos(),
        // Si la migración de torneos todavía no se aplicó, la app sigue funcionando
        // con el selector manual ("Otro").
        dbV3.listTorneos().catch(() => []),
      ]);
      setAdministradores(adm);
      setArbitros(arb);
      setOrganizadores(org);
      setJornadas(jor);
      setPostulaciones(pos);
      setAsignaciones(asi);
      setCalificaciones(cal);
      setFijos(fij);
      setTorneos(tor);

      // Mantiene la sesión del administrador al día (nombre editado o cuenta
      // suspendida) y migra sesiones viejas que no tenían adminId.
      const sesionActual = localV3.getSession();
      if (sesionActual.rol === 'admin') {
        const admin =
          adm.find((item) => item.id === sesionActual.adminId) ??
          adm.find(
            (item) =>
              normalizar(item.email) === normalizar(sesionActual.adminNombre) ||
              normalizar(item.nombre) === normalizar(sesionActual.adminNombre),
          );
        if (!admin || admin.estado !== 'activo') {
          localV3.setSession({ rol: null, adminId: null, adminNombre: '', arbitroId: null, organizadorId: null });
        } else if (admin.id !== sesionActual.adminId || admin.nombre !== sesionActual.adminNombre) {
          localV3.setSession({ adminId: admin.id, adminNombre: admin.nombre });
        }
      }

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

    const admins = await cargarAdministradores();
    setAdministradores(admins);
    const admin = admins.find((item) => normalizar(item.email) === normalizar(u) && item.clave === c);
    if (admin) {
      if (admin.estado !== 'activo') {
        return { ok: false, error: 'Tu cuenta de administrador está suspendida. Contactá a otro administrador.' };
      }
      setSession(
        localV3.setSession({
          rol: 'admin',
          adminId: admin.id,
          adminNombre: admin.nombre,
          arbitroId: null,
          organizadorId: null,
        }),
      );
      return { ok: true, rol: 'admin' as const };
    }

    // Refrescar para tener datos actuales antes de validar.
    const [arbs, orgs] = await Promise.all([dbV3.listArbitros(), dbV3.listOrganizadores()]);
    setArbitros(arbs);
    setOrganizadores(orgs);

    const org = orgs.find((o) => normalizar(o.email) === normalizar(u) && o.clave === c);
    if (org) {
      if (org.estado !== 'aprobado') {
        return {
          ok: false,
          error:
            org.estado === 'pendiente'
              ? 'Tu cuenta de organización está pendiente de aprobación. Un administrador tiene que habilitarla.'
              : 'Tu cuenta de organización no está habilitada. Contactá al administrador.',
        };
      }
      setSession(
        localV3.setSession({
          rol: 'organizador',
          adminId: null,
          adminNombre: '',
          arbitroId: null,
          organizadorId: org.id,
        }),
      );
      return { ok: true, rol: 'organizador' as const };
    }

    const arb = arbs.find((a) => normalizar(a.email) === normalizar(u) && (a.clave ?? '') === c);
    if (arb) {
      if (arb.estado === 'rechazado' || arb.estado === 'suspendido') {
        return { ok: false, error: 'Tu perfil de árbitro no está habilitado. Contactá al administrador.' };
      }
      setSession(
        localV3.setSession({
          rol: 'arbitro',
          adminId: null,
          adminNombre: '',
          arbitroId: arb.id,
          organizadorId: null,
        }),
      );
      return { ok: true, rol: 'arbitro' as const };
    }

    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }, []);

  const registrarOrganizador = useCallback(
    async (input: NuevoOrganizador) => {
      // La cuenta queda pendiente de aprobación y no inicia sesión todavía.
      const org = await dbV3.crearOrganizador(input);
      await refresh();
      return org;
    },
    [refresh],
  );

  const salir = useCallback(() => {
    setSession(localV3.setSession({ rol: null, adminId: null, adminNombre: '', arbitroId: null, organizadorId: null }));
  }, []);

  const crearArbitro = useCallback(
    async (input: NuevoArbitro) => {
      const arbitro = await dbV3.crearArbitro(input);
      setSession(
        localV3.setSession({
          rol: 'arbitro',
          adminId: null,
          arbitroId: arbitro.id,
          adminNombre: '',
          organizadorId: null,
        }),
      );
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

  const actualizarOrganizador = useCallback(
    async (organizadorId: string, patch: Partial<OrganizadorCuenta>) => {
      await dbV3.actualizarOrganizador(organizadorId, patch);
      await refresh();
    },
    [refresh],
  );

  const cambiarEstadoOrganizador = useCallback(
    async (organizadorId: string, estado: EstadoArbitro) => {
      await dbV3.cambiarEstadoOrganizador(organizadorId, estado);
      await refresh();
    },
    [refresh],
  );

  const crearAdministrador = useCallback(
    async (input: NuevoAdministrador) => {
      if (session.rol !== 'admin') throw new Error('Solo un administrador puede crear otros administradores.');
      const administrador = await dbV3.crearAdministrador(input);
      await refresh();
      return administrador;
    },
    [refresh, session.rol],
  );

  const actualizarAdministrador = useCallback(
    async (administradorId: string, patch: Partial<AdministradorCuenta>) => {
      if (session.rol !== 'admin') throw new Error('Solo un administrador puede editar otras cuentas.');
      if (administradorId === session.adminId && patch.estado === 'suspendido') {
        throw new Error('No podés suspender tu propia cuenta.');
      }
      if (patch.estado === 'suspendido') {
        const objetivo = administradores.find((item) => item.id === administradorId);
        const activos = administradores.filter((item) => item.estado === 'activo');
        if (objetivo?.estado === 'activo' && activos.length <= 1) {
          throw new Error('Tiene que quedar al menos un administrador activo.');
        }
      }
      await dbV3.actualizarAdministrador(administradorId, patch);
      await refresh();
    },
    [administradores, refresh, session.adminId, session.rol],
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

  const crearTorneo = useCallback(
    async (nombre: string) => {
      const torneo = await dbV3.crearTorneo(nombre);
      await refresh();
      return torneo;
    },
    [refresh],
  );

  const value = useMemo<V3State>(
    () => ({
      session,
      administradores,
      arbitros,
      organizadores,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      torneos,
      listo,
      error,
      remoto: isSupabaseConfigured,
      refresh,
      login,
      registrarOrganizador,
      salir,
      crearArbitro,
      actualizarArbitro,
      cambiarEstadoArbitro,
      actualizarOrganizador,
      cambiarEstadoOrganizador,
      crearAdministrador,
      actualizarAdministrador,
      crearJornada,
      postularse,
      elegir,
      confirmar,
      cancelarAsignacion,
      cerrarJornada,
      calificarOrganizador,
      calificarArbitro,
      alternarFijo,
      crearTorneo,
    }),
    [
      session,
      administradores,
      arbitros,
      organizadores,
      jornadas,
      postulaciones,
      asignaciones,
      calificaciones,
      fijos,
      torneos,
      listo,
      error,
      refresh,
      login,
      registrarOrganizador,
      salir,
      crearArbitro,
      actualizarArbitro,
      cambiarEstadoArbitro,
      actualizarOrganizador,
      cambiarEstadoOrganizador,
      crearAdministrador,
      actualizarAdministrador,
      crearJornada,
      postularse,
      elegir,
      confirmar,
      cancelarAsignacion,
      cerrarJornada,
      calificarOrganizador,
      calificarArbitro,
      alternarFijo,
      crearTorneo,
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
