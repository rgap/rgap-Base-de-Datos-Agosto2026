# Especificación técnica

## Tecnologías

- Node.js 22.12 o superior (lo pide Vite; el servidor solo necesita 22.5).
- MongoDB 4.4 o superior (lo pide el driver `mongodb` 7), en la computadora o en la nube (MongoDB Atlas), y `mongosh`, que aplica el esquema con `npm run db:crear`.
- Servidor (`backend/`): dos dependencias externas, `express` (rutas, JSON y la interfaz compilada de `frontend/dist/`) y `mongodb` (el driver oficial para Node.js). Módulo nativo `node:fs` (leer el esquema para el reinicio).
- Interfaz (`frontend/`): React (`react` y `react-dom`), compilada con Vite (`vite` y `@vitejs/plugin-react`, solo de desarrollo).

## Estructura

Organización por tipo: cada carpeta agrupa archivos del mismo rol técnico.

```text
vercel.json              despliegue en Vercel: backend/server.js como función serverless y frontend/ como sitio estático
backend/                 API Express
  server.js              crea y exporta la aplicación, monta las rutas, sirve frontend/dist, revisa los :id, comprueba el esquema y maneja los errores; fuera de Vercel, escucha un puerto
  db/
    database.js          conexión a MongoDB, run, checkSchema, nextId y RuleError
    reset.js             reinicio de los datos
  models/                una por entidad, con sus consultas
    contact.model.js     consultas de contacto
    group.model.js       consultas de grupo
    membership.model.js  agregar un grupo a la lista de un contacto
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

La interfaz es una sola página React con componentes de función y hooks, sin enrutador ni librería de estado: `App.jsx` guarda los datos, la pestaña activa, el diálogo abierto y el aviso, y los pasa por props. Los diálogos son `<dialog>` nativos abiertos con `showModal`. React escapa todo texto que se inserta. En desarrollo, Vite sirve la interfaz y reenvía `/api` al servidor; para producción, `npm run build` en `frontend/` genera `frontend/dist/`, que Express sirve (en Vercel, lo sirve Vercel).

## API

- `GET /api/contactos` — `[{ id, nombre, telefono, correo, es_favorito, fecha_registro, grupos: [{ id, nombre, color, rol }] }]`, favoritos primero y luego por nombre.
- `POST /api/contactos` — registra con `{ nombre, telefono?, correo?, es_favorito?, fecha_registro? }`; `201` con el contacto, `400` si falta el nombre, el correo ya existe o la fecha es futura o inválida.
- `PATCH /api/contactos/:id` — cambia `{ es_favorito }`; `200` con el contacto, `404` si no existe.
- `PUT /api/contactos/:id` — edita con `{ nombre, telefono?, correo?, es_favorito?, fecha_registro? }` y las mismas reglas que `POST`; sin fecha, conserva la que tenía; `200` con el contacto, `400` por las mismas causas que `POST`, `404` si no existe.
- `DELETE /api/contactos/:id` — elimina el contacto, y con él su lista de grupos; `200`, o `404` si no existe.
- `GET /api/grupos` — `[{ id, nombre, descripcion, color, contactos }]`, por nombre; `contactos` es cuántos tiene.
- `POST /api/grupos` — crea con `{ nombre, descripcion?, color? }`; `201`, o `400` si falta el nombre, ya existe o el color no es válido.
- `PUT /api/grupos/:id` — edita con los mismos campos y reglas que `POST`; sin color, conserva el que tenía; `200` con el grupo, `400` o `404`.
- `DELETE /api/grupos/:id` — elimina el grupo y lo quita de la lista de cada contacto; sus contactos siguen; `200`, o `404` si no existe.
- `POST /api/pertenencias` — pone un contacto en un grupo con `{ contacto_id, grupo_id, rol? }`; `201`, o `400` si alguno no existe o el contacto ya está en ese grupo.
- `POST /api/reset` — vuelve a los datos iniciales (botón «Reiniciar datos» del pie, utilidad de demostración).

Los textos se recortan; un teléfono, correo, descripción o rol vacío se guarda como `null`.

Si MongoDB no está en marcha, las credenciales de `DATABASE_URL` no sirven o el esquema no se aplicó, la API responde `503` y la consola del servidor indica qué revisar.

## Base de datos

El esquema (`specs/modelo_fisico_mongodb.js`) es un script de `mongosh` y se aplica una vez con `npm run db:crear` en `backend/`. Crea las colecciones `contacto`, `grupo` y `contador`, con su validador y sus índices, y los datos iniciales. La aplicación se conecta con `DATABASE_URL` (por defecto `mongodb://localhost:27017/agenda`).

