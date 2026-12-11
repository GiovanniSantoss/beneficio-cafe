import { useCallback, useMemo, useState } from "react";
import CalidadBadge from "../CalidadBadge";
import ReporteBarras from "./ReporteBarras";
import ReporteDonut from "./ReporteDonut";
import ReporteFiltros from "./ReporteFiltros";
import ReporteKpis from "./ReporteKpis";
import ReporteTabla from "./ReporteTabla";
import BotonExportar from "./BotonExportar";
import { descargarCsv } from "../../utils/exportarCsv";
import {
  TODAS,
  aNumero,
  dentroDeRango,
  etiquetaProceso,
  formatoFechaHora,
  formatoKg,
  formatoNumero,
  formatoPorcentaje,
  mapaPor,
  nombreEmpleado,
  nombreProductor,
  serieMensual,
  sumar,
  ultimoPorFecha,
} from "../../utils/reportes";

const OPCIONES_TIPO = [
  { valor: "TODOS", etiqueta: "Todos" },
  { valor: "DESPULPADO", etiqueta: "Despulpado" },
  { valor: "SECADO", etiqueta: "Secado" },
];

const OPCIONES_ETAPA = [
  { valor: TODAS, etiqueta: "Todas" },
  { valor: "CEREZA", etiqueta: "Cereza" },
  { valor: "PERGAMINO", etiqueta: "Pergamino" },
  { valor: "ORO", etiqueta: "Oro" },
];

const OPCIONES_CALIDAD = [
  { valor: TODAS, etiqueta: "Todas" },
  { valor: "BUENA", etiqueta: "Buena" },
  { valor: "REGULAR", etiqueta: "Regular" },
  { valor: "SIN_DEFINIR", etiqueta: "Sin definir" },
];

const COLOR_ETAPA = {
  CEREZA: "#b23a48",
  PERGAMINO: "#d98c1f",
  ORO: "#2e7d32",
};

const esCancelado = (lote) =>
  lote?.estado === "CANCELADO" ||
  lote?.recepcion?.estado === "CANCELADA" ||
  lote?.activo === false;

const rendimientoDe = (pesoInicial, pesoFinal) => {
  const inicial = aNumero(pesoInicial);
  const final = aNumero(pesoFinal);
  if (inicial <= 0 || final <= 0) return null;
  return (final / inicial) * 100;
};

const calidadClave = (registro) =>
  registro?.calidadFinal ? registro.calidadFinal : "SIN_DEFINIR";

