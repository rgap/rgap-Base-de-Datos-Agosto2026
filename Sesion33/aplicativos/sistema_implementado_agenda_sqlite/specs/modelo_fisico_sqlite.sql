-- El mismo modelo físico de la agenda en MySQL, en SQLite.
-- La base es un archivo (backend/agenda.db); `npm run db:crear` en backend/ aplica este esquema.
-- SQLite no revisa el largo de VARCHAR(n): lo cuidan los CHECK con length().

CREATE TABLE grupo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- NOCASE no distingue mayúsculas: «Amigos» = «amigos» (Regla 4). Solo en letras sin tilde.
    nombre VARCHAR(50) NOT NULL UNIQUE COLLATE NOCASE
        CHECK (length(nombre) <= 50),
    descripcion TEXT,
    -- Un grupo nuevo es gris (Regla 4).
    color VARCHAR(20) DEFAULT 'gris'
        CHECK (color IN ('rojo', 'verde', 'azul', 'gris'))
);

CREATE TABLE contacto (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(100) NOT NULL COLLATE NOCASE
        CHECK (length(nombre) <= 100),
    telefono VARCHAR(20)
        CHECK (length(telefono) <= 20),
    correo VARCHAR(255) UNIQUE
        CHECK (length(correo) <= 255),
    -- SQLite no tiene BOOLEAN: 1 es favorito y 0 no.
    es_favorito INTEGER NOT NULL DEFAULT 0
        CHECK (es_favorito IN (0, 1)),
    -- Texto AAAA-MM-DD que sea un día del calendario. Hoy en Lima (UTC-5, sin horario
    -- de verano) por defecto; que nunca sea futura lo cuidan los triggers (Regla 3).
    fecha_registro TEXT NOT NULL
        DEFAULT (date('now', '-5 hours'))
        CHECK (date(fecha_registro) IS fecha_registro)
);

-- Un contacto está en un mismo grupo una sola vez (Regla 5).
CREATE TABLE contacto_grupo (
    contacto_id INTEGER,
    grupo_id INTEGER,
    rol VARCHAR(50)
        CHECK (length(rol) <= 50),
    PRIMARY KEY (contacto_id, grupo_id),
    FOREIGN KEY (contacto_id) REFERENCES contacto (id),
    FOREIGN KEY (grupo_id) REFERENCES grupo (id)
);

-- ======================================================================
-- TRIGGERS
-- ======================================================================

-- Regla 3: SQLite no acepta date('now') en un CHECK («non-deterministic use of date()
-- in a CHECK constraint»). CURRENT_DATE sí, pero es el día en UTC, no en Lima.
-- Lo hacen dos triggers; RAISE(ABORT, ...) cancela la operación con su mensaje.

CREATE TRIGGER contacto_fecha_no_futura_al_registrar
BEFORE INSERT ON contacto
FOR EACH ROW
WHEN NEW.fecha_registro > date('now', '-5 hours')
BEGIN
    SELECT RAISE(ABORT, 'La fecha de registro no puede ser futura.');
END;

CREATE TRIGGER contacto_fecha_no_futura_al_corregir
BEFORE UPDATE ON contacto
FOR EACH ROW
WHEN NEW.fecha_registro > date('now', '-5 hours')
BEGIN
    SELECT RAISE(ABORT, 'La fecha de registro no puede ser futura.');
END;

-- ======================================================================
-- DATOS INICIALES (INSERT): registros que la base trae al crearse
-- ======================================================================

INSERT OR IGNORE INTO grupo (id, nombre, descripcion, color) VALUES
    (1, 'Familia', 'Padres, hermanos y primos.', 'rojo'),
    (2, 'Trabajo', 'Compañeros de la oficina.', 'azul'),
    (3, 'Amigos', NULL, 'gris');

INSERT OR IGNORE INTO contacto (id, nombre, telefono, correo, es_favorito, fecha_registro) VALUES
    (1, 'Ana Torres', '987654321', 'ana@correo.pe', 1, '2026-01-15'),
    (2, 'Luis Ramos', '912345678', NULL, 0, '2026-03-02'),
    (3, 'Carla Díaz', NULL, 'carla@correo.pe', 0, '2026-05-20');

-- Ana está en Familia y en Trabajo, con un rol distinto en cada uno.
INSERT OR IGNORE INTO contacto_grupo (contacto_id, grupo_id, rol) VALUES
    (1, 1, 'prima'),
    (1, 2, 'compañera'),
    (2, 2, 'jefe'),
    (3, 3, NULL);
