export default function ReporteFiltros({
  desde,
  hasta,
  onDesde,
  onHasta,
  onLimpiar,
  acciones,
  children,
}) {
  return (
    <div className="reporte-filtros">
      <div className="reporte-filtros-campos">
        <label className="reporte-campo">
          <span>Desde</span>
          <input
            type="date"
            value={desde}
            max={hasta || undefined}
            onChange={(evento) => onDesde(evento.target.value)}
          />
        </label>

        <label className="reporte-campo">
          <span>Hasta</span>
          <input
            type="date"
            value={hasta}
            min={desde || undefined}
            onChange={(evento) => onHasta(evento.target.value)}
          />
        </label>

        {children}
      </div>

      <div className="reporte-filtros-acciones">
        <button
          type="button"
          className="btn-secundario reporte-limpiar"
          onClick={onLimpiar}
          disabled={!desde && !hasta}
        >
          Limpiar fechas
        </button>

        {acciones}
      </div>
    </div>
  );
}
