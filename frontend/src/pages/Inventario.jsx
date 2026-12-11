import { useCallback, useEffect, useRef, useState } from "react";
import Capa from "../components/Capa";
import ResumenInventario from "../components/ResumenInventario";
import GraficaEtapas from "../components/GraficaEtapas";
import TablaInventario from "../components/TablaInventario";
import DetalleInventario from "../components/DetalleInventario";
import InformacionComplementariaInventario from "../components/InformacionComplementariaInventario";
import ModalConsultaInventario from "../components/ModalConsultaInventario";
import CalidadBadge from "../components/CalidadBadge";
import { codigoVariante, nombreVariante } from "../utils/varianteCafe";
import "../styles/Inventario.css";

import { apiFetch } from "../api/client";

const API = "http://localhost:8080";

const FILTROS_INICIALES = {
  q: "",
  etapa: "TODAS",
  estado: "CON_STOCK",
  soloVendibles: false,
};

const formatoKg = (valor) =>
  Number(valor ?? 0).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const formatoFecha = (valor) => {
  if (!valor) return "—";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "—";
  return fecha.toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  });
};

const ETIQUETA_ETAPA = {
  CEREZA: "Cereza",
  PERGAMINO: "Pergamino",
  ORO: "Oro",
};

const ESTADO_STOCK = {
  VENDIBLE: { clase: "vendible", texto: "Vendible" },
  EN_PROCESO: { clase: "en-proceso", texto: "En proceso" },
  AGOTADO: { clase: "agotado", texto: "Agotado" },
  CANCELADO: { clase: "cancelado", texto: "Cancelado" },
  SIN_INVENTARIO: { clase: "sin-inventario", texto: "Sin inventario" },
};

function EsqueletoResumen() {
  return (
    <div className="esqueleto-resumen" aria-hidden="true">
      <div className="esqueleto-kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="esqueleto-bloque" />
        ))}
      </div>

      <div className="esqueleto-paneles">
        <div className="esqueleto-bloque esqueleto-alto" />
        <div className="esqueleto-bloque esqueleto-alto" />
      </div>
    </div>
  );
}

