-- ============================================================
-- Limpieza del flujo operativo
--
-- Elimina recepciones, procesos, inventario, evaluaciones de
-- calidad y el historial de ventas (incluido el detalle
-- multilote), dejando intactos los catalogos y datos maestros:
--   productor, cafetal, empleado, comprador, usuario,
--   sesion_usuario, precio_cafe y presentacion.
--
-- Tambien reinicia los contadores de las tablas vaciadas para
-- que el siguiente registro vuelva a comenzar en 1.
--
-- Fecha: 2026-12-10
-- ============================================================

BEGIN;

-- El orden respeta las llaves foraneas:
-- venta_lote -> venta -> evaluacion_calidad -> inventario
-- -> procesos -> lote -> recepcion
DELETE FROM venta_lote;
DELETE FROM venta;
DELETE FROM evaluacion_calidad;
DELETE FROM inventario;
DELETE FROM procesos;
DELETE FROM lote;
DELETE FROM recepcion;

-- Reinicia los contadores del flujo (el proximo id sera 1).
SELECT setval(pg_get_serial_sequence('recepcion', 'id_recepcion'), 1, false);
SELECT setval(pg_get_serial_sequence('lote', 'id_lote'), 1, false);
SELECT setval(pg_get_serial_sequence('procesos', 'id_proceso'), 1, false);
SELECT setval(pg_get_serial_sequence('inventario', 'id_inventario'), 1, false);
SELECT setval(pg_get_serial_sequence('evaluacion_calidad', 'id_evaluacion'), 1, false);
SELECT setval(pg_get_serial_sequence('venta', 'id_venta'), 1, false);
SELECT setval(pg_get_serial_sequence('venta_lote', 'id_venta_lote'), 1, false);

COMMIT;
