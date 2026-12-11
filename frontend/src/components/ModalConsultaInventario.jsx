import { useEffect, useId } from "react";

export default function ModalConsultaInventario({
  abierto,
  titulo,
  onCerrar,
  children,
}) {
  const tituloId = useId();

  useEffect(() => {
    if (!abierto) return undefined;

    const manejarTecla = (event) => {
      if (event.key === "Escape") onCerrar();
    };

    document.addEventListener("keydown", manejarTecla);
    return () => document.removeEventListener("keydown", manejarTecla);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div className="inventario-modal-overlay" onClick={onCerrar}>
      <div
        className="inventario-modal inventario-modal-ancho"
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inventario-modal-cabecera">
          <h3 id={tituloId}>{titulo}</h3>
          <button
            type="button"
            className="btn-cerrar-detalle inventario-modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="inventario-modal-cuerpo">{children}</div>
      </div>
    </div>
  );
}
