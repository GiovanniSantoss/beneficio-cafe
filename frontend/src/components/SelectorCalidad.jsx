import { ETIQUETAS_CALIDAD } from "../utils/calidad";

export default function SelectorCalidad({
  value,
  onChange,
  label,
  disabled = false,
}) {
  return (
    <div className="selector-calidad">
      {label && <span className="selector-calidad-label">{label}</span>}

      <div
        className="selector-calidad-opciones"
        role="group"
        aria-label={label ?? "Calidad del café"}
      >
        {["BUENA", "REGULAR"].map((opcion) => (
          <button
            key={opcion}
            type="button"
            className={`selector-calidad-opcion ${opcion.toLowerCase()} ${
              value === opcion ? "activa" : ""
            }`}
            aria-pressed={value === opcion}
            onClick={() => onChange(opcion)}
            disabled={disabled}
          >
            {ETIQUETAS_CALIDAD[opcion]}
          </button>
        ))}
      </div>
    </div>
  );
}
