import { useState } from "react";
import CalidadBadge from "./CalidadBadge";
import PanelCalidadLote from "./PanelCalidadLote";
import { descripcionCafetal, identificadorCafetal } from "../utils/cafetal";
import {
  codigoVariante,
  etiquetaVariante,
  nombreVariante,
} from "../utils/varianteCafe";
export default function TablaRecepciones({
  recepciones,
  calidadesPorRecepcion,
  onCancelar,
  puedeCancelar = true,
}) {
  const [detalleSeleccionado, setDetalleSeleccionado] = useState(null);

  const cerrarDetalle = () => setDetalleSeleccionado(null);

  const calidadDetalle = detalleSeleccionado
    ? calidadesPorRecepcion?.get(detalleSeleccionado.idRecepcion)
    : null;

  return (
    <div className="table-container">
      <table className="tabla-recepciones">
        <thead>
          <tr>
            <th>ID</th>
            <th>Productor</th>
            <th>Cafetal</th>
            <th className="th-variante">Variante</th>
            <th className="th-peso-inicial">Peso Inicial</th>
            <th>Empleado</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {recepciones.map((r) => {
            const estado = r.estado;

            return (
              <tr key={r.idRecepcion}>
                <td>{r.idRecepcion}</td>

                <td>
                  {r.productor?.nombre} {r.productor?.apellido}
                </td>

                <td>
                  <span
                    className="celda-cafetal"
                    title={descripcionCafetal(r.cafetal)}
                    aria-label={descripcionCafetal(r.cafetal)}
                  >
                    {identificadorCafetal(r.cafetal)}
                  </span>
                </td>

                <td className="td-variante">
                  {r.varianteCafe ? (
                    <span
                      className="badge-variedad"
                      title={`Café ${nombreVariante(r.varianteCafe)}`}
                      aria-label={`Café ${nombreVariante(r.varianteCafe)}`}
                    >
                      {codigoVariante(r.varianteCafe)}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>

                <td>
                  {r.pesoInicial != null ? `${r.pesoInicial} kg` : "—"}
                </td>

                <td>{r.empleado?.nombre || "—"}</td>

                <td>
                  {r.fechaHora
                    ? new Date(r.fechaHora).toLocaleString()
                    : "—"}
                </td>

                <td>
                  <span className={`estado ${estado?.toLowerCase()}`}>
                    {estado?.charAt(0) +
                      estado?.slice(1).toLowerCase()}
                  </span>
                </td>

                <td className="actions actions-recepcion">
                  {estado === "PENDIENTE" && puedeCancelar && (
                    <button
                      className="btn-delete"
                      onClick={() => onCancelar(r.idRecepcion)}
                    >
                      Cancelar
                    </button>
                  )}

                  {estado !== "PENDIENTE" && (
                    <button
                      className="btn-details"
                      onClick={() =>
                        setDetalleSeleccionado(
                          detalleSeleccionado?.idRecepcion === r.idRecepcion
                            ? null
                            : r,
                        )
                      }
                    >
                      {detalleSeleccionado?.idRecepcion === r.idRecepcion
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

      {/* MODAL DETALLE (solo lectura) */}
      {detalleSeleccionado && (
        <div className="detalle-overlay" onClick={cerrarDetalle}>
          <div
            className="detalle-card detalle-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="detalle-modal-cabecera">
              <h2>Detalle Recepción</h2>
            </div>

            <div className="detalle-modal-cuerpo">
              <div className="detalle-grid">
                <div>
                  <b>Productor</b>
                  {detalleSeleccionado.productor?.nombre}{" "}
                  {detalleSeleccionado.productor?.apellido}
                </div>

                <div>
                  <b>Cafetal</b>
                  {descripcionCafetal(detalleSeleccionado.cafetal)}
                </div>

                <div>
                  <b>Variante</b>
                  {etiquetaVariante(detalleSeleccionado.varianteCafe)}
                </div>

                <div>
                  <b>Peso Inicial</b>
                  {detalleSeleccionado.pesoInicial != null
                    ? `${detalleSeleccionado.pesoInicial} kg`
                    : "—"}
                </div>

                <div>
                  <b>Empleado</b>
                  {detalleSeleccionado.empleado?.nombre || "—"}
                </div>

                <div>
                  <b>Fecha</b>
                  {detalleSeleccionado.fechaHora
                    ? new Date(
                        detalleSeleccionado.fechaHora
                      ).toLocaleString()
                    : "—"}
                </div>

                <div>
                  <b>Calidad de la cereza</b>
                  <CalidadBadge valor={detalleSeleccionado.calidadCafe} />
                </div>
              </div>

              {calidadDetalle && (
                <>
                  <h3 className="detalle-subtitulo">Calidad por etapa</h3>

                  <PanelCalidadLote calidad={calidadDetalle} />
                </>
              )}
            </div>

            <div className="detalle-modal-footer">
              <button
                className="btn-cerrar-detalle"
                onClick={cerrarDetalle}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
