-- Copias de seguridad de la agenda (SQL Server).
-- Antes ejecuta la práctica 1 (ejemplos/practicas/sqlserver/): modelo físico y registros.
-- Ejecútalo por partes: selecciona una parte y pulsa Execute.

-- ======================================================================
-- 1. Crear el backup
-- ======================================================================

-- Sin ruta, el archivo va a la carpeta Backup de SQL Server.
BACKUP DATABASE agenda
TO DISK = 'agenda.bak'
WITH INIT;
GO

-- ======================================================================
-- 2. Por error, se borra a Ana Torres
-- ======================================================================

USE agenda;
GO

DELETE FROM contacto_grupo WHERE contacto_id = 1;
DELETE FROM contacto WHERE id = 1;

SELECT id, nombre FROM contacto;
GO

-- ======================================================================
-- 3. Restaurar la base de datos
-- ======================================================================

-- Desde master y sin otra pestaña conectada a la base de datos.
USE master;
GO

RESTORE DATABASE agenda
FROM DISK = 'agenda.bak'
WITH REPLACE;
GO

SELECT id, nombre FROM agenda.dbo.contacto;
GO

-- ======================================================================
-- 4. Los tres backups: completo, diferencial y del log
-- ======================================================================

-- La copia del log solo se puede con el modelo de recuperación FULL.
ALTER DATABASE agenda SET RECOVERY FULL;
GO

-- La copia completa.
BACKUP DATABASE agenda TO DISK = 'agenda_completa.bak' WITH INIT;
GO

-- La copia diferencial: lo que cambió desde la completa.
BACKUP DATABASE agenda TO DISK = 'agenda_diferencial.bak' WITH DIFFERENTIAL, INIT;
GO

-- La copia del log: los cambios desde la última copia del log.
BACKUP LOG agenda TO DISK = 'agenda_log.trn' WITH INIT;
GO

-- ======================================================================
-- 5. Restaurar en orden: completo, diferencial y log
-- ======================================================================

-- Desde master y sin otra pestaña conectada a la base de datos.
USE master;
GO

-- NORECOVERY: la base espera la siguiente copia. RECOVERY: queda lista para usarse.
-- Completa
RESTORE DATABASE agenda FROM DISK = 'agenda_completa.bak' WITH REPLACE, NORECOVERY;
-- Diferencial
RESTORE DATABASE agenda FROM DISK = 'agenda_diferencial.bak' WITH NORECOVERY;
-- Log
RESTORE LOG agenda FROM DISK = 'agenda_log.trn' WITH RECOVERY;
GO

SELECT nombre FROM agenda.dbo.contacto;
GO
