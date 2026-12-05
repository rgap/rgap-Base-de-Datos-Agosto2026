// Rutas de /api/grupos (Requisitos 4 y 7) y validación de su entrada.
import { Router } from "express";

import * as db from "../models/group.model.js";

const NOT_FOUND = { error: "El grupo no existe." };


// ---------- Validación (Regla 4) ----------

const COLORS = ["rojo", "verde", "azul", "gris"];

// Texto recortado; vacío o ausente es null.
const cleanText = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

// Devuelve { error } con el motivo, o { data } ya normalizados.
function validateGroup(body = {}) {
  const name = cleanText(body.nombre);
  const color = cleanText(body.color);

  if (!name) return { error: "El nombre del grupo es obligatorio." };
  if (name.length > 50) return { error: "El nombre del grupo admite hasta 50 caracteres." };
  if (color && !COLORS.includes(color)) return { error: "El color debe ser rojo, verde, azul o gris." };

  return { data: { nombre: name, descripcion: cleanText(body.descripcion), color } };
}


// ---------- Rutas ----------

export const groupsRouter = Router();

groupsRouter.get("/", async (request, response) => {
  response.json(await db.listGroups());
});

groupsRouter.post("/", async (request, response) => {
  const { error, data } = validateGroup(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await db.createGroup(data));
});

groupsRouter.put("/:id", async (request, response) => {
  const { error, data } = validateGroup(request.body);
  if (error) return response.status(400).json({ error });

  const group = await db.updateGroup(Number(request.params.id), data);
  if (!group) return response.status(404).json(NOT_FOUND);

  response.json(group);
});

// Al eliminar un grupo, sus contactos siguen en la agenda
groupsRouter.delete("/:id", async (request, response) => {
  const deleted = await db.deleteGroup(Number(request.params.id));
  if (!deleted) return response.status(404).json(NOT_FOUND);

  response.json({ ok: true });
});
