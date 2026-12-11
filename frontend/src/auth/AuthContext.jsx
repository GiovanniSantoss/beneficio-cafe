import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  TOKEN_KEY,
  apiFetch,
  apiLogin,
  getToken,
  setToken,
} from "../api/client";
import { AuthContext } from "./context";

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const cerrarLocal = useCallback(() => {
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    let activo = true;

    const restaurar = async () => {
      if (!getToken()) {
        if (activo) setCargando(false);
        return;
      }

      try {
        const respuesta = await apiFetch("/auth/me");

        if (!activo) return;

        if (respuesta.ok) {
          setUsuario(await respuesta.json());
        } else {
          cerrarLocal();
        }
      } catch {
        if (activo) cerrarLocal();
      } finally {
        if (activo) setCargando(false);
      }
    };

    restaurar();

    const alCerrarSesion = () => {
      if (activo) cerrarLocal();
    };

    const alCambiarStorage = (evento) => {
      if (evento.key === TOKEN_KEY && !evento.newValue) {
        cerrarLocal();
      }
    };

    window.addEventListener("beneficio:sesion-cerrada", alCerrarSesion);
    window.addEventListener("storage", alCambiarStorage);

    return () => {
      activo = false;
      window.removeEventListener("beneficio:sesion-cerrada", alCerrarSesion);
      window.removeEventListener("storage", alCambiarStorage);
    };
  }, [cerrarLocal]);

  /**
   * Mientras haya sesión, confirmar cada pocos segundos que el token sigue
   * vigente. Así el usuario es expulsado en cuanto el dueño cierra su sesión
   * desde el panel de conectados, sin esperar a que haga una petición.
   * El endpoint /auth/estado no renueva la actividad: una pestaña inactiva
   * sigue expirando por inactividad.
   */
  useEffect(() => {
    if (!usuario) return undefined;

    let activo = true;
    let verificando = false;
    let controladorActual = null;

    const verificar = async () => {
      if (!activo || verificando) return;

      if (!getToken()) {
        cerrarLocal();
        return;
      }

      if (
        document.visibilityState &&
        document.visibilityState !== "visible"
      ) {
        return;
      }

      verificando = true;
      const controlador = new AbortController();
      controladorActual = controlador;
      const temporizador = setTimeout(() => controlador.abort(), 6_000);

      try {
        const respuesta = await apiFetch("/auth/estado", {
          signal: controlador.signal,
        });

        if (activo && respuesta.status === 401) {
          cerrarLocal();
        }
      } catch {
        // Sin conexión o tiempo agotado: no cerramos la sesión.
      } finally {
        clearTimeout(temporizador);
        if (controladorActual === controlador) controladorActual = null;
        verificando = false;
      }
    };

    const alVolverVisible = () => {
      if (document.visibilityState === "visible") verificar();
    };

    const intervalo = setInterval(verificar, 15_000);

    document.addEventListener("visibilitychange", alVolverVisible);
    window.addEventListener("focus", verificar);

    return () => {
      activo = false;
      clearInterval(intervalo);
      controladorActual?.abort();
      document.removeEventListener("visibilitychange", alVolverVisible);
      window.removeEventListener("focus", verificar);
    };
  }, [usuario, cerrarLocal]);

  const login = useCallback(async (datos) => {
    const resultado = await apiLogin(datos);

    if (resultado.conflicto) {
      return resultado;
    }

    setToken(resultado.token);
    setUsuario(resultado.usuario);

    return resultado;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Aunque falle la red, la sesión local debe cerrarse.
    }

    cerrarLocal();
  }, [cerrarLocal]);

  const valor = useMemo(
    () => ({ usuario, cargando, login, logout, cerrarLocal }),
    [usuario, cargando, login, logout, cerrarLocal],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
