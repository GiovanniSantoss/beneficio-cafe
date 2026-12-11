export default function ReporteDonut({
  titulo,
  subtitulo,
  datos = [],
  formato = (valor) => valor,
  centro,
  vacio = "Sin datos en el rango seleccionado.",
}) {
  const total = datos.reduce(
    (acumulado, dato) => acumulado + (Number(dato.valor) || 0),
    0,
  );

  let recorrido = 0;
  const partes = datos
    .filter((dato) => Number(dato.valor) > 0)
    .map((dato) => {
      const porcentaje = total > 0 ? (Number(dato.valor) / total) * 100 : 0;
      const inicio = recorrido;
      recorrido += porcentaje;
      return { ...dato, porcentaje, inicio };
    });

  const gradiente =
    total > 0
      ? `conic-gradient(${partes
          .map(
            (parte) =>
              `${parte.color} ${parte.inicio}% ${
                parte.inicio + parte.porcentaje
              }%`,
          )
          .join(", ")})`
      : "conic-gradient(#e2e8f0 0% 100%)";

  return (
    <section className="reporte-panel">
      <header className="reporte-panel-header">
        <h3 className="reporte-panel-titulo">{titulo}</h3>
        {subtitulo && <p className="reporte-panel-subtitulo">{subtitulo}</p>}
      </header>

      {total === 0 ? (
        <p className="reporte-vacio">{vacio}</p>
      ) : (
        <div className="reporte-donut">
          <div className="reporte-donut-circulo" style={{ background: gradiente }}>
            <div className="reporte-donut-centro">
              <strong>{centro ?? formato(total)}</strong>
              <span>total</span>
            </div>
          </div>

          <ul className="reporte-donut-leyenda">
            {datos.map((dato, indice) => {
              const valor = Number(dato.valor) || 0;
              const porcentaje = total > 0 ? (valor / total) * 100 : 0;

              return (
                <li key={`${dato.etiqueta}-${indice}`}>
                  <span
                    className="reporte-punto"
                    style={{ background: dato.color }}
                  />
                  <span className="reporte-leyenda-nombre">{dato.etiqueta}</span>
                  <span className="reporte-leyenda-porcentaje">
                    {porcentaje.toFixed(0)}%
                  </span>
                  <span className="reporte-leyenda-valor">
                    {formato(valor)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
