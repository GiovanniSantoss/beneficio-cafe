-- ============================================================
-- Venta multi-lote: distribución de kilogramos por lote
-- Fecha: 2026-12-09
-- ============================================================

CREATE TABLE IF NOT EXISTS venta_lote (
    id_venta_lote bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_venta      bigint NOT NULL REFERENCES venta(id_venta) ON DELETE CASCADE,
    id_lote       bigint NOT NULL REFERENCES lote(id_lote),
    cantidad_kg   numeric(10,2) NOT NULL CHECK (cantidad_kg > 0),
    CONSTRAINT venta_lote_unica UNIQUE (id_venta, id_lote)
);

CREATE INDEX IF NOT EXISTS idx_venta_lote_lote ON venta_lote (id_lote);

ALTER TABLE venta ALTER COLUMN id_lote DROP NOT NULL;
