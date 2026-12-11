export const ETAPAS = ["CEREZA", "PERGAMINO", "ORO"];

export const ETIQUETAS_ETAPA = {
  CEREZA: "Cereza",
  PERGAMINO: "Pergamino",
  ORO: "Oro",
};

export const ETIQUETAS_CALIDAD = {
  BUENA: "Buena",
  REGULAR: "Regular",
};

export const ETIQUETAS_ESTADO = {
  PENDIENTE: "Pendiente",
  SIN_EVALUAR: "Sin evaluar",
  COMPLETA: "Evaluada",
};

export function claseCalidad(valor) {
  if (valor === "BUENA") return "buena";
  if (valor === "REGULAR") return "regular";
  return "pendiente";
}

export function etiquetaCalidad(valor) {
  return ETIQUETAS_CALIDAD[valor] ?? valor ?? "Pendiente";
}

export function estadoVisualCalidad(calidad) {
  if (!calidad) {
    return { texto: "Pendiente", clase: "pendiente" };
  }

  if (calidad.calidadFinal) {
    return {
      texto: etiquetaCalidad(calidad.calidadFinal),
      clase: claseCalidad(calidad.calidadFinal),
    };
  }

  if (calidad.estadoCalidad === "SIN_EVALUAR") {
    return { texto: "Sin evaluar", clase: "sin-evaluar" };
  }

  return { texto: "Pendiente", clase: "pendiente" };
}

/**
 * Indica si una etapa ya fue alcanzada por el lote.
 * ETAPAS está ordenado de CEREZA a ORO.
 */
export function etapaAlcanzada(etapaActual, etapa) {
  const indiceActual = ETAPAS.indexOf(etapaActual);
  const indiceEtapa = ETAPAS.indexOf(etapa);

  if (indiceActual === -1 || indiceEtapa === -1) return false;

  return indiceEtapa <= indiceActual;
}

export function formatoFechaCalidad(valor) {
  if (!valor) return "—";

  return new Date(valor).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
