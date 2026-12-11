-- ============================================================
-- Módulo Ventas: presentaciones, precios y snapshot de venta
-- Fecha: 2026-12-08
-- ============================================================

-- ------------------------------------------------------------
-- 1. Presentaciones (pesos globales administrables)
--    Granel = peso_kg NULL -> la cantidad capturada son kg
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS presentacion (
    id_presentacion     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre              varchar(50) NOT NULL UNIQUE,
    peso_kg             numeric(10,2),
    activo              boolean DEFAULT true,
    fecha_actualizacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO presentacion (nombre, peso_kg, activo)
VALUES
    ('Saco', 46, true),
    ('Súper saco', 100, true),
    ('Granel', NULL, true)
ON CONFLICT (nombre) DO NOTHING;

-- ------------------------------------------------------------
-- 2. Precios actuales por variedad y calidad
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS precio_cafe (
    id_precio           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    variante_cafe       varchar(20) NOT NULL,
    calidad             varchar(20) NOT NULL,
    precio_kg           numeric(10,2) NOT NULL DEFAULT 0,
    activo              boolean DEFAULT true,
    fecha_actualizacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT precio_cafe_variante_calidad_key UNIQUE (variante_cafe, calidad)
);

INSERT INTO precio_cafe (variante_cafe, calidad, precio_kg, activo)
VALUES
    ('ARABICA', 'BUENA',   0, true),
    ('ARABICA', 'REGULAR', 0, true),
    ('ROBUSTA', 'BUENA',   0, true),
    ('ROBUSTA', 'REGULAR', 0, true)
ON CONFLICT (variante_cafe, calidad) DO NOTHING;

-- ------------------------------------------------------------
-- 3. Snapshot histórico en venta
-- ------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'venta'
          AND column_name = 'precio_venta'
    ) THEN
        ALTER TABLE venta RENAME COLUMN precio_venta TO precio_kg;
    END IF;
END $$;

ALTER TABLE venta ADD COLUMN IF NOT EXISTS importe_total      numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE venta ADD COLUMN IF NOT EXISTS variante_cafe      varchar(20);
ALTER TABLE venta ADD COLUMN IF NOT EXISTS calidad_oro        varchar(20);
ALTER TABLE venta ADD COLUMN IF NOT EXISTS presentacion       varchar(50);
ALTER TABLE venta ADD COLUMN IF NOT EXISTS peso_unitario_kg   numeric(10,2);
ALTER TABLE venta ADD COLUMN IF NOT EXISTS unidades           numeric(10,2);

-- ------------------------------------------------------------
-- 4. Datos de prueba: variedad faltante en lotes ORO vendibles
--    Evidencia misma productora:
--      Productor 3 (lotes 96 ARABICA) -> 83, 85 ARABICA
--      Productor 7 (lote 95 ROBUSTA)  -> 81, 84, 90 ROBUSTA
--    Sin evidencia, asignados como ARABICA de prueba:
--      78, 79, 80
-- ------------------------------------------------------------
UPDATE recepcion
SET variante_cafe = 'ARABICA'
WHERE id_recepcion IN (
    SELECT l.id_recepcion
    FROM lote l
    WHERE l.id_lote IN (78, 79, 80, 83, 85)
);

UPDATE recepcion
SET variante_cafe = 'ROBUSTA'
WHERE id_recepcion IN (
    SELECT l.id_recepcion
    FROM lote l
    WHERE l.id_lote IN (81, 84, 90)
);
