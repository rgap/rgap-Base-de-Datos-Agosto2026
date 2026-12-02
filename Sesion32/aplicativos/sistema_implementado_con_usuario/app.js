import express from "express";

import * as db from "./src/database.js";
import { validateContact, validateGroup, validateMembership } from "./src/validation.js";

const CONTACT_NOT_FOUND = { error: "El contacto no existe." };
const GROUP_NOT_FOUND = { error: "El grupo no existe." };

// Códigos de mysql2 que indican un problema de configuración, no de los datos.
const CONNECTION_ERRORS = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE"];

// Crear la aplicación
const app = express();

// Servir la interfaz (carpeta public/) y leer los cuerpos JSON de la API
app.use(express.static("public"));
app.use(express.json({ limit: "10kb" }));

// Los :id de la API son números; cualquier otro valor es una ruta que no existe
app.param("id", (request, response, next, id) => {
  if (!/^\d+$/.test(id)) return response.status(404).json({ error: "Ruta no encontrada." });
  next();
});


// ---------- Contactos (Requisitos 1, 2, 3 y 6) ----------

app.get("/api/contactos", async (request, response) => {
  response.json(await db.listContacts());
});

app.post("/api/contactos", async (request, response) => {
  const { error, data } = validateContact(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await db.createContact(data));
});

app.patch("/api/contactos/:id", async (request, response) => {
  const isFavorite = request.body?.es_favorito;
  if (typeof isFavorite !== "boolean") return response.status(400).json({ error: "Indica si es favorito." });

  const contact = await db.setFavorite(Number(request.params.id), isFavorite);
  if (!contact) return response.status(404).json(CONTACT_NOT_FOUND);

  response.json(contact);
});

// Editar usa las mismas reglas que registrar
app.put("/api/contactos/:id", async (request, response) => {
  const { error, data } = validateContact(request.body);
  if (error) return response.status(400).json({ error });

  const contact = await db.updateContact(Number(request.params.id), data);
  if (!contact) return response.status(404).json(CONTACT_NOT_FOUND);

  response.json(contact);
});

// Al eliminar un contacto, también sale de sus grupos
app.delete("/api/contactos/:id", async (request, response) => {
  const deleted = await db.deleteContact(Number(request.params.id));
  if (!deleted) return response.status(404).json(CONTACT_NOT_FOUND);

  response.json({ ok: true });
});


// ---------- Grupos (Requisitos 4 y 7) ----------

app.get("/api/grupos", async (request, response) => {
  response.json(await db.listGroups());
});

app.post("/api/grupos", async (request, response) => {
  const { error, data } = validateGroup(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await db.createGroup(data));
});

app.put("/api/grupos/:id", async (request, response) => {
  const { error, data } = validateGroup(request.body);
  if (error) return response.status(400).json({ error });

  const group = await db.updateGroup(Number(request.params.id), data);
  if (!group) return response.status(404).json(GROUP_NOT_FOUND);

  response.json(group);
});

// Al eliminar un grupo, sus contactos siguen en la agenda
app.delete("/api/grupos/:id", async (request, response) => {
  const deleted = await db.deleteGroup(Number(request.params.id));
  if (!deleted) return response.status(404).json(GROUP_NOT_FOUND);

  response.json({ ok: true });
});


// ---------- Pertenencias (Requisito 5) ----------

app.post("/api/pertenencias", async (request, response) => {
  const { error, data } = validateMembership(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await db.createMembership(data));
});


// ---------- Reiniciar los datos (botón del pie, utilidad de demostración) ----------

app.post("/api/reset", async (request, response) => {
  await db.resetData();
  response.json({ ok: true });
});


// ---------- Errores ----------

// Cualquier otra ruta de la API no existe
app.use("/api", (request, response) => {
  response.status(404).json({ error: "Ruta no encontrada." });
});

// Convierte el error en una respuesta: 400 si rompe una regla, 503 si MySQL no
// está disponible y 500 en otro caso
app.use((error, request, response, next) => {
  if (error instanceof db.RuleError) return response.status(400).json({ error: error.message });

  // JSON mal escrito o demasiado largo (lo detecta express.json)
  if (error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ error: "La petición no es válida." });
  }

  // MySQL apagado, credenciales de DATABASE_URL incorrectas o esquema sin aplicar
  if (CONNECTION_ERRORS.includes(error.code)) {
    console.error(`No se pudo usar MySQL (${error.code}). Revisa DATABASE_URL y que el esquema esté aplicado (npm run db:crear).`);
    return response.status(503).json({ error: "No se pudo conectar con la base de datos." });
  }

  // Los detalles se registran en el servidor, pero no se muestran al usuario
  console.error(error);
  response.status(500).json({ error: "Error interno del servidor." });
});


// Encender la página en http://localhost:3000 (o en el puerto de PORT)
const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Agenda de contactos disponible en http://localhost:${port}`);
});
