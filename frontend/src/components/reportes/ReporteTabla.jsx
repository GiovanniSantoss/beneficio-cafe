import { Fragment, useState } from "react";

export default function ReporteTabla({
  titulo,
  subtitulo,
  columnas,
  filas,
  obtenerClave,
  vacio = "Sin registros en el rango seleccionado.",
  renderDetalle,
}) {
  const [abiertas, setAbiertas] = useState(() => new Set());

  const alternar = (clave) => {
    setAbiertas((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(clave)) siguiente.delete(clave);
      else siguiente.add(clave);
      return siguiente;
    });
  };

  const totalColumnas = columnas.length + (renderDetalle ? 1 : 0);

  return (
    <section className="reporte-tabla-bloque">
      {(titulo || subtitulo) && (
        <header className="reporte-panel-header">
          {titulo && <h3 className="reporte-panel-titulo">{titulo}</h3>}
          {subtitulo && (
            <p className="reporte-panel-subtitulo">{subtitulo}</p>
          )}
        </header>
      )}

      <div className="reporte-tabla-contenedor">
        <table className="reporte-tabla">
          <thead>
            <tr>
              {renderDetalle && <th className="reporte-col-expandir" />}
              {columnas.map((columna) => (
                <th key={columna.clave}>{columna.titulo}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filas.length === 0 ? (
              <tr>
                <td className="reporte-vacio" colSpan={totalColumnas}>
                  {vacio}
                </td>
              </tr>
            ) : (
              filas.map((fila, indice) => {
                const clave = String(
                  obtenerClave ? obtenerClave(fila, indice) : indice,
                );
                const abierta = abiertas.has(clave);

                return (
                  <Fragment key={clave}>
                    <tr>
                      {renderDetalle && (
                        <td className="reporte-col-expandir">
                          <button
                            type="button"
                            className="reporte-expandir"
                            onClick={() => alternar(clave)}
                            aria-expanded={abierta}
                            aria-label={abierta ? "Ocultar detalle" : "Ver detalle"}
                          >
                            {abierta ? "▾" : "▸"}
                          </button>
                        </td>
                      )}

                      {columnas.map((columna) => {
                        const contenido = columna.render
                          ? columna.render(fila, indice)
                          : fila[columna.clave];

                        return (
                          <td
                            key={columna.clave}
                            className={columna.alineacion ?? undefined}
                          >
                            {contenido ?? "—"}
                          </td>
                        );
                      })}
                    </tr>

                    {renderDetalle && abierta && (
                      <tr className="reporte-fila-detalle">
                        <td colSpan={totalColumnas}>{renderDetalle(fila)}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
