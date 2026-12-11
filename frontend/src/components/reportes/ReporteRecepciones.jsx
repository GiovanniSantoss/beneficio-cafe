import { useMemo, useState } from "react";
import CalidadBadge from "../CalidadBadge";
import PanelCalidadLote from "../PanelCalidadLote";
import ReporteBarras from "./ReporteBarras";
import ReporteDonut from "./ReporteDonut";
import ReporteFiltros from "./ReporteFiltros";
import ReporteKpis from "./ReporteKpis";
import ReporteTabla from "./ReporteTabla";
import BotonExportar from "./BotonExportar";
import { descripcionCafetal } from "../../utils/cafetal";
import { descargarCsv } from "../../utils/exportarCsv";
import {
  TODAS,
  aNumero,
  contarPor,
  dentroDeRango,
  etiquetaEstadoRecepcion,
  etiquetaEtapa,
  etiquetaVariedad,
  formatoFechaHora,
  formatoKg,
  formatoNumero,
  mapaPor,
  nombreProductor,
  serieMensual,
  sumar,
} from "../../utils/reportes";

const OPCIONES_ESTADO = [
  { valor: TODAS, etiqueta: "Todas" },
  { valor: "COMPLETA", etiqueta: "Completadas" },
  { valor: "PENDIENTE", etiqueta: "Pendientes" },
  { valor: "CANCELADA", etiqueta: "Canceladas" },
];

const OPCIONES_VARIEDAD = [
  { valor: TODAS, etiqueta: "Todas" },
  { valor: "ARABICA", etiqueta: "Arábica" },
  { valor: "ROBUSTA", etiqueta: "Robusta" },
  { valor: "SIN_CLASIFICAR", etiqueta: "Sin clasificar" },
];

const OPCIONES_CALIDAD = [
  { valor: TODAS, etiqueta: "Todas" },
  { valor: "BUENA", etiqueta: "Buena" },
  { valor: "REGULAR", etiqueta: "Regular" },
];

const COLOR_VARIEDAD = {
  ARABICA: "#3E7039",
  ROBUSTA: "#b8743c",
  SIN_CLASIFICAR: "#94a3b8",
};

const claseEstado = (estado) => {
  if (estado === "COMPLETA") return "completada";
  if (estado === "CANCELADA") return "cancelada";
  return "pendiente";
};

