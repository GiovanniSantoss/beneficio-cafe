import { useCallback, useEffect, useState } from "react";
import { sileo } from "sileo";

import { apiJson } from "../api/client";

const REFRESCO_MS = 10_000;

const MOTIVOS = {
  LOGOUT: "Cierre de sesión",
  REEMPLAZADA: "Reemplazada por otro ingreso",
  CIERRE_FORZADO: "Cierre forzado por el dueño",
  EXPIRADA: "Expiró por inactividad",
  USUARIO_ELIMINADO: "Usuario eliminado",
  CONTRASENA_CAMBIADA: "Contraseña cambiada",
};

function normalizarRol(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function formatearRol(rol) {
  const clave = normalizarRol(rol);

  if (clave === "dueno") return "Dueño";
  if (clave === "administrador") return "Administrador";
  if (clave === "recepcionista") return "Recepcionista";

  return rol || "—";
}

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

function haceCuanto(valor) {
  if (!valor) return "";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) return "";

  const segundos = Math.max(0, Math.floor((Date.now() - fecha.getTime()) / 1000));

  if (segundos < 60) return "hace unos segundos";

  const minutos = Math.floor(segundos / 60);

  if (minutos < 60) return `hace ${minutos} min`;

  const horas = Math.floor(minutos / 60);

  if (horas < 24) return `hace ${horas} h`;

  return `hace ${Math.floor(horas / 24)} d`;
}

async function obtenerSesionesActivas() {
  const datos = await apiJson("/sesiones");

  return Array.isArray(datos) ? datos : [];
}

async function obtenerHistorial() {
  const datos = await apiJson("/sesiones/historial?limite=100");

  return Array.isArray(datos) ? datos : [];
}

