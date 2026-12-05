// Ruta de /api/reset (botón del pie, utilidad de demostración).
import { Router } from "express";

import { resetData } from "../db/reset.js";

export const resetRouter = Router();

resetRouter.post("/", async (request, response) => {
  await resetData();
  response.json({ ok: true });
});
