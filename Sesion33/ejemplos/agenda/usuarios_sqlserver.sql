-- Un usuario con un rol en la agenda (SQL Server).
-- Antes ejecuta la práctica 1 (ejemplos/practicas/sqlserver/): modelo físico y registros.
-- En SSMS, conectado como administrador: selecciona cada parte y pulsa Execute.

-- ======================================================================
-- 0. Empezar de cero (por si ya lo ejecutaste antes)
-- ======================================================================

USE agenda;
DROP USER IF EXISTS supervisor;
DROP ROLE IF EXISTS lector;
USE master;
IF SUSER_ID('supervisor') IS NOT NULL DROP LOGIN supervisor;
GO

-- ======================================================================
-- 1. El LOGIN y el usuario
-- ======================================================================

CREATE LOGIN supervisor WITH PASSWORD = 'supervisor-2026';
GO
USE agenda;
CREATE USER supervisor FOR LOGIN supervisor;
GO

-- ======================================================================
-- 2. Un rol con su permiso
-- ======================================================================

CREATE ROLE lector;
GRANT SELECT ON contacto TO lector;
ALTER ROLE lector ADD MEMBER supervisor;
GO

-- ======================================================================
-- 3. Probar como supervisor
-- ======================================================================

EXECUTE AS USER = 'supervisor';
SELECT nombre FROM contacto;
SELECT nombre FROM grupo;
GO
REVERT;
GO

