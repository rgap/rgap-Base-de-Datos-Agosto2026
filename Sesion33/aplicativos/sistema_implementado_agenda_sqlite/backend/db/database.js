// Conexión a SQLite y las dos funciones con que los archivos de models/ ejecutan SQL.
// Las reglas de los datos las exige la base (UNIQUE, CHECK, claves y triggers).
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

// Abrir la base de datos: un archivo (si no existe, SQLite lo crea vacío).
// Se puede cambiar con DATABASE_FILE.
export const databaseFile = process.env.DATABASE_FILE || fileURLToPath(new URL("../agenda.db", import.meta.url));
export const database = new DatabaseSync(databaseFile);

// SQLite solo revisa las claves foráneas si se le pide, en cada conexión.
database.exec("PRAGMA foreign_keys = ON");


// ---------- Errores de las reglas ----------

// Código de SQLite del RAISE de un trigger (SQLITE_CONSTRAINT_TRIGGER).
const TRIGGER_ERROR = 1811;

// Error de una regla del negocio: la API lo responde como 400 con su mensaje.
export class RuleError extends Error {}

// Ejecuta un SQL. Un SELECT devuelve sus filas; INSERT, UPDATE y DELETE, el id
// insertado y cuántas filas cambiaron, con los mismos nombres que mysql2 en la versión MySQL.
function execute(sql, params = []) {
  const statement = database.prepare(sql);
  if (/^\s*SELECT/i.test(sql)) return statement.all(...params);

  const { lastInsertRowid, changes } = statement.run(...params);
  return { insertId: Number(lastInsertRowid), affectedRows: changes };
}

// Ejecuta el SQL y devuelve su resultado. Si la base rechaza los datos, lanza un
// RuleError: el RAISE de un trigger ya trae su mensaje, y las violaciones de
// UNIQUE o de claves se traducen con `messages`
// ({ texto del error de SQLite: mensaje para el usuario }).
export function run(sql, params = [], messages = {}) {
  try {
    return execute(sql, params);
  } catch (error) {
    if (error.errcode === TRIGGER_ERROR) throw new RuleError(error.message);

    const key = Object.keys(messages).find((text) => error.message?.includes(text));
    if (key) throw new RuleError(messages[key]);

    throw error;
  }
}

// Ejecuta varios SQL en una transacción: se aplican todos o ninguno.
// Devuelve el resultado del último. node:sqlite es síncrono: mientras dura la
// transacción, ninguna otra petición usa la conexión.
export function runInTransaction(...statements) {
  database.exec("BEGIN");

  try {
    let result;
    for (const [sql, params] of statements) {
      result = execute(sql, params);
    }
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
