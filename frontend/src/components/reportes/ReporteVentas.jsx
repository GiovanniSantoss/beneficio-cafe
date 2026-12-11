import { useMemo, useState } from "react";
import CalidadBadge from "../CalidadBadge";
import ReporteBarras from "./ReporteBarras";
import ReporteFiltros from "./ReporteFiltros";
import ReporteKpis from "./ReporteKpis";
import ReporteTabla from "./ReporteTabla";
import BotonExportar from "./BotonExportar";
import { descargarCsv } from "../../utils/exportarCsv";
import {
  TODAS,
  aNumero,
  dentroDeRango,
  etiquetaVariedad,
  formatoFecha,
  formatoKg,
  formatoMoneda,
  formatoNumero,
  serieMensual,
  sumar,
} from "../../utils/reportes";

const variedadTexto = (valor) => (valor ? etiquetaVariedad(valor) : "—");

const claveMesConIngreso = (ventas) => {
  const mapa = new Map();

  ventas.forEach((venta) => {
    const clave = String(venta.fechaVenta).slice(0, 7);
    const actual = mapa.get(clave) ?? { clave, kg: 0, ingresos: 0, ventas: 0 };
    actual.kg += aNumero(venta.cantidadKg);
    actual.ingresos += aNumero(venta.importeTotal);
    actual.ventas += 1;
    mapa.set(clave, actual);
  });

  return [...mapa.values()].sort((a, b) => a.clave.localeCompare(b.clave));
};

