export const identificadorCafetal = (cafetal) => {
  const numero = cafetal?.numParcela;
  return numero != null && String(numero).trim() !== "" ? String(numero) : "-";
};

export const descripcionCafetal = (cafetal) => {
  if (!cafetal) return "-";

  const numero = cafetal.numParcela;
  const tieneParcela = numero != null && String(numero).trim() !== "";

  if (tieneParcela && cafetal.ubicacion) {
    return `Parcela ${numero} · ${cafetal.ubicacion}`;
  }

  if (tieneParcela) {
    return `Parcela ${numero}`;
  }

  return cafetal.ubicacion || "-";
};
