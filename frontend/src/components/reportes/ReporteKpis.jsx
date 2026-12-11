export default function ReporteKpis({ items }) {
  return (
    <div className="reporte-kpis">
      {items.map((item) => (
        <div key={item.titulo} className="reporte-kpi">
          <span className="reporte-kpi-titulo">{item.titulo}</span>
          <strong className="reporte-kpi-valor">{item.valor}</strong>
          {item.detalle && (
            <span className="reporte-kpi-detalle">{item.detalle}</span>
          )}
        </div>
      ))}
    </div>
  );
}
