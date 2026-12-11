import { claseCalidad, etiquetaCalidad, ETIQUETAS_ESTADO } from "../utils/calidad";

export default function CalidadBadge({ valor, estado, className = "" }) {
  if (valor) {
    return (
      <span className={`badge-calidad ${claseCalidad(valor)} ${className}`.trim()}>
        {etiquetaCalidad(valor)}
      </span>
    );
  }

  const clave = estado === "SIN_EVALUAR" ? "sin-evaluar" : "pendiente";

  return (
    <span className={`badge-calidad ${clave} ${className}`.trim()}>
      {ETIQUETAS_ESTADO[estado] ?? "Pendiente"}
    </span>
  );
}
