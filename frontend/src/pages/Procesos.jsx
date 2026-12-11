import { useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";
import TablaProcesos from "../components/TablaProcesos";
import FiltroEstado from "../components/FiltroEstado";
import BuscadorProductores from "../components/BuscadorProductores";
import SelectorCalidad from "../components/SelectorCalidad";
import { ETIQUETAS_ETAPA } from "../utils/calidad";
import { normalizar } from "../utils/texto";

import { apiFetch } from "../api/client";

const API = "http://localhost:8080";

const etapaResultante = (etapaActual) => {
  if (etapaActual === "CEREZA") return "PERGAMINO";
  if (etapaActual === "PERGAMINO") return "ORO";
  return null;
};

export default function Procesos() {
  const [lotes, setLotes] = useState([]);
  const [calidades, setCalidades] = useState([]);
  const [loteSeleccionado, setLoteSeleccionado] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState("PENDIENTE");
  const [filtroEtapa, setFiltroEtapa] = useState("TODAS");
  const [fecha, setFecha] = useState(""); // "YYYY-MM-DD" o "" = sin filtro
  const [busqueda, setBusqueda] = useState("");
  // Productor elegido desde las sugerencias: filtra exacto por id
  const [productorFiltro, setProductorFiltro] = useState(null);

  const [pesoResultante, setPesoResultante] = useState("");
  const [calidad, setCalidad] = useState("BUENA");

  const [loading, setLoading] = useState(true);

  const cargarLotes = async () => {
    try {
      const [l, q] = await Promise.all([
        apiFetch(`${API}/lotes`).then((r) => r.json()),
        apiFetch(`${API}/calidad/lotes`).then((r) => r.json()),
      ]);

      setLotes(l);
      setCalidades(q);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarLotes();
  }, []);

  const calidadesPorLote = useMemo(() => {
    const mapa = new Map();
    calidades.forEach((c) => mapa.set(c.idLote, c));
    return mapa;
  }, [calidades]);

  const guardarProceso = async () => {
    try {
      if (!calidad) {
        sileo.warning({
          title: "Calidad requerida",
          description: "Selecciona la calidad de la etapa resultante.",
          position: "top-center",
        });
        return;
      }

      const body = {
        lote: {
          idLote: loteSeleccionado.idLote,
        },
        empleado: {
          idEmpleado: 1,
        },
        tipoProceso:
          loteSeleccionado.estadoCafe === "CEREZA"
            ? "DESPULPADO"
            : "SECADO",
        pesoResultante: Number(pesoResultante),
        calidad,
      };

      const response = await apiFetch(`${API}/procesos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.text();
        sileo.error({
          title: "No se pudo registrar el proceso",
          description: error || "El servidor no devolvió detalles.",
          position: "top-center",
        });
        return;
      }

      sileo.success({
        title: "Proceso registrado",
        description: `Lote #${loteSeleccionado.idLote} actualizado correctamente.`,
        position: "top-center",
      });

      setLoteSeleccionado(null);
      setPesoResultante("");
      setCalidad("BUENA");

      await cargarLotes();
    } catch (error) {
      console.error(error);
      sileo.error({
        title: "Error al registrar el proceso",
        description: error?.message || "Intenta de nuevo.",
        position: "top-center",
      });
    }
  };

  // Productores únicos que aparecen en los lotes cargados (sin fetch extra)
  const productores = useMemo(() => {
    const mapa = new Map();

    lotes.forEach((l) => {
      const p = l.recepcion?.productor;
      if (p?.idProductor != null) mapa.set(p.idProductor, p);
    });

    return [...mapa.values()];
  }, [lotes]);

  const lotesFiltrados = lotes
    .filter((l) => filtroEstado === "TODOS" || l.estado === filtroEstado)
    .filter((l) => filtroEtapa === "TODAS" || l.estadoCafe === filtroEtapa)
    .filter((l) => {
      // Si se eligió una sugerencia, filtrar exactamente por ese productor
      if (productorFiltro) {
        return (
          l.recepcion?.productor?.idProductor === productorFiltro.idProductor
        );
      }

      const q = normalizar(busqueda).trim();
      if (!q) return true;

      return normalizar(
        `${l.recepcion?.productor?.nombre ?? ""} ${l.recepcion?.productor?.apellido ?? ""}`,
      ).includes(q);
    })
    .filter((l) => {
      if (!fecha) return true;

      // Mismo criterio que Recepciones: día local de la fecha de recepción
      const d = new Date(l.recepcion?.fechaHora);
      if (Number.isNaN(d.getTime())) return false;

      const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return local === fecha;
    });

  const etapaDestino = loteSeleccionado
    ? etapaResultante(loteSeleccionado.estadoCafe)
    : null;

  return (
    <div>
      <div className="header-productores">
        <h2>Procesos</h2>

        <div className="header-actions">
          <input
            type="date"
            className="date-input"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            aria-label="Filtrar por fecha de recepción"
          />

          <select
            className="select-filtro"
            value={filtroEtapa}
            onChange={(e) => setFiltroEtapa(e.target.value)}
            aria-label="Filtrar por etapa del café"
          >
            <option value="TODAS">Todas las etapas</option>
            <option value="CEREZA">Cereza</option>
            <option value="PERGAMINO">Pergamino</option>
            <option value="ORO">Oro</option>
          </select>

          <BuscadorProductores
            productores={productores}
            value={busqueda}
            onChange={(texto) => {
              setBusqueda(texto);
              setProductorFiltro(null);
            }}
            onSelect={(p) => {
              setBusqueda(`${p.nombre} ${p.apellido}`.trim());
              setProductorFiltro(p);
            }}
            placeholder="Buscar productor..."
          />

          <FiltroEstado
            valor={filtroEstado}
            onChange={setFiltroEstado}
            dinamico
            opciones={[
              { valor: "PENDIENTE", etiqueta: "Pendientes" },
              { valor: "PROCESADO", etiqueta: "Procesados" },
              { valor: "CANCELADO", etiqueta: "Cancelados" },
              { valor: "TODOS", etiqueta: "Todos" },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <TablaProcesos
          lotes={lotesFiltrados}
          calidadesPorLote={calidadesPorLote}
          onActualizar={cargarLotes}
          onProcesar={(lote) => {
            setCalidad("BUENA");
            setPesoResultante("");
            setLoteSeleccionado(lote);
          }}
        />
      )}

      {loteSeleccionado && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Procesar Lote</h2>

            <form
              className="form-recepcion"
              onSubmit={(e) => {
                e.preventDefault();
                guardarProceso();
              }}
            >
              <input
                type="text"
                value={loteSeleccionado.idLote}
                disabled
              />

              <input
                type="text"
                value={loteSeleccionado.estadoCafe}
                disabled
              />

              <input
                type="number"
                placeholder="Peso resultante"
                value={pesoResultante}
                onChange={(e) =>
                  setPesoResultante(e.target.value)
                }
              />

              <SelectorCalidad
                label={`Calidad de la etapa ${ETIQUETAS_ETAPA[etapaDestino] ?? ""}`}
                value={calidad}
                onChange={setCalidad}
              />

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Guardar
                </button>

                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setLoteSeleccionado(null)}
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