export default function SesionesPanel() {
  const [vista, setVista] = useState("activas");
  const [sesiones, setSesiones] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

  const cargarActivas = useCallback(async (silencioso = false) => {
    try {
      setSesiones(await obtenerSesionesActivas());
      setUltimaActualizacion(new Date());
      setError(null);
    } catch (err) {
      if (!silencioso) setError(err.message);
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  const cargarHistorial = useCallback(async () => {
    try {
      setHistorial(await obtenerHistorial());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    if (vista === "historial") {
      obtenerHistorial()
        .then((datos) => {
          if (cancelado) return;
          setHistorial(datos);
          setError(null);
        })
        .catch((err) => {
          if (!cancelado) setError(err.message);
        })
        .finally(() => {
          if (!cancelado) setCargando(false);
        });

      return () => {
        cancelado = true;
      };
    }

    obtenerSesionesActivas()
      .then((datos) => {
        if (cancelado) return;
        setSesiones(datos);
        setUltimaActualizacion(new Date());
        setError(null);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    const intervalo = setInterval(
      () => cargarActivas(true),
      REFRESCO_MS,
    );

    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [vista, cargarActivas]);

  const pedirCierre = (sesion) => {
    setConfirmacion({
      titulo: "Cerrar sesión remota",
      mensaje: `Se cerrará la sesión de @${sesion.username} en ${
        describirDispositivo(sesion.userAgent)
      } (${sesion.ip || "IP no disponible"}). El usuario será desconectado en unos segundos.`,
      accion: async () => {
        await apiJson(`/sesiones/${sesion.idSesion}`, { method: "DELETE" });
        await cargarActivas(true);
      },
    });
  };

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) return;

    const accion = confirmacion.accion;
    setConfirmacion(null);
    setProcesando(true);

    try {
      await accion();
      sileo.success({
        title: "Sesión cerrada",
        description: "El usuario será desconectado en unos segundos.",
        position: "top-center",
      });
    } catch (err) {
      sileo.error({
        title: "No se pudo cerrar la sesión",
        description: err.message,
        position: "top-center",
      });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="sesiones-panel">
      <div className="usuarios-barra">
        <div className="usuarios-tabs">
          <button
            type="button"
            className={`usuarios-tab ${vista === "activas" ? "activa" : ""}`}
            onClick={() => {
              if (vista === "activas") return;
              setCargando(true);
              setVista("activas");
            }}
          >
            Activas
            {sesiones.length > 0 && vista === "activas" && (
              <span className="usuarios-contador">{sesiones.length}</span>
            )}
          </button>
          <button
            type="button"
            className={`usuarios-tab ${vista === "historial" ? "activa" : ""}`}
            onClick={() => {
              if (vista === "historial") return;
              setCargando(true);
              setVista("historial");
            }}
          >
            Historial
          </button>
        </div>

        <div className="sesiones-refresco">
          {vista === "activas" && ultimaActualizacion && (
            <span>Actualizado {haceCuanto(ultimaActualizacion)}</span>
          )}
          <button
            type="button"
            className="btn-details"
            onClick={() => {
              setCargando(true);
              setError(null);
              if (vista === "activas") {
                cargarActivas();
              } else {
                cargarHistorial();
              }
            }}
            disabled={cargando}
          >
            Actualizar
          </button>
        </div>
      </div>

      {vista === "activas" && (
        <p className="usuarios-subtitulo">
          Solo puede haber una sesión activa por cuenta. Desde aquí puedes
          detectar accesos extraños y cerrarlos.
        </p>
      )}

      {error && <div className="usuarios-error">{error}</div>}

      {cargando ? (
        <div className="usuarios-vacio">Cargando sesiones…</div>
      ) : vista === "activas" ? (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Inicio</th>
                <th>Última actividad</th>
                <th>IP</th>
                <th>Equipo</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {sesiones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="usuarios-vacio">
                    No hay sesiones activas.
                  </td>
                </tr>
              ) : (
                sesiones.map((sesion) => (
                  <tr key={sesion.idSesion}>
                    <td>
                      <strong>
                        {sesion.nombreCompleto || sesion.username || "—"}
                      </strong>
                      <div className="sesion-dispositivo">
                        @{sesion.username || "—"}
                        {sesion.actual && (
                          <span className="badge-yo">Sesión actual</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`badge-rol ${normalizarRol(sesion.rol)}`}>
                        {formatearRol(sesion.rol)}
                      </span>
                    </td>
                    <td>{formatearFecha(sesion.fechaInicio)}</td>
                    <td>
                      {formatearFecha(sesion.ultimaActividad)}
                      <div className="sesion-dispositivo">
                        {haceCuanto(sesion.ultimaActividad)}
                      </div>
                    </td>
                    <td>{sesion.ip || "—"}</td>
                    <td>{describirDispositivo(sesion.userAgent)}</td>
                    <td>
                      {sesion.actual ? (
                        <span className="sesion-dispositivo">
                          Tu propia sesión
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => pedirCierre(sesion)}
                          disabled={procesando}
                        >
                          Cerrar sesión
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Inicio</th>
                <th>Cierre</th>
                <th>Motivo</th>
                <th>Cerrada por</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {historial.length === 0 ? (
                <tr>
                  <td colSpan={6} className="usuarios-vacio">
                    Todavía no hay sesiones cerradas.
                  </td>
                </tr>
              ) : (
                historial.map((sesion) => (
                  <tr key={sesion.idSesion}>
                    <td>
                      <strong>{sesion.username || "—"}</strong>
                      <div className="sesion-dispositivo">
                        {sesion.nombreCompleto || ""}
                      </div>
                    </td>
                    <td>{formatearFecha(sesion.fechaInicio)}</td>
                    <td>{formatearFecha(sesion.fechaCierre)}</td>
                    <td>
                      {MOTIVOS[sesion.motivoCierre] ||
                        sesion.motivoCierre ||
                        "—"}
                    </td>
                    <td>{sesion.cerradaPor ? `@${sesion.cerradaPor}` : "—"}</td>
                    <td>{sesion.ip || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {confirmacion && (
        <div className="modal-overlay">
          <div className="modal modal-confirmacion">
            <h2>{confirmacion.titulo}</h2>
            <p>{confirmacion.mensaje}</p>
            <div className="form-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setConfirmacion(null)}
                disabled={procesando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={ejecutarConfirmacion}
                disabled={procesando}
              >
                {procesando ? "Cerrando…" : "Cerrar sesión"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
