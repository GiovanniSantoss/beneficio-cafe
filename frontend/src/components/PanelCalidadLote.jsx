import { Fragment } from "react";
import CalidadBadge from "./CalidadBadge";
import {
  ETAPAS,
  ETIQUETAS_ETAPA,
  etapaAlcanzada,
  formatoFechaCalidad,
} from "../utils/calidad";

export default function PanelCalidadLote({ calidad, historial = [] }) {
  if (!calidad) return null;

  const porEtapa = new Map(
    (calidad.etapas ?? []).map((etapa) => [etapa.etapa, etapa]),
  );

  return (
    <section className="panel-calidad">
      <div className="calidad-pasos">
        {ETAPAS.map((etapa, indice) => {
          const evaluacion = porEtapa.get(etapa);
          const alcanzada = etapaAlcanzada(calidad.etapaActual, etapa);

          return (
            <Fragment key={etapa}>
              <div
                className={`calidad-paso ${
                  evaluacion?.calificacion ? "evaluada" : ""
                } ${alcanzada ? "" : "futura"}`}
              >
                <span className="calidad-paso-nombre">
                  {ETIQUETAS_ETAPA[etapa]}
                </span>

                {evaluacion?.calificacion ? (
                  <CalidadBadge valor={evaluacion.calificacion} />
                ) : (
                  <span className="calidad-paso-sin">
                    {alcanzada ? "Sin evaluar" : "Aún no alcanzada"}
                  </span>
                )}

                {evaluacion?.fechaHora && (
                  <span className="calidad-paso-fecha">
                    {formatoFechaCalidad(evaluacion.fechaHora)}
                  </span>
                )}
              </div>

              {indice < ETAPAS.length - 1 && (
                <span className="calidad-flecha" aria-hidden="true">
                  →
                </span>
              )}
            </Fragment>
          );
        })}
      </div>

      <div className="calidad-final">
        <span>Calidad final</span>
        <CalidadBadge
          valor={calidad.calidadFinal}
          estado={calidad.estadoCalidad}
        />
      </div>

      {historial.length > 0 && (
        <div className="calidad-historial-bloque">
          <h4 className="calidad-historial-titulo">Historial de evaluaciones</h4>

          <ul className="calidad-historial">
            {historial.map((evaluacion) => (
              <li key={evaluacion.idEvaluacion}>
                <span className="calidad-historial-etapa">
                  {ETIQUETAS_ETAPA[evaluacion.etapa] ?? evaluacion.etapa}
                </span>

                <CalidadBadge valor={evaluacion.calificacion} />

                <span className="calidad-historial-fecha">
                  {formatoFechaCalidad(evaluacion.fechaHora)}
                </span>

                <span className="calidad-historial-usuario">
                  {evaluacion.usuario ?? "—"}
                </span>

                {evaluacion.observaciones && (
                  <span className="calidad-historial-obs">
                    {evaluacion.observaciones}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
