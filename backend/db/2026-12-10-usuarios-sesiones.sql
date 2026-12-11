-- ============================================================
-- Módulo de usuarios y sesiones
-- Fecha: 2026-12-10
-- ============================================================

-- ------------------------------------------------------------
-- 1. Baja lógica de usuarios
-- ------------------------------------------------------------
ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS fecha_baja timestamp without time zone;

ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS motivo_baja varchar(120);

ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS eliminado_por bigint
        REFERENCES usuario(id_usuario);

-- ------------------------------------------------------------
-- 2. Normalizar roles
--    Valores canónicos: dueno, administrador, recepcionista
-- ------------------------------------------------------------
UPDATE usuario
SET rol = 'dueno'
WHERE translate(lower(trim(rol)), 'áéíóúüñ', 'aeiouun')
      IN ('dueno', 'propietario', 'owner');

UPDATE usuario
SET rol = 'administrador'
WHERE translate(lower(trim(rol)), 'áéíóúüñ', 'aeiouun')
      IN ('admin', 'administrador');

UPDATE usuario
SET rol = 'recepcionista'
WHERE translate(lower(trim(rol)), 'áéíóúüñ', 'aeiouun')
      IN ('recepcion', 'recepcionista');

ALTER TABLE usuario
    DROP CONSTRAINT IF EXISTS usuario_rol_check;

ALTER TABLE usuario
    ADD CONSTRAINT usuario_rol_check
    CHECK (rol IN ('dueno', 'administrador', 'recepcionista'));

-- ------------------------------------------------------------
-- 3. Username único sin distinguir mayúsculas
-- ------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS ux_usuario_username_lower
    ON usuario (lower(username));

-- ------------------------------------------------------------
-- 4. Sesiones de usuario
--    Una sola sesión activa por cuenta (índice parcial).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sesion_usuario (
    id_sesion        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario       bigint NOT NULL REFERENCES usuario(id_usuario),
    token_hash       varchar(64) NOT NULL,
    fecha_inicio     timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultima_actividad timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip               varchar(64),
    user_agent       varchar(400),
    activa           boolean NOT NULL DEFAULT true,
    fecha_cierre     timestamp without time zone,
    motivo_cierre    varchar(40),
    cerrada_por      bigint REFERENCES usuario(id_usuario),
    CONSTRAINT sesion_usuario_token_hash_unico UNIQUE (token_hash)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_sesion_usuario_activa
    ON sesion_usuario (id_usuario)
    WHERE activa;

CREATE INDEX IF NOT EXISTS ix_sesion_usuario_activa_actividad
    ON sesion_usuario (activa, ultima_actividad);
