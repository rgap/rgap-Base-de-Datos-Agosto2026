import { fileURLToPath } from "node:url";

import express from "express";

import { RuleError } from "./db/database.js";
import { contactsRouter } from "./routes/contacts.routes.js";
import { groupsRouter } from "./routes/groups.routes.js";
import { membershipsRouter } from "./routes/memberships.routes.js";
import { resetRouter } from "./routes/reset.routes.js";

// Crear la aplicación
const app = express();

// Servir la interfaz ya compilada (frontend/dist, tras `npm run build` en frontend/)
// y leer los cuerpos JSON de la API
app.use(express.static(fileURLToPath(new URL("../frontend/dist", import.meta.url))));
app.use(express.json({ limit: "10kb" }));

// Los :id de la API son números; cualquier otro valor es una ruta que no existe
app.use(["/api/contactos/:id", "/api/grupos/:id"], (request, response, next) => {
  if (!/^\d+$/.test(request.params.id)) return response.status(404).json({ error: "Ruta no encontrada." });
  next();
});

// Rutas de la API
app.use("/api/contactos", contactsRouter);
app.use("/api/grupos", groupsRouter);
app.use("/api/pertenencias", membershipsRouter);
app.use("/api/reset", resetRouter);


// ---------- Errores ----------

// Cualquier otra ruta de la API no existe
app.use("/api", (request, response) => {
  response.status(404).json({ error: "Ruta no encontrada." });
});

// Convierte el error en una respuesta: 400 si rompe una regla, 503 si falta el
// esquema y 500 en otro caso
app.use((error, request, response, next) => {
  if (error instanceof RuleError) return response.status(400).json({ error: error.message });

  // JSON mal escrito o demasiado largo (lo detecta express.json)
  if (error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ error: "La petición no es válida." });
  }

  // La base existe pero sin tablas: el esquema no se aplicó
  if (error.message?.startsWith("no such table")) {
    console.error("Faltan las tablas de la agenda. Aplica el esquema con npm run db:crear en backend/.");
    return response.status(503).json({ error: "No se pudo usar la base de datos." });
  }

  // Los detalles se registran en el servidor, pero no se muestran al usuario
  console.error(error);
  response.status(500).json({ error: "Error interno del servidor." });
});


// Encender la API en http://localhost:3000 (o en el puerto de PORT)
const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Agenda de contactos disponible en http://localhost:${port}`);
});
