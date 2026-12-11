export const TODAS = "TODAS";

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export const aNumero = (valor) => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
};

export const aFecha = (valor) => {
  if (!valor) return null;

  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [anio, mes, dia] = valor.split("-").map(Number);
    return new Date(anio, mes - 1, dia);
  }

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

export const sumar = (items, obtener) =>
  items.reduce((total, item) => total + aNumero(obtener(item)), 0);

export const formatoNumero = (valor) =>
  aNumero(valor).toLocaleString("es-MX", { maximumFractionDigits: 0 });

export const formatoKg = (valor) =>
  aNumero(valor).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

export const formatoMoneda = (valor) =>
  aNumero(valor).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatoPorcentaje = (valor) => `${aNumero(valor).toFixed(2)}%`;

export const formatoFecha = (valor) => {
  const fecha = aFecha(valor);
  if (!fecha) return "—";
  return fecha.toLocaleDateString("es-MX", { dateStyle: "short" });
};

export const formatoFechaHora = (valor) => {
  const fecha = aFecha(valor);
  if (!fecha) return "—";
  return fecha.toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  });
};

export const formatoFechaCorta = (valor) => {
  if (!valor) return "—";

  const soloFecha = String(valor).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(soloFecha)) {
    const [anio, mes, dia] = soloFecha.split("-");
    return `${dia}/${mes}/${anio}`;
  }

  return formatoFecha(valor);
};

export const claveMes = (valor) => {
  const fecha = aFecha(valor);
  if (!fecha) return null;
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;
};

export const etiquetaMes = (clave) => {
  if (!clave) return "—";
  const [anio, mes] = clave.split("-");
  return `${MESES[Number(mes) - 1] ?? mes} ${anio}`;
};

export const dentroDeRango = (valor, desde, hasta) => {
  if (!desde && !hasta) return true;

  const fecha = aFecha(valor);
  if (!fecha) return false;

  if (desde) {
    const inicio = aFecha(desde);
    if (!inicio || fecha < inicio) return false;
  }

  if (hasta) {
    const fin = aFecha(hasta);
    if (!fin) return false;
    fin.setHours(23, 59, 59, 999);
    if (fecha > fin) return false;
  }

  return true;
};

export const agruparPor = (items, obtenerClave) => {
  const mapa = new Map();

  items.forEach((item) => {
    const clave = obtenerClave(item);
    if (!mapa.has(clave)) mapa.set(clave, []);
    mapa.get(clave).push(item);
  });

  return mapa;
};

export const contarPor = (items, obtenerClave) => {
  const mapa = agruparPor(items, obtenerClave);
  return [...mapa.entries()].map(([clave, lista]) => ({
    clave,
    valor: lista.length,
  }));
};

export const serieMensual = (items, obtenerFecha, obtenerValor = () => 0) => {
  const mapa = new Map();

  items.forEach((item) => {
    const clave = claveMes(obtenerFecha(item));
    if (!clave) return;

    const actual = mapa.get(clave) ?? { clave, valor: 0, conteo: 0 };
    actual.valor += aNumero(obtenerValor(item));
    actual.conteo += 1;
    mapa.set(clave, actual);
  });

  return [...mapa.values()]
    .sort((a, b) => a.clave.localeCompare(b.clave))
    .map((item) => ({ ...item, etiqueta: etiquetaMes(item.clave) }));
};

export const nombreProductor = (productor) => {
  if (!productor) return "—";
  const nombre = [productor.nombre, productor.apellido]
    .filter(Boolean)
    .join(" ")
    .trim();
  return nombre || "—";
};

export const nombreEmpleado = (empleado) => {
  if (!empleado) return "—";
  const nombre = [empleado.nombre, empleado.apellido]
    .filter(Boolean)
    .join(" ")
    .trim();
  return nombre || "—";
};

export const etiquetaEtapa = (valor) => {
  const mapa = { CEREZA: "Cereza", PERGAMINO: "Pergamino", ORO: "Oro" };
  return mapa[valor] ?? valor ?? "—";
};

export const etiquetaProceso = (valor) => {
  if (!valor) return "—";
  const texto = String(valor).toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export const etiquetaEstadoRecepcion = (valor) => {
  const mapa = {
    COMPLETA: "Completada",
    PENDIENTE: "Pendiente",
    CANCELADA: "Cancelada",
  };
  return mapa[valor] ?? valor ?? "—";
};

export const ultimoPorFecha = (
  items,
  obtenerFecha,
  obtenerId = () => 0,
) =>
  items.reduce((ultimo, item) => {
    if (!ultimo) return item;

    const fechaItem = aFecha(obtenerFecha(item))?.getTime() ?? 0;
    const fechaUltimo = aFecha(obtenerFecha(ultimo))?.getTime() ?? 0;

    if (fechaItem > fechaUltimo) return item;

    if (
      fechaItem === fechaUltimo &&
      aNumero(obtenerId(item)) > aNumero(obtenerId(ultimo))
    ) {
      return item;
    }

    return ultimo;
  }, null);

export const mapaPor = (items, obtenerClave) =>
  new Map(items.map((item) => [String(obtenerClave(item)), item]));

export const calidadEtapaDe = (calidad, etapa) =>
  calidad?.etapas?.find((item) => item.etapa === etapa)?.calificacion ?? null;

export const calidadOroDe = (calidad) => calidadEtapaDe(calidad, "ORO");

export const etiquetaVariedad = (valor) => {
  if (valor === "ARABICA") return "Arábica";
  if (valor === "ROBUSTA") return "Robusta";
  return "Sin clasificar";
};

export const rangoTexto = (desde, hasta) => {
  if (!desde && !hasta) return "Todo el historial";
  if (desde && hasta) {
    return `Del ${formatoFechaCorta(desde)} al ${formatoFechaCorta(hasta)}`;
  }
  if (desde) return `Desde ${formatoFechaCorta(desde)}`;
  return `Hasta ${formatoFechaCorta(hasta)}`;
};
