// Reinicio de los datos (botón «Reiniciar datos», utilidad de demostración).
// También crea la base la primera vez (npm run db:crear).
import { readFileSync } from "node:fs";

import { database } from "./database.js";

// El esquema se lee una vez. SQLite ejecuta el archivo tal cual: no usa DELIMITER.
const schemaSql = readFileSync(new URL("../../specs/modelo_fisico_sqlite.sql", import.meta.url), "utf8");

// Vuelve a los datos iniciales: elimina las tablas y vuelve a aplicar el esquema.
// contacto_grupo va primero, porque sus claves foráneas apuntan a las otras dos.
export function resetData() {
  database.exec(`
    DROP TABLE IF EXISTS contacto_grupo;
    DROP TABLE IF EXISTS contacto;
    DROP TABLE IF EXISTS grupo;
  `);
  database.exec(schemaSql);
}
