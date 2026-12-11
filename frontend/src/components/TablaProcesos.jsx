import { useState } from "react";
import CalidadBadge from "./CalidadBadge";
import PanelCalidadLote from "./PanelCalidadLote";
import SelectorCalidad from "./SelectorCalidad";
import {
  ETAPAS,
  ETIQUETAS_ETAPA,
  formatoFechaCalidad,
} from "../utils/calidad";
import { apiFetch } from "../api/client";

const API = "http://localhost:8080";

const calificacionDeEtapa = (data, etapa) =>
  data?.resumen?.etapas?.find((e) => e.etapa === etapa)?.calificacion ??
  "BUENA";

export default function TablaProcesos({
  lotes,
  calidadesPorLote,
  onProcesar,
  onActualizar,
}) {
  const [detalleSeleccionado, setDetalleSeleccionado] = useState(null);
  const [detalleCalidad, setDetalleCalidad] = useState({
    data: null,
    loading: false,
    error: null,
  });

  const [reevaluacion, setReevaluacion] = useState({
    etapa: "ORO",
    calificacion: "BUENA",
    guardando: false,
    error: null,
  });

  const cerrarDetalle = () => {
    setDetalleSeleccionado(null);
    setDetalleCalidad({ data: null, loading: false, error: null });
  };

  const abrirDetalle = async (lote) => {
    if (detalleSeleccionado?.idLote === lote.idLote) {
      cerrarDetalle();
      return;
    }

    setDetalleSeleccionado(lote);
    setReevaluacion({
      etapa: "ORO",
      calificacion: "BUENA",
      guardando: false,
      error: null,
    });
    await cargarDetalleCalidad(lote.idLote);
  };

  const cargarDetalleCalidad = async (idLote) => {
    setDetalleCalidad({ data: null, loading: true, error: null });

    try {
      const res = await apiFetch(`${API}/calidad/lotes/${idLote}`);

      if (!res.ok) {
        throw new Error("No se pudo cargar la calidad del lote.");
      }

      const data = await res.json();
      setDetalleCalidad({ data, loading: false, error: null });

      if (data?.resumen) {
        setReevaluacion((r) => ({
          ...r,
          calificacion: calificacionDeEtapa(data, r.etapa),
        }));
      }
    } catch (error) {
      setDetalleCalidad({
        data: null,
        loading: false,
        error: error.message,
      });
    }
  };

  const cambiarEtapa = (etapa) =>
    setReevaluacion((r) => ({
      ...r,
      etapa,
      calificacion: calificacionDeEtapa(detalleCalidad.data, etapa),
    }));

  const guardarReevaluacion = async (e) => {
    e.preventDefault();

    if (!detalleSeleccionado) return;

    setReevaluacion((r) => ({ ...r, guardando: true, error: null }));

    try {
      const res = await apiFetch(
        `${API}/calidad/lotes/${detalleSeleccionado.idLote}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            etapa: reevaluacion.etapa,
            calificacion: reevaluacion.calificacion,
          }),
        },
      );

      if (!res.ok) {
        const mensaje = await res.text();
        throw new Error(mensaje || "No se pudo registrar la corrección.");
      }

      setReevaluacion((r) => ({
        ...r,
        guardando: false,
        error: null,
      }));

      await cargarDetalleCalidad(detalleSeleccionado.idLote);

      if (onActualizar) {
        await onActualizar();
      }
    } catch (error) {
      setReevaluacion((r) => ({
        ...r,
        guardando: false,
        error: error.message,
      }));
    }
  };

  const historial = detalleCalidad.data?.historial ?? [];

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>ID Lote</th>
            <th>Productor</th>
            <th>Etapa Café</th>
            <th>Calidad</th>
            <th>Peso Actual</th>
            <th>Fecha Recepción</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {lotes.map((lote) => {
            const etapaCafe = lote.estadoCafe;
            const estado = lote.estado;
            const calidad = calidadesPorLote?.get(lote.idLote);

            return (
              <tr key={lote.idLote}>
                <td>{lote.idLote}</td>

                <td>
                  {lote.recepcion?.productor?.nombre}{" "}
                  {lote.recepcion?.productor?.apellido}
                </td>

                <td>
                  <span className="celda-etapa">
                    <span className={`badge-etapa ${(etapaCafe ?? "").toLowerCase()}`}>
                      {etapaCafe}
                    </span>
                  </span>
                </td>

                <td>
                  <CalidadBadge
                    valor={calidad?.calidadFinal}
                    estado={calidad?.estadoCalidad}
                  />
                </td>

                <td>{lote.pesoActual ?? "—"} kg</td>

                <td>
                  {lote.recepcion?.fechaHora
                    ? new Date(lote.recepcion.fechaHora).toLocaleDateString()
                    : "—"}
                </td>

                <td>
                  <span className={`estado ${estado?.toLowerCase()}`}>
                    {estado}
                  </span>
                </td>

                <td className="actions actions-procesos">
                  {etapaCafe !== "ORO" && (
                    <button
                      className="btn-primary"
                      onClick={() => onProcesar(lote)}
                    >
                      Procesar
                    </button>
                  )}

                  {etapaCafe === "ORO" && (
                    <button
                      className="btn-details"
                      onClick={() => abrirDetalle(lote)}
                    >
                      {detalleSeleccionado?.idLote === lote.idLote
                        ? "Ocultar"
                        : "Ver más"}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {detalleSeleccionado && (
        <div className="detalle-overlay" onClick={cerrarDetalle}>
          <div
            className="detalle-card detalle-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="detalle-modal-cabecera">
              <h2>Detalle del Lote</h2>

              {detalleCalidad.data && (
                <CalidadBadge
                  valor={detalleCalidad.data.resumen?.calidadFinal}
                  estado={detalleCalidad.data.resumen?.estadoCalidad}
                />
              )}
            </div>

            <div className="detalle-modal-cuerpo">
              <div className="detalle-grid">
                <div>
                  <b>ID Lote</b>
                  {detalleSeleccionado.idLote}
                </div>

                <div>
                  <b>Productor</b>
                  {detalleSeleccionado.recepcion?.productor?.nombre}{" "}
                  {detalleSeleccionado.recepcion?.productor?.apellido}
                </div>

                <div>
                  <b>Peso Actual</b>
                  {detalleSeleccionado.pesoActual} kg
                </div>

                <div>
                  <b>Fecha Recepción</b>
                  {detalleSeleccionado.recepcion?.fechaHora
                    ? new Date(
                        detalleSeleccionado.recepcion.fechaHora,
                      ).toLocaleString()
                    : "—"}
                </div>
              </div>

              <h3 className="detalle-subtitulo">Calidad del lote</h3>

              {detalleCalidad.loading && (
                <p className="panel-vacio">Cargando calidad…</p>
              )}

              {detalleCalidad.error && (
                <p className="panel-vacio">{detalleCalidad.error}</p>
              )}

              {detalleCalidad.data && (
                <PanelCalidadLote calidad={detalleCalidad.data.resumen} />
              )}

              {historial.length > 0 && (
                <details className="detalle-seccion">
                  <summary>
                    Historial de evaluaciones ({historial.length})
                  </summary>

                  <div className="detalle-seccion-contenido">
                    <ul className="calidad-historial">
                      {historial.map((evaluacion) => (
                        <li key={evaluacion.idEvaluacion}>
                          <span className="calidad-historial-etapa">
                            {ETIQUETAS_ETAPA[evaluacion.etapa] ??
                              evaluacion.etapa}
                          </span>

                          <CalidadBadge valor={evaluacion.calificacion} />

                          <span className="calidad-historial-fecha">
                            {formatoFechaCalidad(evaluacion.fechaHora)}
                          </span>

                          <span className="calidad-historial-usuario">
                            {evaluacion.usuario ?? "—"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              )}

              {detalleCalidad.data && (
                <details className="detalle-seccion">
                  <summary>Corregir evaluación</summary>

                  <div className="detalle-seccion-contenido">
                    <form
                      className="reevaluacion-calidad"
                      onSubmit={guardarReevaluacion}
                    >
                      <label className="selector-calidad">
                        <span className="selector-calidad-label">
                          Etapa a corregir
                        </span>

                        <select
                          value={reevaluacion.etapa}
                          onChange={(e) => cambiarEtapa(e.target.value)}
                          disabled={reevaluacion.guardando}
                        >
                          {ETAPAS.map((etapa) => (
                            <option key={etapa} value={etapa}>
                              {ETIQUETAS_ETAPA[etapa]}
                            </option>
                          ))}
                        </select>
                      </label>

                      <SelectorCalidad
                        label="Nueva calificación"
                        value={reevaluacion.calificacion}
                        onChange={(calificacion) =>
                          setReevaluacion((r) => ({ ...r, calificacion }))
                        }
                        disabled={reevaluacion.guardando}
                      />

                      {reevaluacion.error && (
                        <span className="reevaluacion-error">
                          {reevaluacion.error}
                        </span>
                      )}

                      <span className="reevaluacion-aviso">
                        La corrección se guarda como una nueva evaluación en el
                        historial; no se modifica el registro anterior.
                      </span>

                      <div className="form-actions">
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={reevaluacion.guardando}
                        >
                          {reevaluacion.guardando
                            ? "Guardando…"
                            : "Registrar corrección"}
                        </button>
                      </div>
                    </form>
                  </div>
                </details>
              )}
            </div>

            <div className="detalle-modal-footer">
              <button className="btn-cerrar-detalle" onClick={cerrarDetalle}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
