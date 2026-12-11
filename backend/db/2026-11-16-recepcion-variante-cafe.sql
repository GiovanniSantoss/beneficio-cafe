-- =====================================================================
-- Variante de café en recepción: ARABICA / ROBUSTA
-- Fecha: 2026-11-16
-- Incluye:
--   1. Columna recepcion.variante_cafe (nullable para históricos).
--   2. Restricción de valores permitidos.
-- Idempotente: se puede ejecutar varias veces sin error.
-- =====================================================================

SET client_encoding = 'UTF8';

BEGIN;

ALTER TABLE recepcion
    ADD COLUMN IF NOT EXISTS variante_cafe VARCHAR(50);

ALTER TABLE recepcion
    DROP CONSTRAINT IF EXISTS chk_recepcion_variante_cafe;

ALTER TABLE recepcion
    ADD CONSTRAINT chk_recepcion_variante_cafe
    CHECK (variante_cafe IS NULL OR variante_cafe IN ('ARABICA', 'ROBUSTA'));

COMMIT;

-- Verificación posterior:
-- SELECT id_recepcion, variante_cafe
-- FROM recepcion
-- ORDER BY id_recepcion DESC
-- LIMIT 10;
