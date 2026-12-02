# Agenda de contactos con usuario de aplicación

Aplicación mínima en Node.js y MySQL de **agenda de contactos**: registra, edita, elimina y busca contactos (nombre, teléfono, correo, favorito y fecha de registro), crea, edita, elimina y busca grupos con nombre, descripción y color, y pone cada contacto en uno o varios grupos con su rol ahí. Es una relación N:M con su tabla intermedia `contacto_grupo`.

Es la misma agenda de `sistema_implementado_agenda`, con una diferencia: la aplicación **no se conecta como `root`**. El modelo físico crea el usuario `aplicacion` y le da solo los permisos que necesita: `SELECT`, `INSERT`, `UPDATE` y `DELETE` sobre la base `agenda`. Puede leer y cambiar filas, pero no crear ni borrar tablas.

Como la agenda original, usa MySQL en lugar de SQLite. Lo central aquí es **la regla de la fecha de registro**: nunca es posterior a hoy. En SQLite basta un `CHECK (fecha_registro <= CURRENT_DATE)`. MySQL no lo permite: un `CHECK` no puede usar funciones de fecha, porque su resultado cambia cada día (error 3814). Por eso la regla la cumplen dos **triggers** sobre `contacto`, uno antes de cada `INSERT` y otro antes de cada `UPDATE`. Si la fecha es futura, cancelan la operación con `SIGNAL`.

## Ejecutar

Requiere Node.js 22.5 o superior y un servidor MySQL 8.0.16 o superior en marcha. En macOS con Homebrew:

```bash
brew install mysql
brew services start mysql
```

1. Crear la base, las tablas, los triggers y el usuario `aplicacion` (una sola vez, como `root`; en Homebrew la contraseña de `root` está vacía, así que basta con pulsar Enter):

   ```bash
   npm run db:crear      # crea la base agenda y aplica specs/modelo_fisico_mysql.sql
   ```

2. Instalar las dependencias (`express` y `mysql2`) e iniciar:

   ```bash
   npm install
   npm run dev           # se reinicia solo al guardar cambios
   ```

Queda disponible en `http://localhost:3000`. Se puede cambiar el puerto con `PORT` y la conexión con `DATABASE_URL` (por defecto `mysql://aplicacion:aplicacion2026@localhost:3306/agenda`, el usuario que crea el modelo físico).

## Comprobar los permisos del usuario de la aplicación

```bash
mysql -u aplicacion -p agenda      # contraseña: aplicacion2026
```

```sql
-- Lo que tiene.
SHOW GRANTS;
-- GRANT USAGE ON *.* TO `aplicacion`@`localhost`
-- GRANT SELECT, INSERT, UPDATE, DELETE ON `agenda`.* TO `aplicacion`@`localhost`

-- Lee y cambia filas.
INSERT INTO contacto (nombre) VALUES ('Mario Vega');
DELETE FROM contacto WHERE nombre = 'Mario Vega';

-- Pero no borra tablas.
DROP TABLE contacto_grupo;
-- ERROR 1142 (42000): DROP command denied to user 'aplicacion'@'localhost' for table 'contacto_grupo'
```

Los triggers se siguen cumpliendo: se ejecutan con los permisos de quien los creó (`root`), no con los de `aplicacion`.

## Comprobar que la base protege la fecha

```bash
mysql -u root -p agenda
```

```sql
-- Sin fecha: la base pone la de hoy en Lima.
INSERT INTO contacto (nombre) VALUES ('Sin fecha');
SELECT nombre, fecha_registro FROM contacto WHERE nombre = 'Sin fecha';

-- Fecha futura al registrar: lo rechaza el trigger de INSERT.
INSERT INTO contacto (nombre, fecha_registro) VALUES ('Del futuro', '2099-01-01');
-- ERROR 1644 (45000): La fecha de registro no puede ser futura.

-- Fecha futura al corregir: lo rechaza el trigger de UPDATE.
UPDATE contacto SET fecha_registro = '2099-01-01' WHERE id = 1;
-- ERROR 1644 (45000): La fecha de registro no puede ser futura.

-- Los triggers de la tabla.
SHOW TRIGGERS;
```

Para ver por qué no basta un `CHECK`:

```sql
CREATE TABLE prueba (f DATE CHECK (f <= CURRENT_DATE));
-- ERROR 3814 (HY000): An expression of a check constraint 'prueba_chk_1' contains disallowed function: curdate.
```

