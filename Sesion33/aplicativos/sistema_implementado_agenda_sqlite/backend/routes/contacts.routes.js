// Rutas de /api/contactos (Requisitos 1, 2, 3 y 6) y validación de su entrada.
import { Router } from "express";

import * as db from "../models/contact.model.js";

const NOT_FOUND = { error: "El contacto no existe." };


// ---------- Validación (Reglas 1 a 3) ----------

// Texto recortado; vacío o ausente es null.
const cleanText = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

// El día de hoy en Lima, como AAAA-MM-DD (Regla 3).
const todayInLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

// AAAA-MM-DD y además un día que existe en el calendario (rechaza 2025-02-30).
const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);

// Recibe el cuerpo JSON (undefined si no hay) y devuelve { error } con el motivo,
// o { data } ya normalizados. La base vuelve a exigir estas reglas.
function validateContact(body = {}) {
  const name = cleanText(body.nombre);
  const phone = cleanText(body.telefono);
  const email = cleanText(body.correo)?.toLowerCase() ?? null;
  const date = cleanText(body.fecha_registro);

  if (!name) return { error: "El nombre es obligatorio." };
  if (name.length > 100) return { error: "El nombre admite hasta 100 caracteres." };
  if (phone && phone.length > 20) return { error: "El teléfono admite hasta 20 caracteres." };
  if (email && email.length > 255) return { error: "El correo admite hasta 255 caracteres." };
  if (date && !isValidDate(date)) return { error: "La fecha de registro no es válida." };

  // La base lo garantiza con un trigger; aquí solo se adelanta el mensaje.
  if (date && date > todayInLima()) return { error: "La fecha de registro no puede ser futura." };

  return {
    data: { nombre: name, telefono: phone, correo: email, es_favorito: body.es_favorito === true, fecha_registro: date },
  };
}


// ---------- Rutas ----------

export const contactsRouter = Router();

contactsRouter.get("/", async (request, response) => {
  response.json(await db.listContacts());
});

contactsRouter.post("/", async (request, response) => {
  const { error, data } = validateContact(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await db.createContact(data));
});

contactsRouter.patch("/:id", async (request, response) => {
  const isFavorite = request.body?.es_favorito;
  if (typeof isFavorite !== "boolean") return response.status(400).json({ error: "Indica si es favorito." });

  const contact = await db.setFavorite(Number(request.params.id), isFavorite);
  if (!contact) return response.status(404).json(NOT_FOUND);

  response.json(contact);
});

// Editar usa las mismas reglas que registrar
contactsRouter.put("/:id", async (request, response) => {
  const { error, data } = validateContact(request.body);
  if (error) return response.status(400).json({ error });

  const contact = await db.updateContact(Number(request.params.id), data);
  if (!contact) return response.status(404).json(NOT_FOUND);

  response.json(contact);
});

// Al eliminar un contacto, también sale de sus grupos
contactsRouter.delete("/:id", async (request, response) => {
  const deleted = await db.deleteContact(Number(request.params.id));
  if (!deleted) return response.status(404).json(NOT_FOUND);

  response.json({ ok: true });
});
