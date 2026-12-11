import { useCallback, useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";

import { apiJson } from "../api/client";

const FILTROS = [
  { valor: "ACTIVOS", etiqueta: "Activos" },
  { valor: "ELIMINADOS", etiqueta: "Eliminados" },
  { valor: "TODOS", etiqueta: "Todos" },
];

function obtenerIniciales(nombre, apellido) {
  const partes = [nombre, apellido]
    .map((parte) => String(parte || "").trim())
    .filter(Boolean);

  if (partes.length === 0) return "?";

  return partes
    .map((parte) => parte.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formularioInicial() {
  return {
    modo: "crear",
    id: null,
    nombre: "",
    apellido: "",
    puesto: "",
    telefono: "",
  };
}

async function obtenerEmpleados() {
  const datos = await apiJson("/empleados");

  return Array.isArray(datos) ? datos : [];
}

function notificarCambio() {
  window.dispatchEvent(new Event("beneficio:empleados-actualizados"));
}

export default function EmpleadosPanel() {
  const [empleados, setEmpleados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState("ACTIVOS");

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [confirmacion, setConfirmacion] = useState(null);
  const [procesando, setProcesando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setEmpleados(await obtenerEmpleados());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    obtenerEmpleados()
      .then((datos) => {
        if (cancelado) return;
        setEmpleados(datos);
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
    return empleados.filter((empleado) => {
      const eliminado = empleado.activo === false;

      if (filtro === "ACTIVOS") return !eliminado;
      if (filtro === "ELIMINADOS") return eliminado;

      return true;
    });
  }, [empleados, filtro]);

  const activos = useMemo(
    () => empleados.filter((empleado) => empleado.activo !== false).length,
    [empleados],
  );

  const abrirCrear = () => setFormulario(formularioInicial());

  const abrirEditar = (empleado) => {
    setFormulario({
      modo: "editar",
      id: empleado.idEmpleado,
      nombre: empleado.nombre || "",
      apellido: empleado.apellido || "",
      puesto: empleado.puesto || "",
      telefono: empleado.telefono || "",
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

    const nombre = formulario.nombre.trim();

    if (!nombre) {
      sileo.warning({
        title: "Falta el nombre",
        description: "El nombre del empleado es obligatorio.",
        position: "top-center",
      });
      return;
    }

    setGuardando(true);

    try {
      const cuerpo = {
        nombre,
        apellido: formulario.apellido.trim(),
        puesto: formulario.puesto.trim(),
        telefono: formulario.telefono.trim(),
      };

      if (formulario.modo === "crear") {
        await apiJson("/empleados", {
          method: "POST",
          body: JSON.stringify({ ...cuerpo, activo: true }),
        });

        sileo.success({
          title: "Empleado registrado",
          description: `${nombre} ya aparece en el selector de recepciones.`,
          position: "top-center",
        });
      } else {
        const original = empleados.find(
          (empleado) => empleado.idEmpleado === formulario.id,
        );

        await apiJson(`/empleados/${formulario.id}`, {
          method: "PUT",
          body: JSON.stringify({
            ...cuerpo,
            activo: original?.activo !== false,
          }),
        });

        sileo.success({
          title: "Empleado actualizado",
          description: "Los cambios se guardaron correctamente.",
          position: "top-center",
        });
      }

      notificarCambio();
      setFormulario(null);
      await cargar();
    } catch (err) {
      sileo.error({
        title: "No se pudo guardar el empleado",
        description: err.message,
        position: "top-center",
      });
    } finally {
      setGuardando(false);
    }
  };

  const pedirEliminar = (empleado) => {
    setConfirmacion({
      titulo: "Eliminar empleado",
      mensaje:
        `El empleado ${empleado.nombre} ${empleado.apellido || ""} dejará de ` +
        "aparecer en las recepciones nuevas. Sus recepciones y procesos " +
        "anteriores se conservan en el historial y puedes reactivarlo después.",
      textoAccion: "Eliminar empleado",
      accion: async () => {
        await apiJson(`/empleados/${empleado.idEmpleado}`, {
          method: "DELETE",
        });
        notificarCambio();
        await cargar();
      },
    });
  };

  const reactivar = async (empleado) => {
    setProcesando(true);

    try {
      await apiJson(`/empleados/reactivar/${empleado.idEmpleado}`, {
        method: "PUT",
      });

      sileo.success({
        title: "Empleado reactivado",
        description: `${empleado.nombre} vuelve a estar disponible en recepciones.`,
        position: "top-center",
      });

      notificarCambio();
      await cargar();
    } catch (err) {
      sileo.error({
        title: "No se pudo reactivar el empleado",
        description: err.message,
        position: "top-center",
      });
    } finally {
      setProcesando(false);
    }
  };

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) return;

    const accion = confirmacion.accion;
    setConfirmacion(null);
    setProcesando(true);

    try {
      await accion();
      sileo.success({
        title: "Empleado eliminado",
        description: "Puedes reactivarlo cuando quieras.",
        position: "top-center",
      });
    } catch (err) {
      sileo.error({
        title: "No se pudo eliminar el empleado",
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
          ← Volver a empleados
        </button>

        <h3 className="usuarios-titulo-panel">
          {formulario.modo === "crear" ? "Nuevo empleado" : "Editar empleado"}
        </h3>

        <form className="usuarios-form usuarios-form-panel" onSubmit={guardar}>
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
                autoComplete="off"
                autoFocus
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
                autoComplete="off"
              />
            </div>
          </div>

          <div className="usuarios-form-fila">
            <div className="form-group">
              <label>Puesto</label>
              <input
                type="text"
                value={formulario.puesto}
                onChange={(evento) =>
                  actualizarCampo("puesto", evento.target.value)
                }
                placeholder="Ej. Báscula"
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label>Teléfono</label>
              <input
                type="tel"
                value={formulario.telefono}
                onChange={(evento) =>
                  actualizarCampo("telefono", evento.target.value)
                }
                placeholder="Ej. 2291112233"
                autoComplete="off"
              />
            </div>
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
                  ? "Registrar empleado"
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
          Nuevo empleado
        </button>
      </div>

      <p className="usuarios-subtitulo">
        {activos} {activos === 1 ? "empleado activo" : "empleados activos"}. Se
        usan en el selector al registrar una recepción.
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
        <div className="usuarios-vacio">Cargando empleados…</div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Puesto</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="usuarios-vacio">
                    {filtro === "ELIMINADOS"
                      ? "No hay empleados eliminados."
                      : "No hay empleados para mostrar."}
                  </td>
                </tr>
              ) : (
                visibles.map((empleado) => {
                  const eliminado = empleado.activo === false;

                  return (
                    <tr key={empleado.idEmpleado}>
                      <td>
                        <div className="usuario-celda">
                          <span className="usuario-avatar">
                            {obtenerIniciales(
                              empleado.nombre,
                              empleado.apellido,
                            )}
                          </span>
                          <div>
                            <strong>
                              {[empleado.nombre, empleado.apellido]
                                .filter(Boolean)
                                .join(" ") || "Sin nombre"}
                            </strong>
                            <div className="usuario-detalle">
                              ID {empleado.idEmpleado}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{empleado.puesto || "—"}</td>
                      <td>{empleado.telefono || "—"}</td>
                      <td>
                        <span
                          className={`badge-estado ${
                            eliminado ? "inactivo" : "activo"
                          }`}
                        >
                          {eliminado ? "Eliminado" : "Activo"}
                        </span>
                      </td>
                      <td className="acciones-usuarios">
                        {eliminado ? (
                          <button
                            type="button"
                            className="btn-reactivar"
                            onClick={() => reactivar(empleado)}
                            disabled={procesando}
                          >
                            Reactivar
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-edit"
                              onClick={() => abrirEditar(empleado)}
                              disabled={procesando}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={() => pedirEliminar(empleado)}
                              disabled={procesando}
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
                {procesando ? "Eliminando…" : confirmacion.textoAccion}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
