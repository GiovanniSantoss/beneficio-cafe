const escapar = (valor) => {
  const texto = valor == null ? "" : String(valor);
  return `"${texto.replace(/"/g, '""')}"`;
};

export const descargarCsv = (nombreArchivo, encabezados, filas) => {
  const lineas = [encabezados.map(escapar).join(",")];

  filas.forEach((fila) => {
    lineas.push(fila.map(escapar).join(","));
  });

  const contenido = `\uFEFF${lineas.join("\r\n")}`;
  const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = nombreArchivo.endsWith(".csv")
    ? nombreArchivo
    : `${nombreArchivo}.csv`;

  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
};

export const imprimirReporte = () => {
  document.body.classList.add("reportes-print");

  const limpiar = () => document.body.classList.remove("reportes-print");

  window.addEventListener("afterprint", limpiar, { once: true });
  window.print();
  window.setTimeout(limpiar, 1500);
};