Para empezar de cero basta el pie «Reiniciar datos» de la aplicación. Como `aplicacion` no puede borrar tablas, el reinicio borra las filas y vuelve a insertar los datos iniciales del modelo físico.

## Estructura

```text
app.js               # servidor Express: interfaz, rutas de la API y errores
src/
  database.js        # conexión a MySQL y consultas; traduce el SIGNAL del trigger a un error 400
  validation.js      # reglas de la entrada
public/
  index.html         # pestañas Contactos y Grupos, con sus diálogos
  css/style.css
  js/
    main.js          # punto de entrada de la página
    data.js          # llamadas a la API y datos cargados
    contacts.js      # pestaña Contactos y su formulario ("Datos demo" incluido)
    groups.js        # pestaña Grupos y su formulario
    memberships.js   # formulario "Poner en un grupo"
    ui.js            # ayudas: textos, avisos, buscadores y diálogos
    reset.js         # pie "Reiniciar datos"
specs/               # requisitos, modelos y esquema MySQL (tablas, triggers y usuario de la aplicación)
package.json         # ejecución, dependencias (express, mysql2) y versión de Node
```

## API

- `GET /api/contactos` — los contactos, favoritos primero y luego por nombre, con sus grupos y su rol.
- `POST /api/contactos` — registra con `{ nombre, telefono?, correo?, es_favorito?, fecha_registro? }`; `201`, o `400` si falta el nombre, el correo ya existe o la fecha es futura.
- `PATCH /api/contactos/:id` — marca o desmarca favorito con `{ es_favorito }`.
- `PUT /api/contactos/:id` — edita con los mismos campos y reglas que al registrar; sin fecha, conserva la que tenía; `200`, `400` o `404`.
- `DELETE /api/contactos/:id` — elimina el contacto y lo saca de sus grupos; `404` si no existe.
- `GET /api/grupos` — los grupos por nombre, con cuántos contactos tiene cada uno.
- `POST /api/grupos` — crea con `{ nombre, descripcion?, color? }`; `201`, o `400` si el nombre se repite o el color no es rojo, verde, azul o gris.
- `PUT /api/grupos/:id` — edita con los mismos campos y reglas que al crear; sin color, conserva el que tenía; `200`, `400` o `404`.
- `DELETE /api/grupos/:id` — elimina el grupo; sus contactos salen de él pero siguen en la agenda; `404` si no existe.
- `POST /api/pertenencias` — pone un contacto en un grupo con `{ contacto_id, grupo_id, rol? }`; `400` si ya está en ese grupo.
- `POST /api/reset` — vuelve a los datos de ejemplo. Utilidad de demostración.

Si MySQL no está en marcha o el esquema no se aplicó, la API responde `503` y la consola del servidor indica qué revisar.

## Modelo

Tres tablas, dos triggers y un usuario, todo en `specs/modelo_fisico_mysql.sql`:

- `contacto` — nombre obligatorio, correo único, favorito 0/1 y fecha de registro (`DATE`, por defecto hoy en Lima).
- `grupo` — nombre único (sin distinguir mayúsculas ni tildes) y color de una lista, gris por defecto.
- `contacto_grupo` — la tabla intermedia, con clave primaria compuesta `(contacto_id, grupo_id)` y el `rol` de cada pareja.
- `contacto_fecha_no_futura_al_registrar` (`BEFORE INSERT`) y `contacto_fecha_no_futura_al_corregir` (`BEFORE UPDATE`) — rechazan una fecha de registro posterior a hoy en Lima.
- `aplicacion`@`localhost` (contraseña `aplicacion2026`) — el usuario con el que se conecta la aplicación, con `SELECT, INSERT, UPDATE, DELETE ON agenda.*`.

`specs/modelo_fisico_sqlserver.sql` hace lo mismo en SQL Server: `CREATE LOGIN aplicacion` (contraseña `aplicacion-2026`, porque la política de contraseñas rechaza `aplicacion2026`), `CREATE USER aplicacion FOR LOGIN aplicacion` y `GRANT SELECT, INSERT, UPDATE, DELETE ON SCHEMA::dbo`.

En `12_agenda_de_contactos` la misma regla es un `CHECK` de SQLite. Aquí la cumple la base con triggers: si mañana otra aplicación o un script escribe en `contacto`, tampoco podrá guardar una fecha futura.
