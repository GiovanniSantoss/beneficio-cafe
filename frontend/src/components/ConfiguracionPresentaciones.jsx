import { useEffect, useState } from "react";
import { sileo } from "sileo";

import { apiFetch } from "../api/client";

const API = "http://localhost:8080";
const GRANEL = "granel";

const numero = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

export default function ConfiguracionPresentaciones({ abierto, onCerrar }) {
  const [filas, setFilas] = useState([]);
  const [valores, setValores] = useState({});
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!abierto) return undefined;

    let activo = true;

    const cargar = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await apiFetch(`${API}/presentaciones`);
        if (!res.ok) throw new Error(`El servidor respondió ${res.status}.`);
        const data = await res.json();

        if (!activo) return;

        const lista = Array.isArray(data) ? data : [];
        const iniciales = {};

        for (const fila of lista) {
          iniciales[fila.idPresentacion] =
            fila.pesoKg == null ? "" : String(fila.pesoKg);
        }

        setFilas(lista);
        setValores(iniciales);
      } catch (e) {
        if (activo) setError(e?.message || "No se pudieron cargar los pesos.");
      } finally {
        if (activo) setLoading(false);
      }
    };

    cargar();

    return () => {
      activo = false;
    };
  }, [abierto]);

  const esGranel = (fila) =>
    fila.pesoKg == null || String(fila.nombre).toLowerCase() === GRANEL;

  const guardar = async () => {
    setGuardando(true);
    setError(null);

    try {
      const cambios = filas
        .filter((fila) => !esGranel(fila))
        .map((fila) => ({
          idPresentacion: fila.idPresentacion,
          pesoKg: numero(valores[fila.idPresentacion]),
        }));

      if (cambios.some((cambio) => cambio.pesoKg <= 0)) {
        throw new Error("Cada peso debe ser mayor a 0 kg.");
      }

      const res = await apiFetch(`${API}/presentaciones`, {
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

      sileo.success({
        title: "Pesos actualizados",
        description: "Las próximas ventas usarán los nuevos pesos.",
        position: "top-center",
      });

      // Avisa a otras vistas (p. ej. Ventas) para que recarguen los pesos.
      window.dispatchEvent(new Event("presentaciones-actualizadas"));
      onCerrar?.();
    } catch (e) {
      setError(e?.message || "No se pudieron guardar los pesos.");
    } finally {
      setGuardando(false);
    }
  };

  if (!abierto) return null;

  return (
    <div className="modal-overlay">
      <div className="modal">
        

        <h2>Configuración de presentaciones</h2>

        <p className="config-ayuda">
          
        </p>

        {loading ? (
          <p className="panel-vacio">Cargando presentaciones…</p>
        ) : error ? (
          <p className="venta-error" role="alert">
            {error}
          </p>
        ) : (
          <div className="config-presentaciones">
            {filas.map((fila) => (
              <div
                key={fila.idPresentacion}
                className="config-presentacion-fila"
              >
                <span>{fila.nombre}</span>

                {esGranel(fila) ? (
                  <span className="config-presentacion-fija">
                    Se captura directo en kg
                  </span>
                ) : (
                  <label className="config-peso">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      aria-label={`Peso en kg de ${fila.nombre}`}
                      value={valores[fila.idPresentacion] ?? ""}
                      onChange={(e) =>
                        setValores((actual) => ({
                          ...actual,
                          [fila.idPresentacion]: e.target.value,
                        }))
                      }
                    />
                    kg
                  </label>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={guardar}
            disabled={loading || guardando || Boolean(error) || filas.length === 0}
          >
            {guardando ? "Guardando…" : "Guardar pesos"}
          </button>
          <button type="button" className="btn-cancel" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
