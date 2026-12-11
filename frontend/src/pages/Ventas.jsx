import { useCallback, useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";
import Capa from "../components/Capa";
import CalidadBadge from "../components/CalidadBadge";
import FiltroEstado from "../components/FiltroEstado";
import { codigoVariante, nombreVariante } from "../utils/varianteCafe";
import { apiFetch } from "../api/client";

const API = "http://localhost:8080";

const SECCIONES = [
  { valor: "REGISTRAR", etiqueta: "Registrar" },
  { valor: "CONSULTAR", etiqueta: "Consultar" },
  { valor: "PRECIOS", etiqueta: "Precios" },
  { valor: "COMPRADORES", etiqueta: "Compradores" },
];

const VARIANTES = ["ARABICA", "ROBUSTA"];
const CALIDADES = ["BUENA", "REGULAR"];

const ETIQUETA_VARIANTE = { ARABICA: "Arábica", ROBUSTA: "Robusta" };
const ETIQUETA_CALIDAD = { BUENA: "Buena", REGULAR: "Regular" };

const COMPRADOR_INICIAL = {
  nombreEmpresa: "",
  direccion: "",
  telefono: "",
  contacto: "",
  activo: true,
};

const numero = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

const clavePrecio = (variante, calidad) => `${variante}-${calidad}`;

const formatoKg = (valor) =>
  numero(valor).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const formatoMoneda = (valor) =>
  numero(valor).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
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

const calidadOroDe = (item) =>
  item?.calidad?.etapas?.find((etapa) => etapa.etapa === "ORO")?.calificacion ??
  null;

const nombreProductor = (item) => {
  if (!item?.productor) return "—";
  const nombre = `${item.productor.nombre ?? ""} ${
    item.productor.apellido ?? ""
  }`.trim();
  return nombre || "—";
};

const referenciaLote = (item) =>
  item?.cafetal?.numParcela || item?.ubicacion || item?.cafetal?.ubicacion || "—";

const lotesDeVenta = (venta) => (Array.isArray(venta?.lotes) ? venta.lotes : []);

const idsLotesDeVenta = (venta) => {
  const ids = lotesDeVenta(venta).map((lote) => `#${lote.idLote}`);
  return ids.length > 0 ? ids.join(", ") : "—";
};

const productoresDeVenta = (venta) => {
  const nombres = [
    ...new Set(lotesDeVenta(venta).map((lote) => lote.productor).filter(Boolean)),
  ];
  return nombres.length > 0 ? nombres.join(", ") : "—";
};

const referenciasDeVenta = (venta) => {
  const refs = [
    ...new Set(lotesDeVenta(venta).map((lote) => lote.cafetal).filter(Boolean)),
  ];
  return refs.length > 0 ? refs.join(", ") : "—";
};

const formDesdePrecios = (lista) => {
  const form = {};

  for (const variante of VARIANTES) {
    for (const calidad of CALIDADES) {
      form[clavePrecio(variante, calidad)] = "0";
    }
  }

  for (const precio of lista || []) {
    form[clavePrecio(precio.varianteCafe, precio.calidad)] = String(
      precio.precioKg ?? 0,
    );
  }

  return form;
};

const mensajeErrorFetch = (error, contexto) => {
  if (error instanceof TypeError && /Failed to fetch/i.test(error.message)) {
    return `No se pudo conectar con el backend (${API}). Verifica que el servidor esté iniciado.`;
  }
  return error?.message || contexto;
};

export default function Ventas() {
  const [seccion, setSeccion] = useState("REGISTRAR");

  const [compradores, setCompradores] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [precios, setPrecios] = useState([]);
  const [presentaciones, setPresentaciones] = useState([]);
  const [lotes, setLotes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [busquedaVentas, setBusquedaVentas] = useState("");
  const [filtroComprador, setFiltroComprador] = useState("TODOS");

  const [modalVenta, setModalVenta] = useState(null);
  const [modalComprador, setModalComprador] = useState(null);

  const [preciosForm, setPreciosForm] = useState({});
  const [guardandoPrecios, setGuardandoPrecios] = useState(false);

  const cargarTodo = useCallback(async () => {
    try {
      const respuestas = await Promise.all([
        apiFetch(`${API}/compradores`),
        apiFetch(`${API}/ventas`),
        apiFetch(`${API}/precios`),
        apiFetch(`${API}/presentaciones`),
        apiFetch(`${API}/inventario?soloVendibles=true`),
      ]);

      for (const res of respuestas) {
        if (!res.ok) {
          throw new Error(`El servidor respondió ${res.status}.`);
        }
      }

      const [compradoresData, ventasData, preciosData, presentacionesData, lotesData] =
        await Promise.all(respuestas.map((res) => res.json()));

      setCompradores(Array.isArray(compradoresData) ? compradoresData : []);
      setVentas(Array.isArray(ventasData) ? ventasData : []);
      const preciosLista = Array.isArray(preciosData) ? preciosData : [];
      setPrecios(preciosLista);
      setPreciosForm(formDesdePrecios(preciosLista));
      setPresentaciones(
        Array.isArray(presentacionesData) ? presentacionesData : [],
      );
      setLotes(Array.isArray(lotesData) ? lotesData : []);
      setError(null);
    } catch (e) {
      setError(mensajeErrorFetch(e, "No se pudo cargar la información de ventas."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Recarga los pesos cuando se editan desde Configuración del Header.
  useEffect(() => {
    const recargar = () => {
      cargarTodo();
    };

    window.addEventListener("presentaciones-actualizadas", recargar);

    return () => {
      window.removeEventListener("presentaciones-actualizadas", recargar);
    };
  }, [cargarTodo]);

  useEffect(() => {
    if (!modalVenta && !modalComprador) return undefined;

    const contenido = document.querySelector(".content");

    if (!contenido) return undefined;

    const anterior = contenido.style.overflow;
    contenido.style.overflow = "hidden";

    return () => {
      contenido.style.overflow = anterior;
    };
  }, [modalVenta, modalComprador]);

  const precioDe = useCallback(
    (variante, calidad) => {
      const encontrado = precios.find(
        (precio) =>
          precio.varianteCafe === variante &&
          precio.calidad === calidad &&
          precio.activo !== false,
      );
      return encontrado ? numero(encontrado.precioKg) : 0;
    },
    [precios],
  );

  const compradoresActivos = useMemo(
    () => compradores.filter((comprador) => comprador.activo),
    [compradores],
  );

  const hayPrecios = useMemo(
    () => precios.some((precio) => numero(precio.precioKg) > 0),
    [precios],
  );

  const ventasFiltradas = useMemo(() => {
    const texto = busquedaVentas.trim().toLowerCase();

    return ventas.filter((venta) => {
      if (
        filtroComprador !== "TODOS" &&
        String(venta.idComprador) !== filtroComprador
      ) {
        return false;
      }

      if (!texto) return true;

      return [
        venta.comprador,
        venta.presentacion,
        venta.varianteCafe,
        ...lotesDeVenta(venta).flatMap((lote) => [
          lote.idLote,
          lote.productor,
          lote.cafetal,
        ]),
      ].some((valor) => String(valor ?? "").toLowerCase().includes(texto));
    });
  }, [ventas, busquedaVentas, filtroComprador]);

  const lotesCompatibles = useMemo(() => {
    if (!modalVenta?.variante || !modalVenta?.calidad) return [];

    return lotes.filter(
      (item) =>
        item.estadoCafe?.toUpperCase() === "ORO" &&
        item.recepcion?.varianteCafe === modalVenta.variante &&
        calidadOroDe(item) === modalVenta.calidad,
    );
  }, [lotes, modalVenta?.variante, modalVenta?.calidad]);

  const ventaCalc = useMemo(() => {
    if (!modalVenta) return null;

    const presentacion =
      presentaciones.find(
        (item) =>
          String(item.idPresentacion) === String(modalVenta.idPresentacion),
      ) ?? null;

    const esGranel = presentacion ? presentacion.pesoKg == null : false;
    const pesoUnitario =
      presentacion?.pesoKg == null ? null : numero(presentacion.pesoKg);
    const unidades = numero(modalVenta.unidades);

    const kgSolicitado = presentacion
      ? esGranel
        ? unidades
        : unidades * numero(pesoUnitario)
      : 0;

    const precioKg =
      modalVenta.variante && modalVenta.calidad
        ? precioDe(modalVenta.variante, modalVenta.calidad)
        : 0;

    const asignaciones = Object.entries(modalVenta.asignaciones ?? {})
      .map(([idLote, valor]) => ({
        idLote: Number(idLote),
        cantidadKg: numero(valor),
      }))
      .filter((item) => item.cantidadKg > 0);

    const asignado = asignaciones.reduce(
      (suma, item) => suma + item.cantidadKg,
      0,
    );

    const stockCompatible = lotesCompatibles.reduce(
      (suma, item) => suma + numero(item.stockActual),
      0,
    );

    return {
      presentacion,
      esGranel,
      pesoUnitario,
      unidades,
      kg: kgSolicitado,
      precioKg,
      total: kgSolicitado * precioKg,
      asignaciones,
      asignado,
      restante: kgSolicitado - asignado,
      stockCompatible,
    };
  }, [modalVenta, presentaciones, precioDe, lotesCompatibles]);

  const motivoNoVender = useMemo(() => {
    if (!modalVenta || !ventaCalc) return null;
    if (!modalVenta.variante) return "Selecciona la variedad del café.";
    if (!modalVenta.calidad) return "Selecciona la calidad ORO.";
    if (!ventaCalc.presentacion) return "Selecciona la presentación.";
    if (ventaCalc.unidades <= 0) return "Captura una cantidad mayor a 0.";
    if (ventaCalc.kg <= 0) return "La cantidad en kg debe ser mayor a 0.";
    if (lotesCompatibles.length === 0) {
      return "No hay lotes ORO disponibles con esa variedad y calidad.";
    }
    if (ventaCalc.precioKg <= 0) {
      return `Configura el precio de ${ETIQUETA_VARIANTE[modalVenta.variante]} ${
        ETIQUETA_CALIDAD[modalVenta.calidad]
      } en la pestaña Precios.`;
    }
    if (ventaCalc.kg > ventaCalc.stockCompatible) {
      return `Solo hay ${formatoKg(
        ventaCalc.stockCompatible,
      )} kg en lotes compatibles.`;
    }
    if (ventaCalc.asignaciones.length === 0) {
      return "Selecciona al menos un lote y asigna kilogramos.";
    }

    for (const asignacion of ventaCalc.asignaciones) {
      const lote = lotesCompatibles.find(
        (item) => item.idLote === asignacion.idLote,
      );
      if (!lote) {
        return `El lote #${asignacion.idLote} no es compatible.`;
      }
      if (asignacion.cantidadKg > numero(lote.stockActual)) {
        return `El lote #${asignacion.idLote} solo tiene ${formatoKg(
          lote.stockActual,
        )} kg.`;
      }
    }

    if (Math.abs(ventaCalc.restante) > 0.005) {
      return ventaCalc.restante > 0
        ? `Faltan ${formatoKg(ventaCalc.restante)} kg por asignar.`
        : `Sobran ${formatoKg(Math.abs(ventaCalc.restante))} kg asignados.`;
    }

    return null;
  }, [modalVenta, ventaCalc, lotesCompatibles]);

  const abrirVenta = (comprador) => {
    const predeterminada =
      presentaciones.find(
        (presentacion) => presentacion.nombre.toLowerCase() === "saco",
      ) ?? presentaciones[0];

    setModalVenta({
      comprador,
      variante: "",
      calidad: "",
      idPresentacion: predeterminada?.idPresentacion ?? "",
      unidades: "",
      asignaciones: {},
      guardando: false,
      error: null,
    });
  };

  const cambiarVariante = (variante) => {
    setModalVenta((actual) =>
      actual ? { ...actual, variante, asignaciones: {}, error: null } : actual,
    );
  };

  const cambiarCalidad = (calidad) => {
    setModalVenta((actual) =>
      actual ? { ...actual, calidad, asignaciones: {}, error: null } : actual,
    );
  };

  const alternarLote = (idLote) => {
    setModalVenta((actual) => {
      if (!actual) return actual;
      const asignaciones = { ...actual.asignaciones };

      if (Object.prototype.hasOwnProperty.call(asignaciones, idLote)) {
        delete asignaciones[idLote];
      } else {
        asignaciones[idLote] = "";
      }

      return { ...actual, asignaciones, error: null };
    });
  };

  const cambiarAsignacion = (idLote, valor) => {
    setModalVenta((actual) =>
      actual
        ? {
            ...actual,
            asignaciones: { ...actual.asignaciones, [idLote]: valor },
            error: null,
          }
        : actual,
    );
  };

  const guardarVenta = async () => {
    if (!modalVenta || !ventaCalc) return;

    if (motivoNoVender) {
      setModalVenta((actual) =>
        actual ? { ...actual, error: motivoNoVender } : actual,
      );
      return;
    }

    setModalVenta((actual) =>
      actual ? { ...actual, guardando: true, error: null } : actual,
    );

    try {
      const res = await apiFetch(`${API}/ventas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idComprador: modalVenta.comprador.idComprador,
          idPresentacion: ventaCalc.presentacion.idPresentacion,
          unidades: ventaCalc.unidades,
          varianteCafe: modalVenta.variante,
          calidad: modalVenta.calidad,
          lotes: ventaCalc.asignaciones,
        }),
      });

      if (!res.ok) {
        let detalle = "";
        try {
          const body = await res.json();
          detalle = body.message || body.error || "";
        } catch {
          /* respuesta sin JSON */
        }
        throw new Error(detalle || `El servidor respondió ${res.status}.`);
      }

      setModalVenta(null);
      sileo.success({
        title: "Venta registrada",
        description: `${modalVenta.comprador.nombreEmpresa} · ${ventaCalc.asignaciones
          .map((item) => `#${item.idLote}`)
          .join(", ")}`,
        position: "top-center",
      });
      await cargarTodo();
    } catch (e) {
      setModalVenta((actual) =>
        actual
          ? {
              ...actual,
              guardando: false,
              error: mensajeErrorFetch(e, "No se pudo registrar la venta."),
            }
          : actual,
      );
    }
  };

  const abrirNuevoComprador = () => {
    setModalComprador({
      id: null,
      form: { ...COMPRADOR_INICIAL },
      errores: {},
      guardando: false,
      error: null,
    });
  };

  const abrirEditarComprador = (comprador) => {
    setModalComprador({
      id: comprador.idComprador,
      form: {
        nombreEmpresa: comprador.nombreEmpresa ?? "",
        direccion: comprador.direccion ?? "",
        telefono: comprador.telefono ?? "",
        contacto: comprador.contacto ?? "",
        activo: Boolean(comprador.activo),
      },
      errores: {},
      guardando: false,
      error: null,
    });
  };

  const guardarComprador = async () => {
    if (!modalComprador) return;

    const errores = {};
    if (!modalComprador.form.nombreEmpresa.trim()) {
      errores.nombreEmpresa = "El nombre de la empresa es obligatorio.";
    }

    if (Object.keys(errores).length > 0) {
      setModalComprador((actual) => ({ ...actual, errores }));
      return;
    }

    setModalComprador((actual) =>
      actual ? { ...actual, guardando: true, error: null } : actual,
    );

    try {
      const url = modalComprador.id
        ? `${API}/compradores/${modalComprador.id}`
        : `${API}/compradores`;

      const res = await apiFetch(url, {
        method: modalComprador.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...modalComprador.form,
          nombreEmpresa: modalComprador.form.nombreEmpresa.trim(),
        }),
      });

      if (!res.ok) {
        let detalle = "";
        try {
          const body = await res.json();
          detalle = body.message || body.error || "";
        } catch {
          /* respuesta sin JSON */
        }
        throw new Error(detalle || `El servidor respondió ${res.status}.`);
      }

      setModalComprador(null);
      sileo.success({
        title: modalComprador.id
          ? "Comprador actualizado"
          : "Comprador registrado",
        position: "top-center",
      });
      await cargarTodo();
    } catch (e) {
      setModalComprador((actual) =>
        actual
          ? {
              ...actual,
              guardando: false,
              error: mensajeErrorFetch(e, "No se pudo guardar el comprador."),
            }
          : actual,
      );
    }
  };

  const alternarComprador = (comprador) => {
    const reactivando = !comprador.activo;

    const ejecutar = async () => {
      const res = await apiFetch(`${API}/compradores/${comprador.idComprador}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`El servidor respondió ${res.status}.`);
      await cargarTodo();
    };

    sileo.promise(ejecutar(), {
      loading: {
        title: reactivando ? "Reactivando comprador…" : "Desactivando comprador…",
      },
      success: {
        title: reactivando ? "Comprador reactivado" : "Comprador desactivado",
      },
      position: "top-center",
      error: (err) => ({
        title: "No se pudo actualizar",
        description: err?.message || "Intenta de nuevo.",
        position: "top-center",
      }),
    });
  };

  const cambiarPrecio = (variante, calidad, valor) => {
    setPreciosForm((actual) => ({
      ...actual,
      [clavePrecio(variante, calidad)]: valor,
    }));
  };

  const guardarPrecios = async () => {
    setGuardandoPrecios(true);

    try {
      const cambios = [];
      for (const variante of VARIANTES) {
        for (const calidad of CALIDADES) {
          cambios.push({
            varianteCafe: variante,
            calidad,
            precioKg: numero(preciosForm[clavePrecio(variante, calidad)]),
          });
        }
      }

      const res = await apiFetch(`${API}/precios`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cambios),
      });

      if (!res.ok) {
        let detalle = "";
        try {
          const body = await res.json();
          detalle = body.message || body.error || "";
        } catch {
          /* respuesta sin JSON */
        }
        throw new Error(detalle || `El servidor respondió ${res.status}.`);
      }

      const data = await res.json();
      setPrecios(Array.isArray(data) ? data : []);
      setPreciosForm(formDesdePrecios(data));
      sileo.success({ title: "Precios actualizados", position: "top-center" });
    } catch (e) {
      sileo.error({
        title: "No se pudieron guardar los precios",
        description: mensajeErrorFetch(e, "Intenta de nuevo."),
        position: "top-center",
      });
    } finally {
      setGuardandoPrecios(false);
    }
  };

  const sinLotes = !loading && lotes.length === 0;

  return (
    <div className="ventas-page">
      <div className="ventas-cabecera">
        <div>
          <h1 className="ventas-titulo">Ventas</h1>
          <p className="ventas-subtitulo">
          </p>
        </div>

        <FiltroEstado
          valor={seccion}
          onChange={setSeccion}
          opciones={SECCIONES}
          dinamico
        />
      </div>

      {error && (
        <div className="ventas-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn-primary" onClick={cargarTodo}>
            Reintentar
          </button>
        </div>
      )}

      {!hayPrecios && !loading && (
        <div className="ventas-aviso">
          <strong>Configura los precios por kg.</strong> Antes de registrar una
          venta, captura los 4 precios en la pestaña <em>Precios</em>.
        </div>
      )}

      {/* ============================ REGISTRAR ============================ */}
      {seccion === "REGISTRAR" && (
        <Capa
          numero="01"
          titulo="Compradores disponibles"
          acciones={
            <span className="ventas-contador">
              {compradoresActivos.length} activo(s) · {lotes.length} lote(s)
              vendible(s)
            </span>
          }
        >
          {loading ? (
            <p className="ventas-vacio">Cargando compradores…</p>
          ) : sinLotes ? (
            <p className="ventas-vacio">
              No hay lotes en etapa ORO con stock disponible.
            </p>
          ) : compradoresActivos.length === 0 ? (
            <p className="ventas-vacio">
              No hay compradores activos. Regístralos en la pestaña{" "}
              <em>Compradores</em>.
            </p>
          ) : (
            <div className="compradores-grid">
              {compradoresActivos.map((comprador) => (
                <article key={comprador.idComprador} className="comprador-card">
                  <div className="comprador-cabecera">
                    <span className="comprador-avatar" aria-hidden="true">
                      {(comprador.nombreEmpresa || "?").charAt(0).toUpperCase()}
                    </span>
                    <div className="comprador-info">
                      <h3>{comprador.nombreEmpresa}</h3>
                      <span className="comprador-contacto">
                        {comprador.contacto || "Sin contacto"}
                      </span>
                    </div>
                  </div>

                  <dl className="comprador-meta">
                    <div>
                      <dt>Teléfono</dt>
                      <dd>{comprador.telefono || "—"}</dd>
                    </div>
                    <div>
                      <dt>Dirección</dt>
                      <dd>{comprador.direccion || "—"}</dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    className="btn-primary comprador-vender"
                    onClick={() => abrirVenta(comprador)}
                  >
                    Vender
                  </button>
                </article>
              ))}
            </div>
          )}
        </Capa>
      )}

      {/* ============================ CONSULTAR ============================ */}
      {seccion === "CONSULTAR" && (
        <Capa
          numero="02"
          titulo="Historial de ventas"
          flush
          acciones={
            <span className="ventas-contador">
              Mostrando {ventasFiltradas.length} de {ventas.length} venta(s)
            </span>
          }
        >
          <div className="capa-toolbar">
            <input
              className="search-input"
              type="text"
              aria-label="Buscar venta"
              placeholder="Buscar comprador, lote, productor…"
              value={busquedaVentas}
              onChange={(e) => setBusquedaVentas(e.target.value)}
            />

            <select
              aria-label="Filtrar por comprador"
              value={filtroComprador}
              onChange={(e) => setFiltroComprador(e.target.value)}
            >
              <option value="TODOS">Todos los compradores</option>
              {compradores.map((comprador) => (
                <option
                  key={comprador.idComprador}
                  value={String(comprador.idComprador)}
                >
                  {comprador.nombreEmpresa}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn-clear"
              onClick={() => {
                setBusquedaVentas("");
                setFiltroComprador("TODOS");
              }}
            >
              Limpiar
            </button>
          </div>

          <div className="table-container ventas-tabla-historial">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Comprador</th>
                  <th>Lote</th>
                  <th>Productor</th>
                  <th>Variedad</th>
                  <th>Calidad ORO</th>
                  <th>Presentación</th>
                  <th>Unidades</th>
                  <th>Kg</th>
                  <th>Precio/kg</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="tabla-vacia">
                      Cargando ventas…
                    </td>
                  </tr>
                ) : ventasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="tabla-vacia">
                      No hay ventas registradas.
                    </td>
                  </tr>
                ) : (
                  ventasFiltradas.map((venta) => (
                    <tr key={venta.idVenta}>
                      <td>{formatoFecha(venta.fechaVenta)}</td>
                      <td>{venta.comprador || "—"}</td>
                      <td title={referenciasDeVenta(venta)}>
                        {idsLotesDeVenta(venta)}
                      </td>
                      <td>{productoresDeVenta(venta)}</td>
                      <td>
                        {venta.varianteCafe ? (
                          <span
                            className="badge-variedad"
                            title={nombreVariante(venta.varianteCafe)}
                          >
                            {codigoVariante(venta.varianteCafe)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <CalidadBadge valor={venta.calidadOro} />
                      </td>
                      <td>{venta.presentacion || "—"}</td>
                      <td>
                        {venta.presentacion === "Granel"
                          ? "—"
                          : formatoKg(venta.unidades)}
                      </td>
                      <td>{formatoKg(venta.cantidadKg)}</td>
                      <td>{formatoMoneda(venta.precioKg)}</td>
                      <td className="venta-total-celda">
                        {formatoMoneda(venta.importeTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Capa>
      )}

      {/* ============================= PRECIOS ============================= */}
      {seccion === "PRECIOS" && (
        <Capa
          numero="03"
          titulo="Precios por kg"
          
        >
          <div className="precios-grid">
            {VARIANTES.map((variante) =>
              CALIDADES.map((calidad) => (
                <label
                  key={clavePrecio(variante, calidad)}
                  className="precio-card"
                >
                  <span className="precio-card-titulo">
                    {ETIQUETA_VARIANTE[variante]}{" "}
                    <span
                      className={`badge-calidad ${
                        calidad === "BUENA" ? "buena" : "regular"
                      }`}
                    >
                      {ETIQUETA_CALIDAD[calidad]}
                    </span>
                  </span>

                  <span className="precio-card-input">
                    <span aria-hidden="true">$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      aria-label={`Precio por kg de ${ETIQUETA_VARIANTE[variante]} ${ETIQUETA_CALIDAD[calidad]}`}
                      value={preciosForm[clavePrecio(variante, calidad)] ?? ""}
                      onChange={(e) =>
                        cambiarPrecio(variante, calidad, e.target.value)
                      }
                    />
                    <span className="precio-card-unidad">/ kg</span>
                  </span>
                </label>
              )),
            )}
          </div>

          

          <div className="precios-acciones">
            <button
              type="button"
              className="btn-primary"
              onClick={guardarPrecios}
              disabled={guardandoPrecios}
            >
              {guardandoPrecios ? "Guardando…" : "Guardar precios"}
            </button>
          </div>
        </Capa>
      )}

      {/* =========================== COMPRADORES =========================== */}
      {seccion === "COMPRADORES" && (
        <Capa
          numero="04"
          titulo="Compradores"
          
          flush
          acciones={
            <button
              type="button"
              className="btn-primary"
              onClick={abrirNuevoComprador}
            >
              Nuevo comprador
            </button>
          }
        >
          <div className="table-container ventas-tabla-compradores">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Empresa</th>
                  <th>Contacto</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="tabla-vacia">
                      Cargando compradores…
                    </td>
                  </tr>
                ) : compradores.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="tabla-vacia">
                      No hay compradores registrados.
                    </td>
                  </tr>
                ) : (
                  compradores.map((comprador) => (
                    <tr key={comprador.idComprador}>
                      <td>{comprador.idComprador}</td>
                      <td>{comprador.nombreEmpresa}</td>
                      <td>{comprador.contacto || "—"}</td>
                      <td>{comprador.telefono || "—"}</td>
                      <td>{comprador.direccion || "—"}</td>
                      <td>
                        <span
                          className={
                            comprador.activo
                              ? "status-activo"
                              : "status-inactivo"
                          }
                        >
                          {comprador.activo ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            type="button"
                            className="btn-edit"
                            onClick={() => abrirEditarComprador(comprador)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className={
                              comprador.activo ? "btn-delete" : "btn-reactivar"
                            }
                            onClick={() => alternarComprador(comprador)}
                          >
                            {comprador.activo ? "Desactivar" : "Reactivar"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Capa>
      )}

      {/* ======================== MODAL NUEVA VENTA ======================== */}
      {modalVenta && (
        <div className="modal-overlay">
          <div className="modal venta-modal">
            

            <h2>Nueva venta</h2>

            <div className="venta-comprador">
              <span className="comprador-avatar" aria-hidden="true">
                {(modalVenta.comprador.nombreEmpresa || "?")
                  .charAt(0)
                  .toUpperCase()}
              </span>
              <div>
                <strong>{modalVenta.comprador.nombreEmpresa}</strong>
                <span
                  title={[
                    modalVenta.comprador.contacto,
                    modalVenta.comprador.telefono,
                    modalVenta.comprador.direccion,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {modalVenta.comprador.contacto || "Sin contacto"}
                  {modalVenta.comprador.telefono
                    ? ` · ${modalVenta.comprador.telefono}`
                    : ""}
                  {modalVenta.comprador.direccion
                    ? ` · ${modalVenta.comprador.direccion}`
                    : ""}
                </span>
              </div>
            </div>

            <form
              className="venta-form venta-form-multilote"
              onSubmit={(e) => {
                e.preventDefault();
                guardarVenta();
              }}
            >
              <section className="venta-seccion venta-seccion-a campo-completo">
                <h3 className="venta-seccion-titulo">A. Selección del café</h3>

                <div className="venta-seccion-grid">
                  <label className="campo">
                    <span>Variedad</span>
                    <select
                      value={modalVenta.variante}
                      onChange={(e) => cambiarVariante(e.target.value)}
                    >
                      <option value="">Selecciona variedad…</option>
                      <option value="ARABICA">Arábica</option>
                      <option value="ROBUSTA">Robusta</option>
                    </select>
                  </label>

                  <label className="campo">
                    <span>Calidad ORO</span>
                    <select
                      value={modalVenta.calidad}
                      onChange={(e) => cambiarCalidad(e.target.value)}
                    >
                      <option value="">Selecciona calidad…</option>
                      <option value="BUENA">Buena</option>
                      <option value="REGULAR">Regular</option>
                    </select>
                  </label>
                </div>

                <p className="venta-hint">
                  {modalVenta.variante && modalVenta.calidad
                    ? `Lotes compatibles: ${
                        lotesCompatibles.length
                      } · ${formatoKg(ventaCalc?.stockCompatible ?? 0)} kg`
                    : "Selecciona variedad y calidad para ver lotes compatibles."}
                </p>
              </section>

              <section className="venta-seccion venta-seccion-b campo-completo">
                <h3 className="venta-seccion-titulo">B. Presentación</h3>

                <div className="venta-seccion-grid">
                  <label className="campo">
                    <span>Presentación</span>
                    <select
                      value={modalVenta.idPresentacion}
                      onChange={(e) =>
                        setModalVenta((actual) => ({
                          ...actual,
                          idPresentacion: e.target.value,
                        }))
                      }
                    >
                      <option value="">Selecciona presentación…</option>
                      {presentaciones.map((presentacion) => (
                        <option
                          key={presentacion.idPresentacion}
                          value={presentacion.idPresentacion}
                        >
                          {presentacion.nombre}
                          {presentacion.pesoKg == null
                            ? " (kg directo)"
                            : ` (${formatoKg(presentacion.pesoKg)} kg)`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="campo">
                    <span>
                      {ventaCalc?.esGranel
                        ? "Cantidad (kg)"
                        : "Cantidad (unidades)"}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0"
                      value={modalVenta.unidades}
                      onChange={(e) =>
                        setModalVenta((actual) => ({
                          ...actual,
                          unidades: e.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <p className="venta-equivalencia">
                  {ventaCalc?.presentacion
                    ? ventaCalc.esGranel
                      ? `Solicitado: ${formatoKg(ventaCalc.kg)} kg`
                      : `Solicitado: ${formatoKg(
                          ventaCalc.kg,
                        )} kg · ${formatoKg(ventaCalc.unidades)} × ${formatoKg(
                          ventaCalc.pesoUnitario,
                        )} kg`
                    : "Selecciona presentación y cantidad para calcular el peso."}
                </p>
              </section>

              <section className="venta-seccion venta-seccion-c campo-completo">
                <h3 className="venta-seccion-titulo">C. Lotes a utilizar</h3>

                {!modalVenta.variante || !modalVenta.calidad ? (
                  <p className="venta-vacio">
                    Selecciona variedad y calidad para ver los lotes
                    disponibles.
                  </p>
                ) : lotesCompatibles.length === 0 ? (
                  <p className="venta-vacio">
                    No hay lotes ORO disponibles con esa variedad y calidad.
                  </p>
                ) : (
                  <div className="lotes-seleccion">
                    {lotesCompatibles.map((lote) => {
                      const seleccionado =
                        Object.prototype.hasOwnProperty.call(
                          modalVenta.asignaciones,
                          lote.idLote,
                        );

                      return (
                        <div
                          key={lote.idLote}
                          className={`lote-seleccion-card ${
                            seleccionado ? "activo" : ""
                          }`}
                        >
                          <label className="lote-seleccion-cabecera">
                            <input
                              type="checkbox"
                              checked={seleccionado}
                              onChange={() => alternarLote(lote.idLote)}
                            />
                            <span className="lote-seleccion-texto">
                              <strong>#{lote.idLote}</strong>
                              <span>
                                {nombreProductor(lote)} · {referenciaLote(lote)}
                              </span>
                            </span>
                          </label>

                          {seleccionado ? (
                            <div className="lote-seleccion-asignacion">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                max={numero(lote.stockActual)}
                                placeholder="0"
                                title={`Disponible: ${formatoKg(
                                  lote.stockActual,
                                )} kg`}
                                value={
                                  modalVenta.asignaciones[lote.idLote] ?? ""
                                }
                                onChange={(e) =>
                                  cambiarAsignacion(
                                    lote.idLote,
                                    e.target.value,
                                  )
                                }
                              />
                              <span className="lote-seleccion-disponible">
                                / {formatoKg(lote.stockActual)} kg
                              </span>
                              <button
                                type="button"
                                className="lote-seleccion-retirar"
                                onClick={() => alternarLote(lote.idLote)}
                                title="Retirar lote"
                                aria-label={`Retirar lote ${lote.idLote}`}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <span className="lote-chip-kg">
                              {formatoKg(lote.stockActual)} kg
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="venta-resumen-lotes">
                  <span>
                    Solicitado{" "}
                    <strong>{formatoKg(ventaCalc?.kg ?? 0)} kg</strong>
                  </span>
                  <span>
                    Asignado{" "}
                    <strong>{formatoKg(ventaCalc?.asignado ?? 0)} kg</strong>
                  </span>
                  <span
                    className={
                      Math.abs(ventaCalc?.restante ?? 0) > 0.005
                        ? "restante pendiente"
                        : "restante completo"
                    }
                  >
                    Restante{" "}
                    <strong>{formatoKg(ventaCalc?.restante ?? 0)} kg</strong>
                  </span>
                </div>
              </section>

              <section className="venta-seccion venta-seccion-d campo-completo">
                <h3 className="venta-seccion-titulo">D. Resumen comercial</h3>

                <div className="venta-comercial">
                  <div className="campo venta-comercial-dato">
                    <span>Precio vigente por kg</span>
                    <span className="campo-fijo campo-precio">
                      {formatoMoneda(ventaCalc?.precioKg ?? 0)}
                    </span>
                  </div>

                  <div className="campo venta-comercial-dato">
                    <span>Importe total</span>
                    <span className="campo-fijo campo-precio campo-total">
                      {formatoMoneda(ventaCalc?.total ?? 0)}
                    </span>
                  </div>

                  {(modalVenta.error || motivoNoVender) && (
                    <p className="venta-comercial-error" role="alert">
                      {modalVenta.error || motivoNoVender}
                    </p>
                  )}

                  <div className="venta-acciones">
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={Boolean(motivoNoVender) || modalVenta.guardando}
                    >
                      {modalVenta.guardando
                        ? "Registrando…"
                        : "Registrar venta"}
                    </button>

                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => setModalVenta(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </section>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL COMPRADOR ======================= */}
      {modalComprador && (
        <div className="modal-overlay">
          <div className="modal">

            <h2>
              {modalComprador.id ? "Editar comprador" : "Nuevo comprador"}
            </h2>

            <form
              className="venta-form"
              onSubmit={(e) => {
                e.preventDefault();
                guardarComprador();
              }}
            >
              <label className="campo campo-completo">
                <span>Nombre de la empresa *</span>
                <input
                  type="text"
                  maxLength={150}
                  value={modalComprador.form.nombreEmpresa}
                  onChange={(e) =>
                    setModalComprador((actual) => ({
                      ...actual,
                      form: {
                        ...actual.form,
                        nombreEmpresa: e.target.value,
                      },
                      errores: {
                        ...actual.errores,
                        nombreEmpresa: undefined,
                      },
                    }))
                  }
                />
                {modalComprador.errores.nombreEmpresa && (
                  <small className="error-text">
                    {modalComprador.errores.nombreEmpresa}
                  </small>
                )}
              </label>

              <label className="campo">
                <span>Contacto</span>
                <input
                  type="text"
                  maxLength={100}
                  value={modalComprador.form.contacto}
                  onChange={(e) =>
                    setModalComprador((actual) => ({
                      ...actual,
                      form: { ...actual.form, contacto: e.target.value },
                    }))
                  }
                />
              </label>

              <label className="campo">
                <span>Teléfono</span>
                <input
                  type="text"
                  maxLength={20}
                  value={modalComprador.form.telefono}
                  onChange={(e) =>
                    setModalComprador((actual) => ({
                      ...actual,
                      form: { ...actual.form, telefono: e.target.value },
                    }))
                  }
                />
              </label>

              <label className="campo campo-completo">
                <span>Dirección</span>
                <input
                  type="text"
                  maxLength={200}
                  value={modalComprador.form.direccion}
                  onChange={(e) =>
                    setModalComprador((actual) => ({
                      ...actual,
                      form: { ...actual.form, direccion: e.target.value },
                    }))
                  }
                />
              </label>

              {modalComprador.error && (
                <p className="venta-error campo-completo" role="alert">
                  {modalComprador.error}
                </p>
              )}

              <div className="form-actions campo-completo">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={modalComprador.guardando}
                >
                  {modalComprador.guardando ? "Guardando…" : "Guardar"}
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setModalComprador(null)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
