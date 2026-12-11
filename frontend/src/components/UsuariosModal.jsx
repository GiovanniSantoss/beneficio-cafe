import { useCallback, useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";

import EmpleadosPanel from "./EmpleadosPanel";
import SesionesPanel from "./SesionesPanel";
import { apiJson } from "../api/client";
import { useAuth } from "../auth/useAuth";

const ROLES_GESTIONABLES = [
  { valor: "administrador", etiqueta: "Administrador" },
  { valor: "recepcionista", etiqueta: "Recepcionista" },
];

const FILTROS = [
  { valor: "ACTIVOS", etiqueta: "Activos" },
  { valor: "ELIMINADOS", etiqueta: "Eliminados" },
  { valor: "TODOS", etiqueta: "Todos" },
];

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

  return fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function obtenerIniciales(nombre, apellido, username) {
  const partes = [nombre, apellido]
    .map((parte) => String(parte || "").trim())
    .filter(Boolean);

  if (partes.length > 0) {
    return partes
      .map((parte) => parte.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  return String(username || "?").trim().charAt(0).toUpperCase() || "?";
}

function formularioInicial() {
  return {
    modo: "crear",
    id: null,
    username: "",
    nombre: "",
    apellido: "",
    password: "",
    rol: "recepcionista",
  };
}

async function obtenerUsuarios() {
  const datos = await apiJson("/usuarios?incluirEliminados=true");

  return Array.isArray(datos) ? datos : [];
}

function CuentasPanel() {
  const { usuario: actual } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState("ACTIVOS");

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [confirmacion, setConfirmacion] = useState(null);
  const [procesando, setProcesando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setUsuarios(await obtenerUsuarios());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    obtenerUsuarios()
      .then((datos) => {
        if (cancelado) return;
        setUsuarios(datos);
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
  }, []);

  const visibles = useMemo(() => {
    return usuarios.filter((usuario) => {
      const eliminado = usuario.fechaBaja != null || !usuario.activo;

      if (filtro === "ACTIVOS") return !eliminado;
      if (filtro === "ELIMINADOS") return eliminado;

      return true;
    });
  }, [usuarios, filtro]);

  const activos = useMemo(
    () =>
      usuarios.filter(
        (usuario) => usuario.activo && usuario.fechaBaja == null,
      ).length,
    [usuarios],
  );

  const esUsuarioActual = (usuario) =>
    usuario.idUsuario === actual?.idUsuario;

  const esDueno = (usuario) => normalizarRol(usuario.rol) === "dueno";

  const abrirCrear = () => setFormulario(formularioInicial());

  const abrirEditar = (usuario) => {
    setFormulario({
      modo: "editar",
      id: usuario.idUsuario,
      username: usuario.username || "",
      nombre: usuario.nombre || "",
      apellido: usuario.apellido || "",
      password: "",
      rol: normalizarRol(usuario.rol),
    });
  };

  const cerrarFormulario = () => {
    if (!guardando) setFormulario(null);
  };

  const actualizarCampo = (campo, valor) => {
    setFormulario((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  const guardar = async (evento) => {
    evento.preventDefault();

    if (!formulario) return;

    const username = formulario.username.trim();
    const nombre = formulario.nombre.trim();

    if (!username || !nombre) {
      sileo.warning({
        title: "Campos incompletos",
        description: "El usuario y el nombre son obligatorios.",
        position: "top-center",
      });
      return;
    }

    if (formulario.modo === "crear" && formulario.password.length < 8) {
      sileo.warning({
        title: "Contraseña muy corta",
        description: "La contraseña debe tener al menos 8 caracteres.",
        position: "top-center",
      });
      return;
    }

    if (
      formulario.modo === "editar" &&
      formulario.password &&
      formulario.password.length < 8
    ) {
      sileo.warning({
        title: "Contraseña muy corta",
        description: "La nueva contraseña debe tener al menos 8 caracteres.",
        position: "top-center",
      });
      return;
    }

    setGuardando(true);

    try {
      if (formulario.modo === "crear") {
        await apiJson("/usuarios", {
          method: "POST",
          body: JSON.stringify({
            username,
            password: formulario.password,
            nombre,
            apellido: formulario.apellido.trim(),
            rol: formulario.rol,
          }),
        });

        sileo.success({
          title: "Usuario creado",
          description: `La cuenta @${username} ya puede iniciar sesión.`,
          position: "top-center",
        });
      } else {
        await apiJson(`/usuarios/${formulario.id}`, {
          method: "PUT",
          body: JSON.stringify({
            username,
            password: formulario.password || null,
            nombre,
            apellido: formulario.apellido.trim(),
            rol: formulario.rol,
          }),
        });

        const original = usuarios.find(
          (usuario) => usuario.idUsuario === formulario.id,
        );

        const rolOriginal = normalizarRol(original?.rol);

        if (
          original &&
          !esDueno(original) &&
          formulario.rol !== rolOriginal
        ) {
          await apiJson(`/usuarios/${formulario.id}/rol`, {
            method: "PUT",
            body: JSON.stringify({ rol: formulario.rol }),
          });
        }

        sileo.success({
          title: "Usuario actualizado",
          description: "Los cambios se guardaron correctamente.",
          position: "top-center",
        });
      }

      setFormulario(null);
      await cargar();
    } catch (err) {
      sileo.error({
        title: "No se pudo guardar el usuario",
        description: err.message,
        position: "top-center",
      });
    } finally {
      setGuardando(false);
    }
  };

  const pedirEliminar = (usuario) => {
    setConfirmacion({
      titulo: "Eliminar usuario",
      mensaje:
        `La cuenta @${usuario.username} se desactivará y se cerrará su sesión. ` +
        "Sus recepciones y evaluaciones se conservan en el historial.",
      textoAccion: "Eliminar usuario",
      accion: async () => {
        await apiJson(`/usuarios/${usuario.idUsuario}`, {
          method: "DELETE",
        });
        await cargar();
      },
    });
  };

  const pedirReactivar = (usuario) => {
    setConfirmacion({
      titulo: "Reactivar usuario",
      mensaje: `La cuenta @${usuario.username} podrá volver a iniciar sesión con su misma contraseña.`,
      textoAccion: "Reactivar usuario",
      accion: async () => {
        await apiJson(`/usuarios/${usuario.idUsuario}/reactivar`, {
          method: "POST",
        });
        await cargar();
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
        title: "Listo",
        description: "La operación se completó correctamente.",
        position: "top-center",
      });
    } catch (err) {
      sileo.error({
        title: "No se pudo completar la operación",
        description: err.message,
        position: "top-center",
      });
    } finally {
      setProcesando(false);
    }
  };

  if (formulario) {
    return (
      <div className="usuarios-panel">
        <button
          type="button"
          className="usuarios-volver"
          onClick={cerrarFormulario}
          disabled={guardando}
        >
          ← Volver a cuentas
        </button>

        <h3 className="usuarios-titulo-panel">
          {formulario.modo === "crear" ? "Nuevo usuario" : "Editar usuario"}
        </h3>

        <form className="usuarios-form usuarios-form-panel" onSubmit={guardar}>
          <div className="usuarios-form-fila">
            <div className="form-group">
              <label>Usuario</label>
              <input
                type="text"
                value={formulario.username}
                onChange={(evento) =>
                  actualizarCampo("username", evento.target.value)
                }
                placeholder="Ej. maria.lopez"
                autoComplete="off"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label>Rol</label>
              <select
                value={formulario.rol}
                onChange={(evento) =>
                  actualizarCampo("rol", evento.target.value)
                }
                disabled={
                  formulario.modo === "editar" &&
                  (formulario.id === actual?.idUsuario ||
                    normalizarRol(
                      usuarios.find(
                        (usuario) => usuario.idUsuario === formulario.id,
                      )?.rol,
                    ) === "dueno")
                }
              >
                {formulario.modo === "editar" &&
                  normalizarRol(
                    usuarios.find(
                      (usuario) => usuario.idUsuario === formulario.id,
                    )?.rol,
                  ) === "dueno" && <option value="dueno">Dueño</option>}

                {ROLES_GESTIONABLES.map((rol) => (
                  <option key={rol.valor} value={rol.valor}>
                    {rol.etiqueta}
                  </option>
                ))}
              </select>

              {formulario.modo === "editar" &&
                (formulario.id === actual?.idUsuario ||
                  normalizarRol(
                    usuarios.find(
                      (usuario) => usuario.idUsuario === formulario.id,
                    )?.rol,
                  ) === "dueno") && (
                  <small className="usuarios-ayuda">
                    El rol del dueño no se puede modificar.
                  </small>
                )}
            </div>
          </div>

          <div className="usuarios-form-fila">
            <div className="form-group">
              <label>Nombre</label>
              <input
                type="text"
                value={formulario.nombre}
                onChange={(evento) =>
                  actualizarCampo("nombre", evento.target.value)
                }
                placeholder="Nombre"
              />
            </div>

            <div className="form-group">
              <label>Apellido</label>
              <input
                type="text"
                value={formulario.apellido}
                onChange={(evento) =>
                  actualizarCampo("apellido", evento.target.value)
                }
                placeholder="Apellido"
              />
            </div>
          </div>

          <div className="form-group">
            <label>
              {formulario.modo === "crear"
                ? "Contraseña"
                : "Nueva contraseña (opcional)"}
            </label>
            <input
              type="password"
              value={formulario.password}
              onChange={(evento) =>
                actualizarCampo("password", evento.target.value)
              }
              placeholder={
                formulario.modo === "crear"
                  ? "Mínimo 8 caracteres"
                  : "Déjala vacía para conservarla"
              }
              autoComplete="new-password"
            />
            {formulario.modo === "editar" && (
              <small className="usuarios-ayuda">
                Si la cambias, se cerrará la sesión abierta del usuario.
              </small>
            )}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={cerrarFormulario}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando
                ? "Guardando…"
                : formulario.modo === "crear"
                  ? "Crear usuario"
                  : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="usuarios-panel">
      <div className="usuarios-barra">
        <div className="usuarios-filtros">
          {FILTROS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              className={`usuarios-filtro ${
                filtro === opcion.valor ? "activo" : ""
              }`}
              onClick={() => setFiltro(opcion.valor)}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={abrirCrear}
          disabled={cargando}
        >
          Nuevo usuario
        </button>
      </div>

      <p className="usuarios-subtitulo">
        {activos} {activos === 1 ? "cuenta activa" : "cuentas activas"}. Solo el
        dueño puede crear cuentas y asignar permisos.
      </p>

      {error ? (
        <div className="usuarios-error">
          {error}
          <button
            type="button"
            className="btn-details"
            onClick={() => {
              setCargando(true);
              setError(null);
              cargar();
            }}
          >
            Reintentar
          </button>
        </div>
      ) : cargando ? (
        <div className="usuarios-vacio">Cargando usuarios…</div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Creado</th>
                <th>Baja</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="usuarios-vacio">
                    {filtro === "ELIMINADOS"
                      ? "No hay usuarios eliminados."
                      : "No hay usuarios para mostrar."}
                  </td>
                </tr>
              ) : (
                visibles.map((usuario) => {
                  const eliminado =
                    usuario.fechaBaja != null || !usuario.activo;
                  const propio = esUsuarioActual(usuario);
                  const dueno = esDueno(usuario);

                  return (
                    <tr key={usuario.idUsuario}>
                      <td>
                        <div className="usuario-celda">
                          <span className="usuario-avatar">
                            {obtenerIniciales(
                              usuario.nombre,
                              usuario.apellido,
                              usuario.username,
                            )}
                          </span>
                          <div>
                            <strong>
                              {[usuario.nombre, usuario.apellido]
                                .filter(Boolean)
                                .join(" ") || usuario.username}
                            </strong>
                            <div className="usuario-detalle">
                              @{usuario.username}
                              {propio && (
                                <span className="badge-yo">Tu cuenta</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge-rol ${normalizarRol(usuario.rol)}`}
                        >
                          {formatearRol(usuario.rol)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge-estado ${
                            eliminado ? "inactivo" : "activo"
                          }`}
                        >
                          {eliminado ? "Eliminado" : "Activo"}
                        </span>
                      </td>
                      <td>{formatearFecha(usuario.fechaCreacion)}</td>
                      <td>{formatearFecha(usuario.fechaBaja)}</td>
                      <td className="acciones-usuarios">
                        {eliminado ? (
                          <>
                            <button
                              type="button"
                              className="btn-reactivar"
                              onClick={() => pedirReactivar(usuario)}
                              disabled={procesando}
                            >
                              Reactivar
                            </button>
                            {usuario.motivoBaja && (
                              <span
                                className="usuario-detalle"
                                title={usuario.motivoBaja}
                              >
                                {usuario.motivoBaja}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-edit"
                              onClick={() => abrirEditar(usuario)}
                              disabled={procesando}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={() => pedirEliminar(usuario)}
                              disabled={procesando || propio || dueno}
                              title={
                                propio
                                  ? "No puedes eliminar tu propia cuenta."
                                  : dueno
                                    ? "La cuenta del dueño no se puede eliminar."
                                    : undefined
                              }
                            >
                              Eliminar
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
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
                {procesando ? "Procesando…" : confirmacion.textoAccion}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UsuariosModal({
  pestanaInicial = "cuentas",
  onCerrar,
}) {
  const { usuario } = useAuth();
  const rol = normalizarRol(usuario?.rol);
  const esDueno = rol === "dueno" || rol === "propietario";

  const pestanas = esDueno
    ? [
        { id: "cuentas", etiqueta: "Cuentas" },
        { id: "sesiones", etiqueta: "Conectados" },
        { id: "empleados", etiqueta: "Empleados" },
      ]
    : [{ id: "empleados", etiqueta: "Empleados" }];

  const [pestana, setPestana] = useState(() => {
    if (pestanas.some((opcion) => opcion.id === pestanaInicial)) {
      return pestanaInicial;
    }

    return pestanas[0].id;
  });

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, []);

  useEffect(() => {
    const alPresionarTecla = (evento) => {
      if (evento.key === "Escape") {
        onCerrar?.();
      }
    };

    document.addEventListener("keydown", alPresionarTecla);

    return () => {
      document.removeEventListener("keydown", alPresionarTecla);
    };
  }, [onCerrar]);

  return (
    <div
      className="modal-overlay modal-usuarios-overlay"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) {
          onCerrar?.();
        }
      }}
    >
      <div
        className="modal modal-usuarios"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-usuarios-titulo"
      >
        <div className="modal-usuarios-header">
          <div>
            <h2 id="modal-usuarios-titulo">
              {esDueno ? "Usuarios" : "Empleados"}
            </h2>
            <p className="usuarios-subtitulo">
              {esDueno
                ? "Cuentas de acceso, sesiones conectadas y personal registrado."
                : "Personal registrado para las recepciones."}
            </p>
          </div>

          <button
            type="button"
            className="modal-close modal-usuarios-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar"
            autoFocus
          >
            ×
          </button>
        </div>

        {pestanas.length > 1 && (
          <div className="modal-usuarios-tabs">
            <div className="usuarios-tabs">
              {pestanas.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  className={`usuarios-tab ${
                    pestana === opcion.id ? "activa" : ""
                  }`}
                  onClick={() => setPestana(opcion.id)}
                >
                  {opcion.etiqueta}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="modal-usuarios-body">
          {pestana === "cuentas" && esDueno && <CuentasPanel />}
          {pestana === "sesiones" && esDueno && <SesionesPanel />}
          {pestana === "empleados" && <EmpleadosPanel />}
        </div>
      </div>
    </div>
  );
}
