-- Usuarios, permisos y roles de la agenda (MySQL).
-- Antes ejecuta la práctica 1 (ejemplos/practicas/mysql/): modelo físico y registros.
-- Ejecútalo por partes, conectado como root. Las partes 3, 5 y 7 van en otra
-- conexión, como aplicacion: mysql -u aplicacion -p agenda (contraseña aplicacion2026).

-- ======================================================================
-- 1. Empezar de cero
-- ======================================================================

DROP USER IF EXISTS 'aplicacion'@'localhost', 'supervisor'@'localhost';
DROP ROLE IF EXISTS 'lector';

-- ======================================================================
-- 2. El usuario de la aplicación
-- ======================================================================

-- 'localhost': solo se conecta desde esta computadora.
CREATE USER 'aplicacion'@'localhost' IDENTIFIED BY 'aplicacion2026';

-- ======================================================================
-- 3. Como aplicacion: todavía no puede hacer nada
-- ======================================================================

SHOW DATABASES;

SELECT nombre FROM agenda.contacto;

-- ======================================================================
-- 4. Solo los permisos que la aplicación necesita
-- ======================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON agenda.* TO 'aplicacion'@'localhost';

SHOW GRANTS FOR 'aplicacion'@'localhost';

-- ======================================================================
-- 5. Como aplicacion: lee y cambia filas, pero no borra tablas
-- ======================================================================

SELECT nombre FROM contacto;

INSERT INTO contacto (nombre) VALUES ('Mario Vega');

DELETE FROM contacto WHERE nombre = 'Mario Vega';

DROP TABLE contacto_grupo;

-- ======================================================================
-- 6. Quitar un permiso
-- ======================================================================

-- Una conexión abierta lo nota al volver a conectarse.
REVOKE DELETE ON agenda.* FROM 'aplicacion'@'localhost';

SHOW GRANTS FOR 'aplicacion'@'localhost';

-- ======================================================================
-- 7. Como aplicacion, en una conexión nueva: ya no puede borrar
-- ======================================================================

DELETE FROM contacto WHERE nombre = 'Carla Díaz';

-- ======================================================================
-- 8. Un rol: permisos con nombre
-- ======================================================================

CREATE ROLE 'lector';
GRANT SELECT ON agenda.* TO 'lector';

CREATE USER 'supervisor'@'localhost' IDENTIFIED BY 'supervisor2026';
GRANT 'lector' TO 'supervisor'@'localhost';

-- Sin esto, el rol no se activa al conectarse.
SET DEFAULT ROLE 'lector' TO 'supervisor'@'localhost';

SHOW GRANTS FOR 'supervisor'@'localhost' USING 'lector';
