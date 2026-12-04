// Reinicio de los datos (botón «Reiniciar datos», utilidad de demostración).
import { readFileSync } from "node:fs";

import mysql from "mysql2/promise";

import { databaseUrl } from "./connection.js";

// Del esquema solo se usan los datos iniciales: desde su título hasta el final.
// Son sentencias INSERT, sin triggers ni DELIMITER.
const schemaSql = readFileSync(new URL("../../specs/modelo_fisico_mysql.sql", import.meta.url), "utf8");
const seedSql = schemaSql.slice(schemaSql.indexOf("-- DATOS INICIALES"));

// Vuelve a los datos iniciales: borra las filas y vuelve a insertar las del esquema.
// No elimina tablas: el usuario de la aplicación solo tiene SELECT, INSERT, UPDATE y
// DELETE. Usa una conexión propia con multipleStatements, porque son varias sentencias.
export async function resetData() {
  const connection = await mysql.createConnection({ uri: databaseUrl, multipleStatements: true });

  try {
    await connection.beginTransaction();
    await connection.query("DELETE FROM contacto_grupo; DELETE FROM contacto; DELETE FROM grupo;");
    await connection.query(seedSql);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}
