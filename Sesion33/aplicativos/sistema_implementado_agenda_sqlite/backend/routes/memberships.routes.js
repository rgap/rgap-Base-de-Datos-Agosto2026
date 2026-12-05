// Ruta de /api/pertenencias (Requisito 5) y validación de su entrada.
import { Router } from "express";

import { createMembership } from "../models/membership.model.js";

// Texto recortado; vacío o ausente es null.
const cleanText = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

// Regla 5. Devuelve { error } con el motivo, o { data } ya normalizados.
function validateMembership(body = {}) {
  const { contacto_id, grupo_id } = body;
  const role = cleanText(body.rol);

  if (!Number.isInteger(contacto_id) || !Number.isInteger(grupo_id)) return { error: "Elige un contacto y un grupo." };
  if (role && role.length > 50) return { error: "El rol admite hasta 50 caracteres." };

  return { data: { contacto_id, grupo_id, rol: role } };
}

export const membershipsRouter = Router();

membershipsRouter.post("/", async (request, response) => {
  const { error, data } = validateMembership(request.body);
  if (error) return response.status(400).json({ error });

  response.status(201).json(await createMembership(data));
});
