const formatoKg = (valor) =>
  Number(valor ?? 0).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const ETIQUETA_CALIDAD = {
  BUENA: "Buena",
  REGULAR: "Regular",
};

function BarraPorcentaje({ etiqueta, porcentaje, detalle }) {
  const ancho = Math.max(0, Math.min(100, Number(porcentaje ?? 0)));

  return (
    <div className="complementaria-fila">
      <div className="complementaria-fila-encabezado">
        <span className="complementaria-nombre">{etiqueta}</span>
        <span className="complementaria-detalle">{detalle}</span>
        <span className="complementaria-porcentaje">{ancho.toFixed(0)}%</span>
      </div>
      <div
        className="complementaria-barra"
        role="progressbar"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={ancho}
      >
        <div className="complementaria-barra-relleno" style={{ width: `${ancho}%` }} />
      </div>
    </div>
  );
}

export default function InformacionComplementariaInventario({
  calidad,
  variedades,
  resumenCargado,
  onConsultarCalidad,
  onConsultarVariedades,
}) {
  const calidadDisponible = Array.isArray(calidad?.items);
  const variedadesDisponibles = Array.isArray(variedades?.items);

  const calidadItems = calidadDisponible
    ? calidad.items
    : [
        { clasificacion: "BUENA", cantidad: 0, porcentaje: 0 },
        { clasificacion: "REGULAR", cantidad: 0, porcentaje: 0 },
      ];
  const variedadItems = variedadesDisponibles ? variedades.items : [];

  return (
    <section className="inventario-complementaria" aria-labelledby="complementaria-titulo">
      <div className="complementaria-cabecera-seccion">
        <h3 id="complementaria-titulo" className="subseccion-titulo">
          Información complementaria
        </h3>
      </div>

      <div className="complementaria-grid">
        <article className="complementaria-panel">
          <div className="complementaria-panel-cabecera">
            <div>
              <h4 className="complementaria-panel-titulo">Calidad del café</h4>
              <p className="complementaria-base">
                {calidad?.base ?? "Porcentaje sobre lotes con calidad final evaluada"}
              </p>
            </div>
            <button
              type="button"
              className="complementaria-link"
              onClick={onConsultarCalidad}
            >
              Consultar clasificación
            </button>
          </div>

          <div className="complementaria-lista">
            {calidadItems.map((item) => (
              <BarraPorcentaje
                key={item.clasificacion}
                etiqueta={ETIQUETA_CALIDAD[item.clasificacion] ?? item.clasificacion}
                porcentaje={item.porcentaje}
                detalle={`${item.cantidad ?? 0} lote(s)`}
              />
            ))}
          </div>

          <p className="complementaria-resumen">
            {calidadDisponible
              ? `Total evaluados: ${calidad?.totalEvaluados ?? 0} lote(s)`
              : resumenCargado
                ? "No se recibieron datos de calidad. Verifica que el backend esté actualizado."
                : "Cargando información de calidad…"}
          </p>
        </article>

        <article className="complementaria-panel">
          <div className="complementaria-panel-cabecera">
            <div>
              <h4 className="complementaria-panel-titulo">Variedades de café</h4>
              <p className="complementaria-base">
                {variedades?.base ?? "Porcentaje sobre kg registrados en inventario de lotes con variedad asociada"}
              </p>
            </div>
            <button
              type="button"
              className="complementaria-link"
              onClick={onConsultarVariedades}
            >
              Consultar detalle
            </button>
          </div>

          <div className="complementaria-lista">
            {!variedadesDisponibles ? (
              <p className="panel-vacio">
                {resumenCargado
                  ? "No se recibieron datos de variedades. Verifica que el backend esté actualizado."
                  : "Cargando información de variedades…"}
              </p>
            ) : variedadItems.length === 0 ? (
              <p className="panel-vacio">Sin variedades registradas.</p>
            ) : (
              variedadItems.map((item) => (
                <BarraPorcentaje
                  key={item.variedad}
                  etiqueta={item.nombre ?? item.variedad}
                  porcentaje={item.porcentaje}
                  detalle={`${item.numeroLotes ?? 0} lote(s) · ${formatoKg(item.kilogramos)} kg`}
                />
              ))
            )}
          </div>

          <p className="complementaria-resumen">
            {variedadesDisponibles
              ? `Total: ${variedades?.totalLotes ?? 0} lote(s) · ${formatoKg(variedades?.totalKilogramos)} kg`
              : "—"}
          </p>
        </article>
      </div>
    </section>
  );
}
