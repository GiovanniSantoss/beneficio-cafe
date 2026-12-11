import { useCallback, useEffect, useRef, useState } from "react";
import FiltroEstado from "../components/FiltroEstado";
import ReporteRecepciones from "../components/reportes/ReporteRecepciones";
import ReporteProduccion from "../components/reportes/ReporteProduccion";
import ReporteVentas from "../components/reportes/ReporteVentas";
import { imprimirReporte } from "../utils/exportarCsv";
import { rangoTexto } from "../utils/reportes";
import { apiFetch } from "../api/client";
import "../styles/reportes.css";

const API = "http://localhost:8080";

const VISTAS = [
  { valor: "RECEPCIONES", etiqueta: "Recepciones" },
  { valor: "PRODUCCION", etiqueta: "Producción" },
  { valor: "VENTAS", etiqueta: "Ventas" },
];

const DATOS_INICIALES = {
  recepciones: [],
  lotes: [],
  procesos: [],
  calidades: [],
  ventas: [],
};

const normalizarRol = (rol) =>
  String(rol || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

export default function Reportes({ usuario }) {
  const [datos, setDatos] = useState(DATOS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [vista, setVista] = useState("RECEPCIONES");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const fetchingRef = useRef(false);
  const requestIdRef = useRef(0);
  const datosRef = useRef(DATOS_INICIALES);

  const autorizado = ["dueno", "propietario"].includes(
    normalizarRol(usuario?.rol),
  );

  const obtenerDatos = useCallback(async () => {
    const respuestas = await Promise.all([
      apiFetch(`${API}/recepciones`),
      apiFetch(`${API}/lotes`),
      apiFetch(`${API}/procesos`),
      apiFetch(`${API}/calidad/lotes`),
      apiFetch(`${API}/ventas`),
    ]);

    const fallo = respuestas.find((respuesta) => !respuesta.ok);
    if (fallo) {
      throw new Error(`El servidor respondió ${fallo.status}.`);
    }

    const [recepciones, lotes, procesos, calidades, ventas] =
      await Promise.all(respuestas.map((respuesta) => respuesta.json()));

    return {
      recepciones: Array.isArray(recepciones) ? recepciones : [],
      lotes: Array.isArray(lotes) ? lotes : [],
      procesos: Array.isArray(procesos) ? procesos : [],
      calidades: Array.isArray(calidades) ? calidades : [],
      ventas: Array.isArray(ventas) ? ventas : [],
    };
  }, []);

  const refrescar = useCallback(
    async ({ silencioso = false } = {}) => {
      if (silencioso && fetchingRef.current) return;
      fetchingRef.current = true;
      const reqId = ++requestIdRef.current;
      if (!silencioso) {
        setCargando(true);
        setError(null);
      }

      try {
        const nuevos = await obtenerDatos();
        if (reqId !== requestIdRef.current) return;
        setDatos(nuevos);
        datosRef.current = nuevos;
        setError(null);
      } catch (excepcion) {
        if (reqId !== requestIdRef.current) return;
        const mensaje =
          excepcion?.message || "No se pudieron cargar los datos de reportes.";
        const sinDatos =
          !datosRef.current?.recepciones?.length &&
          !datosRef.current?.lotes?.length &&
          !datosRef.current?.procesos?.length &&
          !datosRef.current?.ventas?.length;
        if (!silencioso || sinDatos) setError(mensaje);
      } finally {
        if (reqId === requestIdRef.current) {
          fetchingRef.current = false;
          setCargando(false);
        }
      }
    },
    [obtenerDatos],
  );

  // Carga inicial.
  useEffect(() => {
    const t = setTimeout(() => {
      void refrescar();
    }, 0);
    return () => clearTimeout(t);
  }, [refrescar]);

  // Actualización automática constante (solo con pestaña visible).
  useEffect(() => {
    const INTERVALO_MS = 30000;
    const tick = () => {
      if (document.visibilityState === "visible") {
        refrescar({ silencioso: true });
      }
    };
    const id = setInterval(tick, INTERVALO_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refrescar({ silencioso: true });
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refrescar]);

  const limpiarFechas = () => {
    setDesde("");
    setHasta("");
  };

  if (!autorizado) {
    return (
      <div className="reportes-page">
        <div className="reporte-panel reporte-acceso">
          <h2>Acceso restringido</h2>
          <p>Este módulo está disponible únicamente para el rol Dueño.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reportes-page">
      <header className="reportes-cabecera">
        <div>
          <h1 className="reportes-titulo">Reportes</h1>
          <p className="reportes-subtitulo">
            {rangoTexto(desde, hasta)}
          </p>
        </div>

        <div className="reportes-cabecera-acciones">
          <FiltroEstado
            valor={vista}
            onChange={setVista}
            opciones={VISTAS}
            dinamico
          />

          <button
            type="button"
            className="btn-primary"
            onClick={imprimirReporte}
            disabled={cargando || !!error}
          >
            Imprimir / PDF
          </button>
        </div>
      </header>

      {cargando && (
        <div className="reporte-panel reporte-estado" role="status">
          Cargando datos reales de recepciones, producción y ventas...
        </div>
      )}

      {!cargando && error && (
        <div className="reporte-panel reporte-error">
          <p>{error}</p>
          <button type="button" className="btn-secundario" onClick={() => refrescar()}>
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <>
          {vista === "RECEPCIONES" && (
            <ReporteRecepciones
              recepciones={datos.recepciones}
              calidades={datos.calidades}
              desde={desde}
              hasta={hasta}
              onDesde={setDesde}
              onHasta={setHasta}
              onLimpiar={limpiarFechas}
            />
          )}

          {vista === "PRODUCCION" && (
            <ReporteProduccion
              lotes={datos.lotes}
              procesos={datos.procesos}
              calidades={datos.calidades}
              desde={desde}
              hasta={hasta}
              onDesde={setDesde}
              onHasta={setHasta}
              onLimpiar={limpiarFechas}
            />
          )}

          {vista === "VENTAS" && (
            <ReporteVentas
              ventas={datos.ventas}
              desde={desde}
              hasta={hasta}
              onDesde={setDesde}
              onHasta={setHasta}
              onLimpiar={limpiarFechas}
            />
          )}
        </>
      )}
    </div>
  );
}
