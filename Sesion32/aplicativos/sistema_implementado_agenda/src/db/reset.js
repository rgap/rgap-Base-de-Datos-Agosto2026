// Reinicio de los datos (utilidad de demostración «Reiniciar datos»).
import { readFileSync } from "node:fs";

import mysql from "mysql2/promise";

import { databaseUrl } from "./connection.js";

// El esquema se guarda en memoria para poder reaplicarlo al reiniciar los datos.
// Las líneas DELIMITER son del cliente mysql, no de SQL: se quitan y cada
// "END //" vuelve a terminar en ";". El servidor separa las sentencias.
const schemaSql = readFileSync(new URL("../../specs/modelo_fisico_mysql.sql", import.meta.url), "utf8")
  .replace(/^DELIMITER .*$/gm, "")
  .replace(/\/\/[ \t]*$/gm, ";");


// Vuelve a los datos iniciales: elimina las tablas, y con ellas sus triggers, y
// vuelve a aplicar el esquema. Usa una conexión propia con multipleStatements,
// porque el esquema son muchas sentencias.
export async function resetData() {
  const connection = await mysql.createConnection({ uri: databaseUrl, multipleStatements: true });

  try {
    await connection.query("DROP TABLE IF EXISTS contacto_grupo, contacto, grupo");
    await connection.query(schemaSql);
  } finally {
    await connection.end();
  }
}
