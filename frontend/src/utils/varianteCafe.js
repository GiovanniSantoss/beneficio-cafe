export const VARIANTES_CAFE = {
  ARABICA: { codigo: "ARA", nombre: "Arábica" },
  ROBUSTA: { codigo: "ROB", nombre: "Robusta" },
};

export const codigoVariante = (variante) =>
  VARIANTES_CAFE[variante]?.codigo ?? "-";

export const nombreVariante = (variante) =>
  VARIANTES_CAFE[variante]?.nombre ?? "-";

export const etiquetaVariante = (variante) => {
  const info = VARIANTES_CAFE[variante];
  return info ? `${info.nombre} (${info.codigo})` : "-";
};
