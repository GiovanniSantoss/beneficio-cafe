-- =====================================================================
-- Calidad del café por etapas: CEREZA, PERGAMINO y ORO
-- Fecha: 2026-11-14
-- Incluye:
--   1. Renombre BAJA -> REGULAR en recepción.
--   2. Tabla de historial evaluacion_calidad.
--   3. Backfill de evaluaciones para datos de prueba.
--   4. Eliminación de las observaciones antiguas.
-- Idempotente: se puede ejecutar varias veces.
-- =====================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- ---------------------------------------------------------------------
-- 1. Renombrar la calidad BAJA a REGULAR
-- ---------------------------------------------------------------------

ALTER TABLE recepcion
    DROP CONSTRAINT IF EXISTS chk_recepcion_calidad_cafe;

UPDATE recepcion
SET calidad_cafe = 'REGULAR'
WHERE calidad_cafe = 'BAJA';

ALTER TABLE recepcion
    ADD CONSTRAINT chk_recepcion_calidad_cafe
    CHECK (calidad_cafe IN ('BUENA', 'REGULAR'));

-- ---------------------------------------------------------------------
-- 2. Historial de evaluaciones por lote y etapa
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS evaluacion_calidad (
    id_evaluacion BIGSERIAL PRIMARY KEY,
    id_lote BIGINT NOT NULL,
    etapa VARCHAR(10) NOT NULL,
    calificacion VARCHAR(10) NOT NULL,
    fecha_hora TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario BIGINT NOT NULL,
    observaciones TEXT,
    CONSTRAINT fk_evaluacion_calidad_lote
        FOREIGN KEY (id_lote) REFERENCES lote(id_lote),
    CONSTRAINT fk_evaluacion_calidad_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT chk_evaluacion_calidad_etapa
        CHECK (etapa IN ('CEREZA', 'PERGAMINO', 'ORO')),
    CONSTRAINT chk_evaluacion_calidad_calificacion
        CHECK (calificacion IN ('BUENA', 'REGULAR'))
);

CREATE INDEX IF NOT EXISTS idx_evaluacion_calidad_lote_etapa
    ON evaluacion_calidad (id_lote, etapa, fecha_hora DESC, id_evaluacion DESC);

-- ---------------------------------------------------------------------
-- 3. Backfill de datos de prueba
--    CEREZA: se toma la calidad real de la recepción.
--    PERGAMINO/ORO: se generan valores pseudoaleatorios y deterministas
--    para los lotes que ya alcanzaron esas etapas.
-- ---------------------------------------------------------------------

INSERT INTO evaluacion_calidad
    (id_lote, etapa, calificacion, fecha_hora, id_usuario, observaciones)
SELECT
    l.id_lote,
    'CEREZA',
    r.calidad_cafe,
    COALESCE(r.fecha_hora, CURRENT_TIMESTAMP),
    r.id_usuario,
    'Evaluación migrada desde la calidad de recepción'
FROM lote l
JOIN recepcion r ON r.id_recepcion = l.id_recepcion
WHERE NOT EXISTS (
    SELECT 1
    FROM evaluacion_calidad e
    WHERE e.id_lote = l.id_lote
      AND e.etapa = 'CEREZA'
);

INSERT INTO evaluacion_calidad
    (id_lote, etapa, calificacion, fecha_hora, id_usuario, observaciones)
SELECT
    l.id_lote,
    'PERGAMINO',
    CASE WHEN ((l.id_lote * 7 + 3) % 10) < 7 THEN 'BUENA' ELSE 'REGULAR' END,
    COALESCE(
        (SELECT MIN(p.fecha) FROM procesos p WHERE p.id_lote = l.id_lote),
        r.fecha_hora,
        CURRENT_TIMESTAMP),
    r.id_usuario,
    'Evaluación migrada de datos de prueba'
FROM lote l
JOIN recepcion r ON r.id_recepcion = l.id_recepcion
WHERE l.estado_cafe IN ('PERGAMINO', 'ORO')
  AND NOT EXISTS (
      SELECT 1
      FROM evaluacion_calidad e
      WHERE e.id_lote = l.id_lote
        AND e.etapa = 'PERGAMINO'
  );

INSERT INTO evaluacion_calidad
    (id_lote, etapa, calificacion, fecha_hora, id_usuario, observaciones)
SELECT
    l.id_lote,
    'ORO',
    CASE WHEN ((l.id_lote * 11 + 5) % 10) < 6 THEN 'BUENA' ELSE 'REGULAR' END,
    COALESCE(
        (SELECT MAX(p.fecha) FROM procesos p WHERE p.id_lote = l.id_lote),
        r.fecha_hora,
        CURRENT_TIMESTAMP),
    r.id_usuario,
    'Evaluación migrada de datos de prueba'
FROM lote l
JOIN recepcion r ON r.id_recepcion = l.id_recepcion
WHERE l.estado_cafe = 'ORO'
  AND NOT EXISTS (
      SELECT 1
      FROM evaluacion_calidad e
      WHERE e.id_lote = l.id_lote
        AND e.etapa = 'ORO'
  );

-- ---------------------------------------------------------------------
-- 4. Eliminar las observaciones antiguas
-- ---------------------------------------------------------------------

DROP TABLE IF EXISTS recepcion_observaciones_backup;

ALTER TABLE procesos
    DROP COLUMN IF EXISTS observaciones;

COMMIT;

-- =====================================================================
-- Verificación posterior
-- =====================================================================
-- SELECT l.id_lote, l.estado_cafe,
--        MAX(e.calificacion) FILTER (WHERE e.etapa = 'CEREZA') AS cereza,
--        MAX(e.calificacion) FILTER (WHERE e.etapa = 'PERGAMINO') AS pergamino,
--        MAX(e.calificacion) FILTER (WHERE e.etapa = 'ORO') AS oro
-- FROM lote l
-- LEFT JOIN evaluacion_calidad e ON e.id_lote = l.id_lote
-- GROUP BY l.id_lote, l.estado_cafe
-- ORDER BY l.id_lote;