export default function ReporteProduccion({
  lotes,
  procesos,
  calidades,
  desde,
  hasta,
  onDesde,
  onHasta,
  onLimpiar,
}) {
  const [productor, setProductor] = useState("TODOS");
  const [tipoProceso, setTipoProceso] = useState("TODOS");
  const [etapa, setEtapa] = useState(TODAS);
  const [calidad, setCalidad] = useState(TODAS);

  const calidadPorLote = useMemo(
    () => mapaPor(calidades, (item) => item.idLote),
    [calidades],
  );

  const lotesPorId = useMemo(
    () => mapaPor(lotes, (lote) => lote.idLote),
    [lotes],
  );

  const productores = useMemo(() => {
    const mapa = new Map();

    lotes.forEach((lote) => {
      const info = lote.recepcion?.productor;
      if (!info?.idProductor) return;
      mapa.set(String(info.idProductor), nombreProductor(info));
    });

    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [lotes]);

  const coincideProductor = useCallback(
    (lote) =>
      productor === "TODOS" ||
      String(lote?.recepcion?.productor?.idProductor) === productor,
    [productor],
  );

  const lotesBase = useMemo(
    () => lotes.filter((lote) => !esCancelado(lote)),
    [lotes],
  );

  const procesosValidos = useMemo(
    () =>
      procesos.filter((proceso) => {
        const lote = lotesPorId.get(String(proceso.lote?.idLote));
        if (lote && esCancelado(lote)) return false;
        if (!lote && proceso.lote && esCancelado(proceso.lote)) return false;
        if (!coincideProductor(lote ?? proceso.lote)) return false;
        return true;
      }),
    [procesos, lotesPorId, coincideProductor],
  );

  const procesosEnRango = useMemo(
    () =>
      procesosValidos.filter((proceso) =>
        dentroDeRango(proceso.fecha, desde, hasta),
      ),
    [procesosValidos, desde, hasta],
  );

  const procesosFiltrados = useMemo(
    () =>
      procesosEnRango.filter(
        (proceso) =>
          tipoProceso === "TODOS" || proceso.tipoProceso === tipoProceso,
      ),
    [procesosEnRango, tipoProceso],
  );

  const procesosPorLote = useMemo(() => {
    const mapa = new Map();
    procesosValidos.forEach((proceso) => {
      const clave = String(proceso.lote?.idLote);
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(proceso);
    });
    return mapa;
  }, [procesosValidos]);

  const ultimosEnRango = useMemo(() => {
    const ultimos = new Map();

    procesosValidos.forEach((proceso) => {
      const clave = String(proceso.lote?.idLote);
      const actual = ultimos.get(clave);
      const elegido = ultimoPorFecha(
        actual ? [actual, proceso] : [proceso],
        (item) => item.fecha,
        (item) => item.idProceso,
      );
      ultimos.set(clave, elegido);
    });

    return [...ultimos.values()].filter((proceso) =>
      dentroDeRango(proceso.fecha, desde, hasta),
    );
  }, [procesosValidos, desde, hasta]);

  const kgProcesados = sumar(
    procesosFiltrados,
    (proceso) => proceso.pesoResultante,
  );
  const kgFinales = sumar(ultimosEnRango, (proceso) => proceso.pesoResultante);

  const lotesCierre = useMemo(
    () =>
      ultimosEnRango
        .map((proceso) => lotesPorId.get(String(proceso.lote?.idLote)))
        .filter((lote) => lote && !esCancelado(lote)),
    [ultimosEnRango, lotesPorId],
  );

  const kgInicialCierre = sumar(
    lotesCierre,
    (lote) => lote.recepcion?.pesoInicial,
  );

  const rendimientoGlobal =
    kgInicialCierre > 0 ? (kgFinales / kgInicialCierre) * 100 : null;

  const filas = useMemo(() => {
    return lotesCierre
      .map((lote) => {
        const clave = String(lote.idLote);
        const registroCalidad = calidadPorLote.get(clave);
        const historial = [...(procesosPorLote.get(clave) ?? [])].sort(
          (a, b) => {
            const fechaA = new Date(a.fecha).getTime() || 0;
            const fechaB = new Date(b.fecha).getTime() || 0;
            if (fechaA !== fechaB) return fechaA - fechaB;
            return aNumero(a.idProceso) - aNumero(b.idProceso);
          },
        );
        const ultimo = historial[historial.length - 1] ?? null;
        const secuencia = [
          ...new Set(
            historial.map((proceso) => etiquetaProceso(proceso.tipoProceso)),
          ),
        ];
        const kgInicial = lote.recepcion?.pesoInicial;
        const kgFinal = ultimo?.pesoResultante ?? null;

        return {
          lote,
          idLote: lote.idLote,
          productor: nombreProductor(lote.recepcion?.productor),
          etapaCafe: lote.estadoCafe,
          kgInicial,
          secuencia,
          kgFinal,
          rendimiento: rendimientoDe(kgInicial, kgFinal),
          numProcesos: historial.length,
          ultimaFecha: ultimo?.fecha ?? null,
          empleado: nombreEmpleado(ultimo?.empleado),
          registroCalidad,
          calidadFinal: registroCalidad?.calidadFinal ?? null,
          calidadClave: calidadClave(registroCalidad),
        };
      })
      .filter((fila) => etapa === TODAS || fila.etapaCafe === etapa)
      .filter((fila) => calidad === TODAS || fila.calidadClave === calidad)
      .sort((a, b) => aNumero(a.idLote) - aNumero(b.idLote));
  }, [lotesCierre, procesosPorLote, calidadPorLote, etapa, calidad]);

  const serie = useMemo(
    () =>
      serieMensual(
        procesosFiltrados,
        (proceso) => proceso.fecha,
        (proceso) => proceso.pesoResultante,
      ).map((item) => ({
        etiqueta: item.etiqueta,
        valor: item.valor,
        detalle: `${formatoNumero(item.conteo)} proc.`,
      })),
    [procesosFiltrados],
  );

  const lotesProductor = useMemo(
    () => lotesBase.filter((lote) => coincideProductor(lote)),
    [lotesBase, coincideProductor],
  );

  const datosEtapa = useMemo(
    () =>
      ["CEREZA", "PERGAMINO", "ORO"]
        .map((clave) => {
          const valor = lotesProductor.filter(
            (lote) => lote.estadoCafe === clave,
          ).length;
          return {
            etiqueta:
              clave === "CEREZA"
                ? "Cereza"
                : clave === "PERGAMINO"
                  ? "Pergamino"
                  : "Oro",
            valor,
            color: COLOR_ETAPA[clave],
          };
        })
        .filter((dato) => dato.valor > 0),
    [lotesProductor],
  );

  const datosCalidad = useMemo(
    () =>
      ["BUENA", "REGULAR", "SIN_DEFINIR"]
        .map((clave) => {
          const valor = lotesProductor.filter(
            (lote) =>
              calidadClave(calidadPorLote.get(String(lote.idLote))) === clave,
          ).length;
          return {
            etiqueta:
              clave === "BUENA"
                ? "Buena"
                : clave === "REGULAR"
                  ? "Regular"
                  : "Sin definir",
            valor,
            color:
              clave === "BUENA"
                ? "#2e7d32"
                : clave === "REGULAR"
                  ? "#d98c1f"
                  : "#94a3b8",
          };
        })
        .filter((dato) => dato.valor > 0),
    [lotesProductor, calidadPorLote],
  );

  const columnas = [
    {
      clave: "idLote",
      titulo: "Lote",
      render: (fila) => `#${fila.idLote}`,
    },
    {
      clave: "productor",
      titulo: "Productor",
      render: (fila) => fila.productor,
    },
    {
      clave: "etapaCafe",
      titulo: "Etapa actual",
      render: (fila) => (
        <span className="celda-etapa">
          <span
            className={`badge-etapa ${(fila.etapaCafe ?? "").toLowerCase()}`}
          >
            {fila.etapaCafe ?? "—"}
          </span>
        </span>
      ),
    },
    {
      clave: "kgInicial",
      titulo: "Kg inicial",
      alineacion: "reporte-numero",
      render: (fila) => formatoKg(fila.kgInicial),
    },
    {
      clave: "secuencia",
      titulo: "Secuencia",
      render: (fila) =>
        fila.secuencia.length > 0 ? fila.secuencia.join(" → ") : "—",
    },
    {
      clave: "kgFinal",
      titulo: "Kg final",
      alineacion: "reporte-numero",
      render: (fila) =>
        fila.kgFinal == null ? "—" : formatoKg(fila.kgFinal),
    },
    {
      clave: "rendimiento",
      titulo: "Rendimiento",
      alineacion: "reporte-numero",
      render: (fila) =>
        fila.rendimiento == null ? "—" : formatoPorcentaje(fila.rendimiento),
    },
    {
      clave: "numProcesos",
      titulo: "Procesos",
      alineacion: "reporte-numero",
      render: (fila) => formatoNumero(fila.numProcesos),
    },
    {
      clave: "ultimaFecha",
      titulo: "Último proceso",
      render: (fila) => formatoFechaHora(fila.ultimaFecha),
    },
    {
      clave: "empleado",
      titulo: "Empleado",
      render: (fila) => fila.empleado,
    },
    {
      clave: "calidad",
      titulo: "Calidad final",
      render: (fila) =>
        fila.calidadFinal ? (
          <CalidadBadge valor={fila.calidadFinal} />
        ) : (
          <span className="reporte-badge sin-definir">Sin definir</span>
        ),
    },
  ];

  const exportar = () => {
    descargarCsv(
      "reporte-produccion.csv",
      [
        "Lote",
        "Productor",
        "Etapa actual",
        "Kg inicial",
        "Secuencia",
        "Kg final",
        "Rendimiento",
        "Procesos",
        "Último proceso",
        "Empleado",
        "Calidad final",
      ],
      filas.map((fila) => [
        `#${fila.idLote}`,
        fila.productor,
        fila.etapaCafe ?? "",
        formatoKg(fila.kgInicial),
        fila.secuencia.join(" > "),
        fila.kgFinal == null ? "" : formatoKg(fila.kgFinal),
        fila.rendimiento == null ? "" : formatoPorcentaje(fila.rendimiento),
        fila.numProcesos,
        formatoFechaHora(fila.ultimaFecha),
        fila.empleado,
        fila.calidadFinal ?? "Sin definir",
      ]),
    );
  };

  return (
    <div className="reporte-vista">
      <ReporteFiltros
        desde={desde}
        hasta={hasta}
        onDesde={onDesde}
        onHasta={onHasta}
        onLimpiar={onLimpiar}
        acciones={
          <BotonExportar
            onExportar={exportar}
            deshabilitado={filas.length === 0}
          />
        }
      >
        <label className="reporte-campo">
          <span>Productor</span>
          <select
            value={productor}
            onChange={(evento) => setProductor(evento.target.value)}
          >
            <option value="TODOS">Todos</option>
            {productores.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Tipo de proceso</span>
          <select
            value={tipoProceso}
            onChange={(evento) => setTipoProceso(evento.target.value)}
          >
            {OPCIONES_TIPO.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Etapa actual</span>
          <select
            value={etapa}
            onChange={(evento) => setEtapa(evento.target.value)}
          >
            {OPCIONES_ETAPA.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Calidad final</span>
          <select
            value={calidad}
            onChange={(evento) => setCalidad(evento.target.value)}
          >
            {OPCIONES_CALIDAD.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>
      </ReporteFiltros>

      <ReporteKpis
        items={[
          {
            titulo: "Kg procesados",
            valor: formatoKg(kgProcesados),
          },
          {
            titulo: "Kg finales",
            valor: formatoKg(kgFinales),
          },
          {
            titulo: "Rendimiento",
            valor:
              rendimientoGlobal == null
                ? "—"
                : formatoPorcentaje(rendimientoGlobal),
          },
          {
            titulo: "Lotes activos",
            valor: formatoNumero(lotesProductor.length),
          },
        ]}
      />

      <div className="reporte-graficas">
        <div className="reporte-graficas-anchas">
          <ReporteBarras
            titulo="Procesos y kg por mes"
            datos={serie}
            formato={formatoKg}
          />
        </div>

        <ReporteDonut
          titulo="Lotes por etapa actual"
          datos={datosEtapa}
          formato={formatoNumero}
        />

        <ReporteDonut
          titulo="Calidad final del café"
          datos={datosCalidad}
          formato={formatoNumero}
        />
      </div>

      <ReporteTabla
        titulo="Detalle de lotes y procesos"
        columnas={columnas}
        filas={filas}
        obtenerClave={(fila) => fila.idLote}
        vacio="Sin lotes con procesos en el rango y filtros seleccionados."
      />
    </div>
  );
}
