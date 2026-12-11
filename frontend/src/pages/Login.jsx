import "../styles/login.css";
import { useState } from "react";
import { sileo } from "sileo";

import { useAuth } from "../auth/useAuth";

function formatearFecha(valor) {
  if (!valor) return "—";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) return "—";

  return fecha.toLocaleString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describirDispositivo(userAgent) {
  if (!userAgent) return "Dispositivo desconocido";

  const ua = userAgent.toLowerCase();

  let navegador = "Navegador";

  if (ua.includes("edg/")) navegador = "Edge";
  else if (ua.includes("chrome/")) navegador = "Chrome";
  else if (ua.includes("firefox/")) navegador = "Firefox";
  else if (ua.includes("safari/")) navegador = "Safari";

  let sistema = "";

  if (ua.includes("windows")) sistema = "Windows";
  else if (ua.includes("mac os")) sistema = "macOS";
  else if (ua.includes("android")) sistema = "Android";
  else if (ua.includes("iphone") || ua.includes("ipad")) sistema = "iOS";
  else if (ua.includes("linux")) sistema = "Linux";

  return sistema ? `${navegador} en ${sistema}` : navegador;
}

export default function Login() {
  const { login } = useAuth();

  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [sesionActiva, setSesionActiva] = useState(null);
  const [reemplazando, setReemplazando] = useState(false);

  const ejecutarLogin = async (reemplazarSesion = false) => {
    try {
      if (reemplazarSesion) setReemplazando(true);
      else setCargando(true);

      const resultado = await login({
        username: usuario.trim(),
        password,
        reemplazarSesion,
      });

      if (resultado?.conflicto) {
        setSesionActiva(resultado.sesion);
        return;
      }

      setSesionActiva(null);
    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      let descripcion = "No se pudo conectar con el servidor.";

      if (error?.status === 401) {
        descripcion = error.message || "Usuario o contraseña incorrectos.";
      } else if (error?.status === 403) {
        descripcion =
          error.message || "La cuenta está desactivada o fue eliminada.";
      } else if (error?.message) {
        descripcion = error.message;
      }

      sileo.error({
        title: "No se pudo iniciar sesión",
        description: descripcion,
        position: "top-center",
      });
    } finally {
      setCargando(false);
      setReemplazando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!usuario.trim() || !password) {
      sileo.warning({
        title: "Campos incompletos",
        description: "Ingresa usuario y contraseña.",
        position: "top-center",
      });
      return;
    }

    await ejecutarLogin(false);
  };

  const cerrarSesionAnterior = async () => {
    if (!sesionActiva) return;
    await ejecutarLogin(true);
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Beneficio de Café</h1>
        <h2>Iniciar sesión</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Usuario</label>
            <input
              type="text"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Ingresa tu usuario"
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" disabled={cargando || reemplazando}>
            {cargando ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
      </div>

      {sesionActiva && (
        <div className="modal-overlay">
          <div className="modal sesion-activa-modal">
            <h2>Esta cuenta ya está conectada</h2>

            <p className="sesion-activa-texto">
              La cuenta <strong>@{sesionActiva.username}</strong> tiene una
              sesión abierta. Si no reconoces este equipo, cancela y avisa al
              dueño del sistema.
            </p>

            <div className="sesion-activa-info">
              <div>
                <span>Equipo</span>
                <strong>{describirDispositivo(sesionActiva.userAgent)}</strong>
              </div>
              <div>
                <span>IP</span>
                <strong>{sesionActiva.ip || "No disponible"}</strong>
              </div>
              <div>
                <span>Inicio de sesión</span>
                <strong>{formatearFecha(sesionActiva.fechaInicio)}</strong>
              </div>
              <div>
                <span>Última actividad</span>
                <strong>{formatearFecha(sesionActiva.ultimaActividad)}</strong>
              </div>
            </div>

            <div className="sesion-activa-acciones">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setSesionActiva(null)}
                disabled={reemplazando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={cerrarSesionAnterior}
                disabled={reemplazando}
              >
                {reemplazando
                  ? "Cerrando la sesión anterior..."
                  : "Cerrar la otra sesión e ingresar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
