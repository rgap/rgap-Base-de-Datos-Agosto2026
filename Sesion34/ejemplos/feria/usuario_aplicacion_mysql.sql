-- Un usuario de base de datos para la aplicación de la feria (MySQL).
-- Hoy la aplicación se conecta como root: puede hacer todo.
-- Con este usuario, solo puede hacer lo que la aplicación necesita.
-- Ejecútalo como root, con la base de datos feria ya creada.

-- 1. El usuario de la aplicación
CREATE USER 'aplicacion'@'localhost' IDENTIFIED BY 'aplicacion2026';

-- 2. Leer la entrada y las ventas (portada y administración)
GRANT SELECT ON feria.entrada TO 'aplicacion'@'localhost';
GRANT SELECT ON feria.venta   TO 'aplicacion'@'localhost';

-- 3. Comprar, configurar la entrada e iniciar sesión: con sus procedimientos y su función
GRANT EXECUTE ON PROCEDURE feria.comprar_entrada    TO 'aplicacion'@'localhost';
GRANT EXECUTE ON PROCEDURE feria.configurar_entrada TO 'aplicacion'@'localhost';
GRANT EXECUTE ON FUNCTION  feria.credencial_valida  TO 'aplicacion'@'localhost';

-- Sin permiso sobre administrador: la aplicación no puede leer la contraseña.
-- Sin DELETE ni DROP: no puede borrar ventas ni tablas.

-- 4. Ver sus permisos
SHOW GRANTS FOR 'aplicacion'@'localhost';