export default function ReporteVentas({
  ventas,
  desde,
  hasta,
  onDesde,
  onHasta,
  onLimpiar,
}) {
  const [comprador, setComprador] = useState("TODOS");
  const [presentacion, setPresentacion] = useState("TODAS");
  const [variedad, setVariedad] = useState(TODAS);
  const [calidad, setCalidad] = useState(TODAS);

  const compradores = useMemo(() => {
    const mapa = new Map();
    ventas.forEach((venta) => {
      if (venta.idComprador == null) return;
      mapa.set(String(venta.idComprador), venta.comprador || "Sin nombre");
    });
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [ventas]);

  const presentaciones = useMemo(() => {
    const mapa = new Map();
    ventas.forEach((venta) => {
      if (!venta.presentacion) return;
      mapa.set(venta.presentacion, venta.presentacion);
    });
    return [...mapa.values()].sort((a, b) => a.localeCompare(b));
  }, [ventas]);

  const filtradas = useMemo(
    () =>
      ventas.filter((venta) => {
        if (!dentroDeRango(venta.fechaVenta, desde, hasta)) return false;
        if (
          comprador !== "TODOS" &&
          String(venta.idComprador) !== comprador
        ) {
          return false;
        }
        if (presentacion !== "TODAS" && venta.presentacion !== presentacion) {
          return false;
        }
        if (variedad !== TODAS && venta.varianteCafe !== variedad) return false;
        if (calidad !== TODAS && venta.calidadOro !== calidad) return false;
        return true;
      }),
    [ventas, desde, hasta, comprador, presentacion, variedad, calidad],
  );

  const kgVendidos = sumar(filtradas, (venta) => venta.cantidadKg);
  const ingresos = sumar(filtradas, (venta) => venta.importeTotal);
  const precioPromedio = kgVendidos > 0 ? ingresos / kgVendidos : null;

  const serie = useMemo(() => {
    const meses = claveMesConIngreso(filtradas);
    const etiquetas = serieMensual(
      filtradas,
      (venta) => venta.fechaVenta,
    ).map((item) => ({ clave: item.clave, etiqueta: item.etiqueta }));
    const mapaEtiquetas = new Map(etiquetas.map((item) => [item.clave, item]));

    return meses.map((mes) => ({
      ...mes,
      etiqueta: mapaEtiquetas.get(mes.clave)?.etiqueta ?? mes.clave,
    }));
  }, [filtradas]);

  const topCompradores = useMemo(() => {
    const mapa = new Map();

    filtradas.forEach((venta) => {
      const clave = String(venta.idComprador ?? "sin");
      const actual = mapa.get(clave) ?? {
        etiqueta: venta.comprador || "Sin nombre",
        valor: 0,
        kg: 0,
      };
      actual.valor += aNumero(venta.importeTotal);
      actual.kg += aNumero(venta.cantidadKg);
      mapa.set(clave, actual);
    });

    return [...mapa.values()]
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 8)
      .map((item) => ({
        etiqueta: item.etiqueta,
        valor: item.valor,
        detalle: `${formatoKg(item.kg)} kg`,
      }));
  }, [filtradas]);

  const columnas = [
    {
      clave: "idVenta",
      titulo: "Venta",
      render: (venta) => `#${venta.idVenta}`,
    },
    {
      clave: "fechaVenta",
      titulo: "Fecha",
      render: (venta) => formatoFecha(venta.fechaVenta),
    },
    {
      clave: "comprador",
      titulo: "Comprador",
      render: (venta) => venta.comprador || "—",
    },
    {
      clave: "varianteCafe",
      titulo: "Variedad",
      render: (venta) => variedadTexto(venta.varianteCafe),
    },
    {
      clave: "calidadOro",
      titulo: "Calidad ORO",
      render: (venta) =>
        venta.calidadOro ? (
          <CalidadBadge valor={venta.calidadOro} />
        ) : (
          "—"
        ),
    },
    {
      clave: "presentacion",
      titulo: "Presentación",
      render: (venta) => venta.presentacion || "—",
    },
    {
      clave: "cantidadKg",
      titulo: "Kg",
      alineacion: "reporte-numero",
      render: (venta) => formatoKg(venta.cantidadKg),
    },
    {
      clave: "precioKg",
      titulo: "Precio / kg",
      alineacion: "reporte-numero",
      render: (venta) => formatoMoneda(venta.precioKg),
    },
    {
      clave: "importeTotal",
      titulo: "Importe",
      alineacion: "reporte-numero",
      render: (venta) => formatoMoneda(venta.importeTotal),
    },
  ];

  const exportar = () => {
    descargarCsv(
      "reporte-ventas.csv",
      [
        "Venta",
        "Fecha",
        "Comprador",
        "Variedad",
        "Calidad ORO",
        "Presentación",
        "Kg",
        "Precio por kg",
        "Importe",
        "Lotes",
      ],
      filtradas.map((venta) => [
        `#${venta.idVenta}`,
        formatoFecha(venta.fechaVenta),
        venta.comprador || "",
        variedadTexto(venta.varianteCafe),
        venta.calidadOro ?? "",
        venta.presentacion ?? "",
        formatoKg(venta.cantidadKg),
        formatoMoneda(venta.precioKg),
        formatoMoneda(venta.importeTotal),
        (venta.lotes ?? []).map((lote) => `#${lote.idLote}`).join(" "),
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
            deshabilitado={filtradas.length === 0}
          />
        }
      >
        <label className="reporte-campo">
          <span>Comprador</span>
          <select
            value={comprador}
            onChange={(evento) => setComprador(evento.target.value)}
          >
            <option value="TODOS">Todos</option>
            {compradores.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="reporte-campo">
          <span>Presentación</span>
          <select
            value={presentacion}
            onChange={(evento) => setPresentacion(evento.target.value)}
          >
            <option value="TODAS">Todas</option>
            {presentaciones.map((nombre) => (
              <option key={nombre} value={nombre}>
                {nombre}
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
            <option value={TODAS}>Todas</option>
            <option value="ARABICA">Arábica</option>
            <option value="ROBUSTA">Robusta</option>
          </select>
        </label>

        <label className="reporte-campo">
          <span>Calidad ORO</span>
          <select
            value={calidad}
            onChange={(evento) => setCalidad(evento.target.value)}
          >
            <option value={TODAS}>Todas</option>
            <option value="BUENA">Buena</option>
            <option value="REGULAR">Regular</option>
          </select>
        </label>
      </ReporteFiltros>

      <ReporteKpis
        items={[
          {
            titulo: "Ventas",
            valor: formatoNumero(filtradas.length),
          },
          {
            titulo: "Kg vendidos",
            valor: formatoKg(kgVendidos),
          },
          {
            titulo: "Ingresos",
            valor: formatoMoneda(ingresos),
          },
          {
            titulo: "Precio promedio",
            valor:
              precioPromedio == null ? "—" : formatoMoneda(precioPromedio),
          },
        ]}
      />

      <div className="reporte-graficas">
        <ReporteBarras
          titulo="Kg vendidos por mes"
          datos={serie.map((mes) => ({
            etiqueta: mes.etiqueta,
            valor: mes.kg,
            detalle: `${formatoNumero(mes.ventas)} ventas`,
          }))}
          formato={formatoKg}
        />

        <ReporteBarras
          titulo="Ingresos por mes"
          datos={serie.map((mes) => ({
            etiqueta: mes.etiqueta,
            valor: mes.ingresos,
          }))}
          formato={formatoMoneda}
          color="#b8743c"
        />

        <div className="reporte-graficas-anchas">
          <ReporteBarras
            titulo="Top compradores por ingresos"
            datos={topCompradores}
            formato={formatoMoneda}
            color="#b8743c"
          />
        </div>
      </div>

      <ReporteTabla
        titulo="Detalle de ventas"
        columnas={columnas}
        filas={filtradas}
        obtenerClave={(venta) => venta.idVenta}
        vacio="Sin ventas en el rango y filtros seleccionados."
        renderDetalle={(venta) => {
          const lotes = Array.isArray(venta.lotes) ? venta.lotes : [];

          if (lotes.length === 0) {
            return (
              <p className="reporte-vacio">
                Esta venta no tiene desglose de lotes registrado.
              </p>
            );
          }

          return (
            <div className="reporte-detalle-venta">
              <table className="reporte-tabla reporte-tabla-detalle">
                <thead>
                  <tr>
                    <th>Lote</th>
                    <th>Productor</th>
                    <th>Cafetal</th>
                    <th>Ubicación</th>
                    <th className="reporte-numero">Kg</th>
                    <th className="reporte-numero">Ingreso atribuido</th>
                  </tr>
                </thead>
                <tbody>
                  {lotes.map((lote) => (
                    <tr key={lote.idLote}>
                      <td>#{lote.idLote}</td>
                      <td>{lote.productor || "—"}</td>
                      <td>{lote.cafetal || "—"}</td>
                      <td>{lote.ubicacion || "—"}</td>
                      <td className="reporte-numero">
                        {formatoKg(lote.cantidadKg)}
                      </td>
                      <td className="reporte-numero">
                        {formatoMoneda(
                          aNumero(lote.cantidadKg) * aNumero(venta.precioKg),
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="reporte-nota">
                El importe total de la venta se cuenta una sola vez. El ingreso
                por lote es atribuido (kg del lote × precio por kg).
              </p>
            </div>
          );
        }}
      />
    </div>
  );
}