function Inventario() {
  const [resumen, setResumen] = useState(null);
  const [items, setItems] = useState([]);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [qDebounced, setQDebounced] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [vista, setVista] = useState("graficas");

  const fetchingRef = useRef(false);
  const requestIdRef = useRef(0);

  const [detalle, setDetalle] = useState(null);
  const [modalCalidad, setModalCalidad] = useState({
    abierto: false,
    loading: false,
    error: null,
    filas: [],
  });
  const [modalVariedades, setModalVariedades] = useState({
    abierto: false,
    loading: false,
    error: null,
    filas: [],
  });

  // Evita consultar en cada tecla
  useEffect(() => {
    const t = setTimeout(() => setQDebounced(filtros.q), 300);
    return () => clearTimeout(t);
  }, [filtros.q]);

  const cargarResumen = useCallback(async () => {
    const res = await apiFetch(`${API}/inventario/resumen`);
    if (!res.ok) throw new Error("No se pudo cargar el resumen de inventario.");
    return res.json();
  }, []);

  const cargarListado = useCallback(async () => {
    const params = new URLSearchParams();

    if (filtros.etapa !== "TODAS") params.set("etapa", filtros.etapa);
    if (filtros.estado !== "TODOS") params.set("estado", filtros.estado);
    if (qDebounced.trim()) params.set("q", qDebounced.trim());
    if (filtros.soloVendibles) params.set("soloVendibles", "true");

    const res = await apiFetch(`${API}/inventario?${params.toString()}`);
    if (!res.ok) throw new Error("No se pudo cargar el inventario.");
    return res.json();
  }, [filtros.etapa, filtros.estado, filtros.soloVendibles, qDebounced]);

  const refrescar = useCallback(
    async ({ silencioso = false } = {}) => {
      if (silencioso && fetchingRef.current) return;
      fetchingRef.current = true;
      const reqId = ++requestIdRef.current;
      if (!silencioso) setLoading(true);

      try {
        const [r, l] = await Promise.all([cargarResumen(), cargarListado()]);
        if (reqId !== requestIdRef.current) return;
        setResumen(r);
        setItems(l);
        setError(null);
      } catch (e) {
        if (reqId !== requestIdRef.current) return;
        // Refresco silencioso: no borra datos previos ni interrumpe la vista.
        if (!silencioso) setError(e.message);
      } finally {
        if (reqId === requestIdRef.current) {
          fetchingRef.current = false;
          setLoading(false);
        }
      }
    },
    [cargarResumen, cargarListado],
  );

  // Carga inicial y recarga al cambiar filtros/búsqueda.
  useEffect(() => {
    const t = setTimeout(() => {
      void refrescar();
    }, 0);
    return () => clearTimeout(t);
  }, [refrescar]);

  // Actualización automática constante (sin polling cuando la pestaña está oculta).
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

  const abrirDetalle = async (idLote) => {
    setDetalle({ idLote, data: null, loading: true, error: null });

    try {
      const res = await apiFetch(`${API}/inventario/lote/${idLote}`);
      if (!res.ok) throw new Error("No se pudo cargar el detalle del lote.");
      const data = await res.json();
      setDetalle({ idLote, data, loading: false, error: null });
    } catch (e) {
      setDetalle({ idLote, data: null, loading: false, error: e.message });
    }
  };

  const mensajeErrorFetch = (error, contexto) => {
    if (error instanceof TypeError && /Failed to fetch/i.test(error.message)) {
      return `No se pudo conectar con el backend (${API}). Verifica que el servidor esté iniciado y actualizado.`;
    }
    return error?.message || contexto;
  };

  const abrirModalCalidad = async () => {
    setModalCalidad({ abierto: true, loading: true, error: null, filas: [] });

    try {
      const res = await apiFetch(`${API}/inventario/calidad/detalle`);
      if (!res.ok) throw new Error("No se pudo cargar la clasificación de calidad.");
      const filas = await res.json();
      setModalCalidad({ abierto: true, loading: false, error: null, filas: Array.isArray(filas) ? filas : [] });
    } catch (e) {
      setModalCalidad({
        abierto: true,
        loading: false,
        error: mensajeErrorFetch(e, "No se pudo cargar la clasificación de calidad."),
        filas: [],
      });
    }
  };

  const abrirModalVariedades = async () => {
    setModalVariedades({ abierto: true, loading: true, error: null, filas: [] });

    try {
      const res = await apiFetch(`${API}/inventario/variedades/detalle`);
      if (!res.ok) throw new Error("No se pudo cargar el detalle de variedades.");
      const filas = await res.json();
      setModalVariedades({ abierto: true, loading: false, error: null, filas: Array.isArray(filas) ? filas : [] });
    } catch (e) {
      setModalVariedades({
        abierto: true,
        loading: false,
        error: mensajeErrorFetch(e, "No se pudo cargar el detalle de variedades."),
        filas: [],
      });
    }
  };

  const cerrarModalCalidad = useCallback(() => {
    setModalCalidad((actual) => ({ ...actual, abierto: false }));
  }, []);

  const cerrarModalVariedades = useCallback(() => {
    setModalVariedades((actual) => ({ ...actual, abierto: false }));
  }, []);

  const limpiarFiltros = () => setFiltros(FILTROS_INICIALES);

  const alertas = resumen
    ? [
        {
          clave: "cancelados",
          texto: `${resumen.lotesCancelados} lote(s) cancelado(s)`,
          activa: resumen.lotesCancelados > 0,
        },
        {
          clave: "sin-inventario",
          texto: `${resumen.lotesSinInventario} lote(s) sin fila de inventario`,
          activa: resumen.lotesSinInventario > 0,
        },
        {
          clave: "agotados",
          texto: `${resumen.lotesAgotados} lote(s) agotado(s)`,
          activa: resumen.lotesAgotados > 0,
        },
      ]
    : [];

  const alertasActivas = alertas.filter((a) => a.activa);

  return (
    <div className="inventario-page">
      <div className="inventario-cabecera">
        <div>
          <h1 className="inventario-titulo">Inventario</h1>
          
        </div>

        <div className="inventario-cabecera-acciones">
          <div
            className="vista-pildora"
            data-vista={vista}
            role="group"
            aria-label="Cambiar vista de inventario"
          >
            <button
              type="button"
              aria-pressed={vista === "graficas"}
              onClick={() => setVista("graficas")}
            >
              Gráficas
            </button>
            <button
              type="button"
              aria-pressed={vista === "tabla"}
              onClick={() => setVista("tabla")}
            >
              Tabla
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="inventario-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn-primary" onClick={() => refrescar()}>
            Reintentar
          </button>
        </div>
      )}

      {vista === "graficas" && (
        <Capa
          numero="01"
          titulo="Resumen general"
          
        >
          {loading ? (
            <EsqueletoResumen />
          ) : (
            <>
              <ResumenInventario resumen={resumen} />

              <div className="inventario-grid">
                <GraficaEtapas kgPorEtapa={resumen?.kgPorEtapa} />

                <section className="subseccion">
                  <h3 className="subseccion-titulo">Alertas</h3>

                  {alertasActivas.length === 0 ? (
                    <p className="alertas-ok">Sin alertas de inventario.</p>
                  ) : (
                    <ul className="alertas-lista">
                      {alertasActivas.map((a) => (
                        <li key={a.clave} className="alerta-activa">
                          {a.texto}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <InformacionComplementariaInventario
                calidad={resumen?.calidad}
                variedades={resumen?.variedades}
                resumenCargado={Boolean(resumen)}
                onConsultarCalidad={abrirModalCalidad}
                onConsultarVariedades={abrirModalVariedades}
              />
            </>
          )}
        </Capa>
      )}

      {vista === "tabla" && (
        <Capa
          numero="02"
          titulo="Existencias por lote"
          
          flush
          acciones={
            <span className="inventario-contador">
              Mostrando {items.length} de {resumen?.lotesTotales ?? 0} lotes
            </span>
          }
        >
          <div className="capa-toolbar">
            <input
              className="search-input"
              type="text"
              aria-label="Buscar lote, productor o parcela"
              placeholder="Buscar lote, productor o parcela…"
              value={filtros.q}
              onChange={(e) => setFiltros({ ...filtros, q: e.target.value })}
            />

            <select
              aria-label="Filtrar por etapa"
              value={filtros.etapa}
              onChange={(e) => setFiltros({ ...filtros, etapa: e.target.value })}
            >
              <option value="TODAS">Todas las etapas</option>
              <option value="CEREZA">Cereza</option>
              <option value="PERGAMINO">Pergamino</option>
              <option value="ORO">Oro</option>
            </select>

            <select
              aria-label="Filtrar por estado"
              value={filtros.estado}
              onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
            >
              <option value="CON_STOCK">Con stock</option>
              <option value="VENDIBLE">Vendible</option>
              <option value="EN_PROCESO">En proceso</option>
              <option value="AGOTADO">Agotado</option>
              <option value="CANCELADO">Cancelado</option>
              <option value="SIN_INVENTARIO">Sin inventario</option>
              <option value="TODOS">Todos</option>
            </select>

            <label className="inventario-check">
              <input
                type="checkbox"
                checked={filtros.soloVendibles}
                onChange={(e) =>
                  setFiltros({ ...filtros, soloVendibles: e.target.checked })
                }
              />
              Solo ORO vendible
            </label>

            <button type="button" className="btn-clear" onClick={limpiarFiltros}>
              Limpiar
            </button>
          </div>

          {loading ? (
            <div className="capa-esqueleto-tabla" aria-hidden="true">
              <div className="esqueleto-bloque esqueleto-tabla" />
            </div>
          ) : (
            <TablaInventario items={items} onVerDetalle={abrirDetalle} />
          )}
        </Capa>
      )}

      <DetalleInventario detalle={detalle} onCerrar={() => setDetalle(null)} />

      <ModalConsultaInventario
        abierto={modalCalidad.abierto}
        titulo="Consultar clasificación"
        onCerrar={cerrarModalCalidad}
      >
        {modalCalidad.loading && <p className="panel-vacio">Cargando clasificación…</p>}
        {modalCalidad.error && <p className="inventario-modal-error">{modalCalidad.error}</p>}
        {!modalCalidad.loading && !modalCalidad.error && (
          <div className="table-container tabla-modal-inventario">
            <table>
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Productor</th>
                  <th>Cafetal</th>
                  <th>Variedad</th>
                  <th>Etapa</th>
                  <th>Clasificación</th>
                  <th>Fecha evaluación</th>
                  <th>Kg actuales</th>
                </tr>
              </thead>
              <tbody>
                {modalCalidad.filas.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="tabla-vacia">
                      No hay evaluaciones registradas.
                    </td>
                  </tr>
                ) : (
                  modalCalidad.filas.map((fila, indice) => (
                    <tr key={`${fila.idLote}-${fila.etapaEvaluada}-${indice}`}>
                      <td>#{fila.idLote}</td>
                      <td>{fila.productor || "—"}</td>
                      <td>{fila.cafetal || "—"}</td>
                      <td>
                        {fila.varianteCafe ? (
                          <span
                            className="badge-variedad"
                            title={`Café ${nombreVariante(fila.varianteCafe)}`}
                          >
                            {codigoVariante(fila.varianteCafe)}
                          </span>
                        ) : "—"}
                      </td>
                      <td>
                        <span className={`badge-etapa ${(fila.etapaEvaluada ?? "").toLowerCase()}`}>
                          {ETIQUETA_ETAPA[fila.etapaEvaluada] ?? fila.etapaEvaluada ?? "—"}
                        </span>
                      </td>
                      <td>
                        <CalidadBadge valor={fila.clasificacion} />
                      </td>
                      <td>{formatoFecha(fila.fechaEvaluacion)}</td>
                      <td>{formatoKg(fila.stockActual)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </ModalConsultaInventario>

      <ModalConsultaInventario
        abierto={modalVariedades.abierto}
        titulo="Consultar detalle"
        onCerrar={cerrarModalVariedades}
      >
        {modalVariedades.loading && <p className="panel-vacio">Cargando variedades…</p>}
        {modalVariedades.error && (
          <p className="inventario-modal-error">{modalVariedades.error}</p>
        )}
        {!modalVariedades.loading && !modalVariedades.error && (
          <div className="table-container tabla-modal-inventario">
            <table>
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Productor</th>
                  <th>Cafetal</th>
                  <th>Variedad</th>
                  <th>Etapa</th>
                  <th>Kg registrados</th>
                  <th>Estado</th>
                  <th>Actualización</th>
                </tr>
              </thead>
              <tbody>
                {modalVariedades.filas.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="tabla-vacia">
                      No hay variedades registradas.
                    </td>
                  </tr>
                ) : (
                  modalVariedades.filas.map((fila, indice) => {
                    const estado = ESTADO_STOCK[fila.estadoStock] ?? {
                      clase: "agotado",
                      texto: fila.estadoStock ?? "—",
                    };
                    return (
                      <tr key={`${fila.idLote}-${fila.varianteCafe}-${indice}`}>
                        <td>#{fila.idLote}</td>
                        <td>{fila.productor || "—"}</td>
                        <td>{fila.cafetal || "—"}</td>
                        <td>
                          {fila.varianteCafe ? (
                            <span
                              className="badge-variedad"
                              title={`Café ${fila.nombreVariedad ?? nombreVariante(fila.varianteCafe)}`}
                            >
                              {codigoVariante(fila.varianteCafe)}
                            </span>
                          ) : "—"}
                        </td>
                        <td>
                          <span className={`badge-etapa ${(fila.etapaActual ?? "").toLowerCase()}`}>
                            {ETIQUETA_ETAPA[fila.etapaActual] ?? fila.etapaActual ?? "—"}
                          </span>
                        </td>
                        <td>{formatoKg(fila.kilogramos)}</td>
                        <td>
                          <span className={`badge-estado ${estado.clase}`}>{estado.texto}</span>
                        </td>
                        <td>{formatoFecha(fila.fechaActualizacion)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </ModalConsultaInventario>
    </div>
  );
}

export default Inventario;
