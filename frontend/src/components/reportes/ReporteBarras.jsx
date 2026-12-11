export default function ReporteBarras({
  titulo,
  subtitulo,
  datos = [],
  formato = (valor) => valor,
  color = "#3E7039",
  vacio = "Sin datos en el rango seleccionado.",
}) {
  const maximo = Math.max(1, ...datos.map((dato) => Number(dato.valor) || 0));

  return (
    <section className="reporte-panel">
      <header className="reporte-panel-header">
        <h3 className="reporte-panel-titulo">{titulo}</h3>
        {subtitulo && <p className="reporte-panel-subtitulo">{subtitulo}</p>}
      </header>

      {datos.length === 0 ? (
        <p className="reporte-vacio">{vacio}</p>
      ) : (
        <ul className="reporte-barras">
          {datos.map((dato, indice) => {
            const valor = Number(dato.valor) || 0;
            return (
              <li key={`${dato.etiqueta}-${indice}`}>
                <span className="reporte-barra-etiqueta" title={dato.etiqueta}>
                  {dato.etiqueta}
                </span>

                <span className="reporte-barra-pista">
                  <span
                    className="reporte-barra-relleno"
                    style={{
                      width: `${(valor / maximo) * 100}%`,
                      background: dato.color ?? color,
                    }}
                  />
                </span>

                <span className="reporte-barra-valor">
                  {formato(valor)}
                  {dato.detalle ? ` · ${dato.detalle}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