MongoDB crea una colección la primera vez que se escribe en ella, pero sin validador ni índices. Por eso `server.js`, antes de cada consulta, llama a `checkSchema`, que comprueba que las tres colecciones existan; si falta alguna, la API responde `503`.

### Qué exige la base

- **Validador `$jsonSchema`** en `contacto` y `grupo`: campos obligatorios, tipos, largos máximos (Reglas 1, 4 y 5) y el color entre rojo, verde, azul y gris (Regla 4). Si un documento no lo cumple, MongoDB lo rechaza con el error 121 («Document failed validation»).
- **Regla 3 con `$expr`**: el validador de `contacto` compara `fecha_registro` (texto `AAAA-MM-DD`) con el día de hoy en Lima, `$dateToString` de `$$NOW` con `timezone: "America/Lima"`. `$$NOW` es la hora del servidor y se evalúa en cada inserción y en cada actualización, así que hace el trabajo de los dos triggers de MySQL. `backend/routes/contacts.routes.js` compara antes con el día de hoy solo para responder sin ir a la base; la garantía es el validador.
- **Índices únicos**: `grupo_nombre_unico` y `contacto_correo_unico` (Reglas 1 y 4); un valor repetido da el error 11000. El de correo es parcial (`partialFilterExpression`: solo correos de texto), para que varios contactos puedan no tener correo, como el `UNIQUE` de MySQL con `NULL`.
- **Intercalación** `{ locale: "es", strength: 1 }` en las dos colecciones: no distingue mayúsculas ni tildes. «amigos» choca con «Amigos» en el nombre único del grupo, y la lista ordena «Díaz» junto a «Diaz».

`backend/db/database.js` traduce esos errores a un `400` con un mensaje comprensible (función `run`).

### Lo que hace la aplicación

MongoDB no tiene valores por defecto, claves foráneas ni números automáticos:

- **Valores por defecto**: al registrar, la aplicación pone `es_favorito: false`, la fecha de hoy en Lima y `grupos: []`; al crear un grupo sin color, `"gris"`.
- **Números**: la colección `contador` guarda el último número de cada colección. `nextId` lo aumenta con `findOneAndUpdate` y `$inc`, en una sola operación atómica, como un `AUTO_INCREMENT`. Un alta rechazada deja un hueco en la numeración, igual que en MySQL.
- **Que el grupo exista**: antes de agregar un grupo a un contacto, `membership.model.js` comprueba que el grupo exista.

### Reinicio

El reinicio de los datos (utilidad de demostración «Reiniciar datos») elimina las colecciones `contacto`, `grupo` y `contador`, y con ellas sus validadores e índices, y vuelve a ejecutar `specs/modelo_fisico_mongodb.js`. No usa `dropDatabase`, porque el usuario de una base en Atlas no suele tener permiso para eliminarla, ni `mongosh`, que en Vercel no está instalado: `backend/db/reset.js` ejecuta el script con el driver, con un `db` que imita al de `mongosh` (`db.createCollection` y `db.<colección>.<método>`) y hace cada operación después de la anterior. Por eso el script solo debe usar esas dos formas. En una base vacía, el reinicio también crea el esquema.

## Despliegue en Vercel

La misma aplicación se publica en Vercel sin cambiar el código:

