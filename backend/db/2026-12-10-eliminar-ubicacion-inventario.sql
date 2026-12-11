-- =====================================================================
-- Elimina el campo "ubicación principal" del inventario
-- Fecha: 2026-12-10
-- Idempotente: se puede ejecutar mas de una vez sin errores.
-- =====================================================================

SET client_encoding = 'UTF8';

BEGIN;

ALTER TABLE inventario DROP COLUMN IF EXISTS ubicacion;

COMMIT;

-- =====================================================================
-- Verificacion posterior
-- =====================================================================
-- SELECT column_name
-- FROM information_schema.columns
-- WHERE table_name = 'inventario'
-- ORDER BY ordinal_position;
