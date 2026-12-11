import CalidadBadge from "./CalidadBadge";
import { descripcionCafetal, identificadorCafetal } from "../utils/cafetal";
import { codigoVariante, nombreVariante } from "../utils/varianteCafe";

const formatoKg = (valor) =>
  Number(valor ?? 0).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const formatoFecha = (valor) => {
  if (!valor) return "—";

  const fecha = new Date(valor);

  const dia = fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });

  const hora = fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${dia} ${hora}`;
};

const ESTADOS = {
  VENDIBLE: { clase: "vendible", texto: "Vendible" },
  EN_PROCESO: { clase: "en-proceso", texto: "En proceso" },
  AGOTADO: { clase: "agotado", texto: "Agotado" },
  CANCELADO: { clase: "cancelado", texto: "Cancelado" },
  SIN_INVENTARIO: { clase: "sin-inventario", texto: "Sin inventario" },
};

export default function TablaInventario({ items, onVerDetalle }) {
  if (!items || items.length === 0) {
    return (
      <div className="table-container tabla-inventario">
        <p className="tabla-vacia">
          No hay lotes que coincidan con los filtros seleccionados.
        </p>
      </div>
    );
  }

  return (
    <div className="table-container tabla-inventario">
      <table>
        <thead>
          <tr>
            <th>Lote</th>
            <th>Productor</th>
            <th>Cafetal</th>
            <th>Etapa</th>
            <th className="th-variante">Variante</th>
            <th>Calidad</th>
            <th>Kg</th>
            <th>Estado</th>
            <th>Actualización</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => {
            const estado = ESTADOS[item.estadoStock] ?? {
              clase: "agotado",
              texto: item.estadoStock,
            };

            return (
              <tr key={item.idLote}>
                <td>{item.idLote}</td>

                <td>
                  {item.productor
                    ? `${item.productor.nombre} ${item.productor.apellido ?? ""}`.trim()
                    : "—"}
                </td>

                <td>
                  <span
                    className="celda-cafetal"
                    title={descripcionCafetal(item.cafetal)}
                    aria-label={descripcionCafetal(item.cafetal)}
                  >
                    {identificadorCafetal(item.cafetal)}
                  </span>
                </td>

                <td>
                  <span className="celda-etapa">
                    <span
                      className={`badge-etapa ${(item.estadoCafe ?? "").toLowerCase()}`}
                    >
                      {item.estadoCafe}
                    </span>
                  </span>
                </td>

                <td className="td-variante">
                  {item.recepcion?.varianteCafe ? (
                    <span
                      className="badge-variedad"
                      title={`Café ${nombreVariante(item.recepcion.varianteCafe)}`}
                      aria-label={`Café ${nombreVariante(item.recepcion.varianteCafe)}`}
                    >
                      {codigoVariante(item.recepcion.varianteCafe)}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>

                <td>
                  <CalidadBadge
                    valor={item.calidad?.calidadFinal}
                    estado={item.calidad?.estadoCalidad}
                  />
                </td>

                <td>{formatoKg(item.stockActual)}</td>

                <td>
                  <span className={`badge-estado ${estado.clase}`}>
                    {estado.texto}
                  </span>
                </td>

                <td>{formatoFecha(item.fechaActualizacion)}</td>

                <td className="td-acciones-inventario">
                  <div className="acciones-inventario">
                    <button
                      className="btn-details"
                      onClick={() => onVerDetalle(item.idLote)}
                    >
                      Ver detalle
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