- `vercel.json` declara dos piezas con `builds`: `backend/server.js` es una función serverless de Node.js (`@vercel/node`), que exporta la aplicación Express, y `frontend/` es un sitio estático que Vercel compila con `npm run build` (`@vercel/static-build`, carpeta `dist`).
- Sus `routes` envían cada `/api/...` a la función y el resto a la interfaz. La función incluye `specs/modelo_fisico_mongodb.js`, porque el reinicio lo lee.
- `server.js` solo escucha un puerto si no existe la variable `VERCEL`, que Vercel define.
- La base está en MongoDB Atlas. La variable `DATABASE_URL` del proyecto en Vercel tiene su cadena de conexión con el nombre de la base, `/agenda`, en la ruta. El esquema se crea con el botón «Reiniciar datos» de la aplicación publicada, o con `mongosh "<cadena de Atlas>" specs/modelo_fisico_mongodb.js`.
- La conexión se abre fuera de las rutas, al cargar `backend/db/database.js`, para que las peticiones siguientes de la misma instancia la reutilicen.

## Modelos

Dos colecciones de documentos, `contacto` y `grupo`. La tabla intermedia `contacto_grupo` del modelo lógico no existe: cada contacto guarda **dentro** la lista de sus grupos, `grupos: [{ grupo_id, rol }]` (documento incrustado), y el grupo se referencia por su número.

```js
{ _id: 1, nombre: "Ana Torres", telefono: "987654321", correo: "ana@correo.pe",
  es_favorito: true, fecha_registro: "2026-01-15",
  grupos: [{ grupo_id: 1, rol: "prima" }, { grupo_id: 2, rol: "compañera" }] }
```

Consecuencias de incrustar:

- **Listar un contacto con sus grupos** no necesita `JOIN`: los grupos vienen en el documento; sus nombres y colores se toman de `grupo`.
- **Contar los contactos de un grupo** usa una agregación: `$lookup` junta cada grupo con los contactos que lo tienen en su lista y `$size` los cuenta.
- **Un contacto en un mismo grupo una sola vez** (Regla 5) no cabe en un índice único, que compara documentos distintos y no los elementos de una lista. Lo cuida la actualización: `updateOne` con el filtro `"grupos.grupo_id": { $ne: grupo_id }` y `$push`. Filtro y cambio son una sola operación atómica sobre el documento.
- **Eliminar un contacto** es un solo `deleteOne`: su lista de grupos se va con él (Regla 6).
- **Eliminar un grupo** son dos operaciones: `deleteOne` del grupo y `updateMany` con `$pull` para quitarlo de las listas de sus contactos (Regla 6). Van sin transacción, porque un MongoDB suelto, sin conjunto de réplicas, no admite transacciones de varios documentos. Si la segunda fallara, quedaría un `grupo_id` sin grupo, que la lista de contactos no muestra.

Los ids son números (`_id: 1, 2, 3…`), no `ObjectId`, para que la API y la interfaz sean las mismas que en la versión MySQL.

El conceptual y el lógico (`.dbml`) son los mismos de la versión relacional: describen qué datos hay, no dónde se guardan. El físico (`modelo_fisico_mongodb.js`) concreta MongoDB.

## Páginas

- `/` — `frontend/index.html` + `App.jsx`: pestañas Contactos (tarjetas con favorito y grupos) y Grupos (tarjetas con sus miembros y su rol). Cada contacto y cada grupo tienen «Editar», que abre el mismo diálogo de alta con sus datos y un botón «Eliminar»; antes de eliminar se pide confirmación en un diálogo propio. Cada pestaña tiene una barra con el buscador, un contador («2 de 3 contactos») y el botón de alta; el buscador filtra en el navegador la lista ya cargada, sin distinguir mayúsculas ni tildes, y resalta lo que coincide. Los contactos se agrupan en «Favoritos» y «Todos los contactos». El formulario de contacto no pide la fecha de registro: al registrar, la pone el servidor (hoy en Lima) y al editar se conserva. La API sigue aceptando `fecha_registro` y validándola. Los formularios (nuevo contacto, nuevo grupo, poner en un grupo) se abren en diálogos con un botón «Datos demo» que rellena el siguiente ejemplo aún no registrado.
