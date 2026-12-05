# Especificación técnica

## Tecnologías

- Node.js 22.13 o superior (desde esa versión, `node:sqlite` se usa sin opciones; Vite pide 22.12).
- SQLite, el que trae Node.js en `node:sqlite`: no se instala aparte. La base es un archivo.
- Servidor (`backend/`): una dependencia externa, `express` (rutas, JSON y la interfaz compilada de `frontend/dist/`). Módulos nativos `node:sqlite` (la base) y `node:fs` (leer el esquema para el reinicio).
- Interfaz (`frontend/`): React (`react` y `react-dom`), compilada con Vite (`vite` y `@vitejs/plugin-react`, solo de desarrollo).

## Estructura

Organización por tipo: cada carpeta agrupa archivos del mismo rol técnico.

```text
backend/                 API Express
  server.js              crea la aplicación, monta las rutas, sirve frontend/dist, revisa los :id, maneja los errores y escucha un puerto
  agenda.db              la base (la crea npm run db:crear; no se versiona)
  db/
    database.js          abre agenda.db, activa las claves foráneas; run, runInTransaction y RuleError
    reset.js             reinicio de los datos (y creación de la base)
  models/                una por entidad, con sus consultas
    contact.model.js     consultas de contacto
    group.model.js       consultas de grupo
    membership.model.js  INSERT en contacto_grupo
  routes/                una por recurso (contacts, groups, memberships, reset), *.routes.js, con la validación de su entrada (Reglas 1 a 5)
  package.json
frontend/                interfaz React (Vite)
  index.html
  vite.config.js         en desarrollo, reenvía /api al servidor
  src/
    main.jsx             monta <App />
    App.jsx              carga de datos, pestañas, diálogo abierto, avisos y atajo «/»
    services/
      agenda.service.js  una función fetch por ruta de la API
    pages/               ContactsPage y GroupsPage: una por pestaña, con su tarjeta
    forms/               ContactForm, GroupForm y MembershipForm
    components/
      dialogs.jsx        Dialog, ConfirmDialog y FormDialog
      list.jsx           Toolbar (con el buscador), ListMessage, Highlight y ColorDot
      layout.jsx         Header, Toast y ResetFooter
    utils.js             textos, búsqueda y resaltado
    global.css
  package.json
specs/
```

`backend/server.js` monta un `Router` de Express por recurso. Cada archivo de `routes/` valida la entrada y llama a su modelo de `models/`; ninguna otra capa intermedia (sin controladores ni servicios). Al final de `server.js`, un manejador convierte los errores en respuestas `400`, `503` o `500`.

La interfaz es una sola página React con componentes de función y hooks, sin enrutador ni librería de estado: `App.jsx` guarda los datos, la pestaña activa, el diálogo abierto y el aviso, y los pasa por props. Los diálogos son `<dialog>` nativos abiertos con `showModal`. React escapa todo texto que se inserta. En desarrollo, Vite sirve la interfaz y reenvía `/api` al servidor; para producción, `npm run build` en `frontend/` genera `frontend/dist/`, que Express sirve.

## API

- `GET /api/contactos` — `[{ id, nombre, telefono, correo, es_favorito, fecha_registro, grupos: [{ id, nombre, color, rol }] }]`, favoritos primero y luego por nombre.
- `POST /api/contactos` — registra con `{ nombre, telefono?, correo?, es_favorito?, fecha_registro? }`; `201` con el contacto, `400` si falta el nombre, el correo ya existe o la fecha es futura o inválida.
- `PATCH /api/contactos/:id` — cambia `{ es_favorito }`; `200` con el contacto, `404` si no existe.
- `PUT /api/contactos/:id` — edita con `{ nombre, telefono?, correo?, es_favorito?, fecha_registro? }` y las mismas reglas que `POST`; sin fecha, conserva la que tenía; `200` con el contacto, `400` por las mismas causas que `POST`, `404` si no existe.
- `DELETE /api/contactos/:id` — elimina el contacto y sus filas de `contacto_grupo`; `200`, o `404` si no existe.
- `GET /api/grupos` — `[{ id, nombre, descripcion, color, contactos }]`, por nombre; `contactos` es cuántos tiene.
- `POST /api/grupos` — crea con `{ nombre, descripcion?, color? }`; `201`, o `400` si falta el nombre, ya existe o el color no es válido.
- `PUT /api/grupos/:id` — edita con los mismos campos y reglas que `POST`; sin color, conserva el que tenía; `200` con el grupo, `400` o `404`.
- `DELETE /api/grupos/:id` — elimina el grupo y sus filas de `contacto_grupo`; sus contactos siguen; `200`, o `404` si no existe.
- `POST /api/pertenencias` — pone un contacto en un grupo con `{ contacto_id, grupo_id, rol? }`; `201`, o `400` si alguno no existe o el contacto ya está en ese grupo.
- `POST /api/reset` — vuelve a los datos iniciales (botón «Reiniciar datos» del pie, utilidad de demostración).

Los textos se recortan; un teléfono, correo, descripción o rol vacío se guarda como `NULL`.

Si el esquema no se aplicó (la base no tiene tablas), la API responde `503` y la consola del servidor indica qué revisar.

## Base de datos

La base es el archivo `backend/agenda.db` (se puede cambiar con `DATABASE_FILE`). `backend/db/database.js` lo abre una vez con `DatabaseSync` de `node:sqlite`; si no existe, SQLite lo crea vacío. El esquema (`specs/modelo_fisico_sqlite.sql`) se aplica con `npm run db:crear` en `backend/`, que hace lo mismo que el reinicio. Crea las tablas `contacto`, `grupo` y `contacto_grupo`, los triggers de `contacto` y los datos iniciales. El archivo también se puede aplicar con el cliente `sqlite3` a una base vacía: `sqlite3 agenda.db < ../specs/modelo_fisico_sqlite.sql`.