export default function ReporteRecepciones({
  recepciones,
  calidades,
  desde,
  hasta,
  onDesde,
  onHasta,
  onLimpiar,
}) {
  const [productor, setProductor] = useState("TODOS");
  const [estado, setEstado] = useState(TODAS);
  const [variedad, setVariedad] = useState(TODAS);
  const [calidad, setCalidad] = useState(TODAS);

  const calidadPorRecepcion = useMemo(
    () =>
      mapaPor(
        calidades.filter((item) => item.idRecepcion != null),
        (item) => item.idRecepcion,
      ),
    [calidades],
  );

  const productores = useMemo(() => {
    const mapa = new Map();

    recepciones.forEach((recepcion) => {
      const info = recepcion.productor;
      if (!info?.idProductor) return;
      mapa.set(String(info.idProductor), nombreProductor(info));
    });

    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [recepciones]);

  const filtradas = useMemo(
    () =>
      recepciones.filter((recepcion) => {
        if (!dentroDeRango(recepcion.fechaHora, desde, hasta)) return false;
        if (estado !== TODAS && recepcion.estado !== estado) return false;

        if (variedad !== TODAS) {
          const sinClasificar = !recepcion.varianteCafe;
          if (variedad === "SIN_CLASIFICAR" && !sinClasificar) return false;
          if (variedad !== "SIN_CLASIFICAR" && recepcion.varianteCafe !== variedad) {
            return false;
          }
        }

        if (calidad !== TODAS && recepcion.calidadCafe !== calidad) return false;

        if (
          productor !== "TODOS" &&
          String(recepcion.productor?.idProductor) !== productor
        ) {
          return false;
        }

        return true;
      }),
    [recepciones, desde, hasta, estado, variedad, calidad, productor],
  );

  const operativas = useMemo(
    () => filtradas.filter((recepcion) => recepcion.estado !== "CANCELADA"),
    [filtradas],
  );

  const canceladas = filtradas.length - operativas.length;

  const kgOperativos = sumar(operativas, (recepcion) => recepcion.pesoInicial);

  const productoresAtendidos = new Set(
    operativas.map((recepcion) => recepcion.productor?.idProductor).filter(Boolean),
  ).size;

  const serie = useMemo(
    () =>
      serieMensual(
        operativas,
        (recepcion) => recepcion.fechaHora,
        (recepcion) => recepcion.pesoInicial,
      ).map((item) => ({
        etiqueta: item.etiqueta,
        valor: item.valor,
        detalle: `${formatoNumero(item.conteo)} rec.`,
      })),
    [operativas],
  );

  const datosVariedad = useMemo(() => {
    const conteo = contarPor(filtradas, (recepcion) => {
      if (!recepcion.varianteCafe) return "SIN_CLASIFICAR";
      return recepcion.varianteCafe;
    });
    const orden = ["ARABICA", "ROBUSTA", "SIN_CLASIFICAR"];

    return orden
      .map((clave) => {
        const encontrado = conteo.find((item) => item.clave === clave);
        return encontrado
          ? {
              etiqueta: etiquetaVariedad(clave === "SIN_CLASIFICAR" ? null : clave),
              valor: encontrado.valor,
              color: COLOR_VARIEDAD[clave],
            }
          : null;
      })
      .filter(Boolean);
  }, [filtradas]);

  const topProductores = useMemo(() => {
    const mapa = new Map();

    operativas.forEach((recepcion) => {
      const clave = String(recepcion.productor?.idProductor ?? "sin");
      const actual = mapa.get(clave) ?? {
        etiqueta: nombreProductor(recepcion.productor),
        valor: 0,
      };
      actual.valor += aNumero(recepcion.pesoInicial);
      mapa.set(clave, actual);
    });

    return [...mapa.values()]
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 8);
  }, [operativas]);

  const columnas = [
    {
      clave: "fecha",
      titulo: "Fecha",
      render: (recepcion) => formatoFechaHora(recepcion.fechaHora),
    },
    {
      clave: "productor",
      titulo: "Productor",
      render: (recepcion) => nombreProductor(recepcion.productor),
    },
    {
      clave: "cafetal",
      titulo: "Cafetal",
      render: (recepcion) => descripcionCafetal(recepcion.cafetal),
    },
    {
      clave: "comunidad",
      titulo: "Comunidad",
      render: (recepcion) => recepcion.productor?.comunidad || "—",
    },
    {
      clave: "pesoInicial",
      titulo: "Kg recibidos",
      alineacion: "reporte-numero",
      render: (recepcion) => formatoKg(recepcion.pesoInicial),
    },
    {
      clave: "variedad",
      titulo: "Variedad",
      render: (recepcion) => etiquetaVariedad(recepcion.varianteCafe),
    },
    {
      clave: "calidadCafe",
      titulo: "Calidad cereza",
      render: (recepcion) => <CalidadBadge valor={recepcion.calidadCafe} />,
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (recepcion) => (
        <span className={`reporte-badge ${claseEstado(recepcion.estado)}`}>
          {etiquetaEstadoRecepcion(recepcion.estado)}
        </span>
      ),
    },
    {
      clave: "etapa",
      titulo: "Etapa calidad",
      render: (recepcion) => {
        const registro = calidadPorRecepcion.get(
          String(recepcion.idRecepcion),
        );
        if (!registro) return "—";
        return etiquetaEtapa(registro.etapaActual);
      },
    },
  ];

  const exportar = () => {
    descargarCsv(
      "reporte-recepciones.csv",
      [
        "Fecha",
        "Productor",
        "Cafetal",
        "Comunidad",
        "Kg recibidos",
        "Variedad",
        "Calidad cereza",
        "Estado",
        "Etapa calidad",
        "Calidad final",
      ],
      filtradas.map((recepcion) => {
        const registro = calidadPorRecepcion.get(
          String(recepcion.idRecepcion),
        );
        return [
          formatoFechaHora(recepcion.fechaHora),
          nombreProductor(recepcion.productor),
          descripcionCafetal(recepcion.cafetal),
          recepcion.productor?.comunidad || "",
          formatoKg(recepcion.pesoInicial),
          etiquetaVariedad(recepcion.varianteCafe),
          recepcion.calidadCafe ?? "",
          etiquetaEstadoRecepcion(recepcion.estado),
          registro?.etapaActual ?? "",
          registro?.calidadFinal ?? "",
        ];
      }),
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
            deshabilitado={filtradas.length === 0}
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
          <span>Estado</span>
          <select
            value={estado}
            onChange={(evento) => setEstado(evento.target.value)}
          >
            {OPCIONES_ESTADO.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Variedad</span>
          <select
            value={variedad}
            onChange={(evento) => setVariedad(evento.target.value)}
          >
            {OPCIONES_VARIEDAD.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Calidad</span>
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
            titulo: "Operativas",
            valor: formatoNumero(operativas.length),
          },
          {
            titulo: "Canceladas",
            valor: formatoNumero(canceladas),
          },
          {
            titulo: "Kg operativos",
            valor: formatoKg(kgOperativos),
          },
          {
            titulo: "Productores",
            valor: formatoNumero(productoresAtendidos),
          },
        ]}
      />

      <div className="reporte-graficas">
        <div className="reporte-graficas-anchas">
          <ReporteBarras
            titulo="Recepciones y kg por mes"
            datos={serie}
            formato={formatoKg}
          />
        </div>

        <ReporteDonut
          titulo="Distribución por variedad"
          datos={datosVariedad}
          formato={formatoNumero}
        />

        <ReporteBarras
          titulo="Top productores por kg recibidos"
          datos={topProductores}
          formato={formatoKg}
          color="#b8743c"
        />
      </div>

      <ReporteTabla
        titulo="Detalle de recepciones"
        columnas={columnas}
        filas={filtradas}
        obtenerClave={(recepcion) => recepcion.idRecepcion}
        vacio="Sin recepciones en el rango y filtros seleccionados."
        renderDetalle={(recepcion) => {
          const registro = calidadPorRecepcion.get(
            String(recepcion.idRecepcion),
          );

          if (!registro) {
            return (
              <p className="reporte-vacio">
                Esta recepción no tiene evaluaciones de calidad registradas.
              </p>
            );
          }

          return (
            <div className="reporte-detalle-calidad">
              <div className="reporte-detalle-cabecera">
                <strong>Lote #{registro.idLote}</strong>
                <span>
                  Etapa actual: {etiquetaEtapa(registro.etapaActual)}
                </span>
              </div>
              <PanelCalidadLote calidad={registro} />
            </div>
          );
        }}
      />
    </div>
  );
}
