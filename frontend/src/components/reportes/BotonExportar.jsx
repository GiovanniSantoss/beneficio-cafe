export default function BotonExportar({
  onExportar,
  deshabilitado = false,
  etiqueta = "Exportar CSV",
}) {
  return (
    <button
      type="button"
      className="btn-secundario reporte-exportar"
      onClick={onExportar}
      disabled={deshabilitado}
    >
      {etiqueta}
    </button>
  );
}