`node:sqlite` es síncrono: cada consulta termina antes de que el servidor atienda otra petición. Por eso basta una sola conexión, y una transacción (`BEGIN` … `COMMIT`) no se mezcla con otras peticiones.

SQLite no revisa las claves foráneas si no se le pide: `database.js` ejecuta `PRAGMA foreign_keys = ON` al abrir la base. El cliente `sqlite3` tampoco las revisa si no se le pide.

### Por qué un trigger

La Regla 3 dice que la fecha de registro nunca es posterior al día de hoy en Lima, `date('now', '-5 hours')` (Lima no tiene horario de verano). SQLite crea la tabla con `CHECK (fecha_registro <= date('now', '-5 hours'))`, pero la rechaza al escribir una fila: «non-deterministic use of date() in a CHECK constraint», porque `date('now', ...)` cambia con el tiempo y SQLite no la admite en un `CHECK`. `CURRENT_DATE` sí se acepta, pero es el día en UTC: desde las 19:00 de Lima ya es mañana, y dejaría pasar una fecha futura. La regla se mueve a dos triggers `BEFORE` sobre `contacto`:

- `contacto_fecha_no_futura_al_registrar` (`BEFORE INSERT`).
- `contacto_fecha_no_futura_al_corregir` (`BEFORE UPDATE`).

Ambos se activan solo `WHEN NEW.fecha_registro > date('now', '-5 hours')`, y cancelan la operación con `RAISE(ABORT, 'La fecha de registro no puede ser futura.')`. Hacen falta los dos: un trigger responde a un solo evento, y corregir un contacto también podría dejarle una fecha futura.

`backend/db/database.js` traduce el error del `RAISE` (código 1811, `SQLITE_CONSTRAINT_TRIGGER`) a un `400` con el mensaje del trigger. `backend/routes/contacts.routes.js` compara antes con el día de hoy en Lima solo para responder sin ir a la base; la garantía es el trigger.

El valor por defecto de la fecha sí puede usar la hora actual: es la expresión `DEFAULT (date('now', '-5 hours'))`. En un `BEFORE INSERT` sin fecha, `NEW.fecha_registro` ya trae ese valor.

### Reinicio

El reinicio de los datos (utilidad de demostración «Reiniciar datos») elimina las tablas, y con ellas sus triggers, y vuelve a aplicar `specs/modelo_fisico_sqlite.sql` con `exec`, que ejecuta varias sentencias seguidas. SQLite no usa `DELIMITER`: un trigger termina en `END;` y el archivo se envía tal cual.

## Modelos

Tres tablas: `contacto`, `grupo` y la tabla intermedia `contacto_grupo`, que guarda la relación N:M con su clave primaria compuesta `(contacto_id, grupo_id)` y el `rol` de la pareja.

Las claves foráneas de `contacto_grupo` no borran en cascada. Por eso, al eliminar un contacto o un grupo, su modelo de `backend/models/` borra primero sus filas de `contacto_grupo` y luego el registro, en una sola transacción (Regla 6).

El físico SQLite:

- Los `id` son `INTEGER PRIMARY KEY AUTOINCREMENT`: como en MySQL, no se vuelve a usar el id de un registro eliminado.
- `es_favorito` es `INTEGER` con `CHECK (es_favorito IN (0, 1))`, porque SQLite no tiene `BOOLEAN`. `node:sqlite` no acepta un `true` de JavaScript como parámetro: el código envía `Number(es_favorito)` y al leer convierte el 0 o 1 en booleano.
- La fecha es `TEXT` con el formato `AAAA-MM-DD`; `CHECK (date(fecha_registro) IS fecha_registro)` rechaza lo que no sea un día del calendario.
- SQLite acepta `VARCHAR(n)` pero no revisa el largo: cada texto con límite tiene `CHECK (length(...) <= n)`.
- `grupo.nombre` y `contacto.nombre` usan `COLLATE NOCASE`: «amigos» choca con «Amigos» en el nombre único del grupo y la lista no distingue mayúsculas al ordenar. `NOCASE` solo compara sin mayúsculas las letras sin tilde: a diferencia de MySQL, «Díaz» no se ordena junto a «Diaz», y «Ámbar» y «ámbar» son nombres distintos.

El conceptual identifica entidades y atributos; sus tipos son marcadores del editor. El lógico usa tipos portables y conserva la regla de la fecha como `check`, igual que en la agenda sin trigger. El físico concreta SQLite: es el único que la convierte en triggers.

## Páginas

- `/` — `frontend/index.html` + `App.jsx`: pestañas Contactos (tarjetas con favorito y grupos) y Grupos (tarjetas con sus miembros y su rol). Cada contacto y cada grupo tienen «Editar», que abre el mismo diálogo de alta con sus datos y un botón «Eliminar»; antes de eliminar se pide confirmación en un diálogo propio. Cada pestaña tiene una barra con el buscador, un contador («2 de 3 contactos») y el botón de alta; el buscador filtra en el navegador la lista ya cargada, sin distinguir mayúsculas ni tildes, y resalta lo que coincide. Los contactos se agrupan en «Favoritos» y «Todos los contactos». El formulario de contacto no pide la fecha de registro: al registrar, la pone la base (hoy en Lima) y al editar se conserva. La API sigue aceptando `fecha_registro` y validándola. Los formularios (nuevo contacto, nuevo grupo, poner en un grupo) se abren en diálogos con un botón «Datos demo» que rellena el siguiente ejemplo aún no registrado.
