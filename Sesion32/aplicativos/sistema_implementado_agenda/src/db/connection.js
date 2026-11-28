// Conexión a MySQL y utilidades que comparten las demás consultas de src/db/.
import mysql from "mysql2/promise";

// La conexión se puede redirigir con DATABASE_URL.
export const databaseUrl = process.env.DATABASE_URL || "mysql://root@localhost:3306/agenda";

// Fechas DATE como texto "AAAA-MM-DD", igual que las envía el navegador.
export const pool = mysql.createPool({ uri: databaseUrl, dateStrings: true });


// ---------- Errores de las reglas ----------

// Error de una regla del negocio: la API lo responde como 400 con su mensaje.
export class RuleError extends Error {}

// Traduce las violaciones de UNIQUE / PRIMARY KEY / FOREIGN KEY a un mensaje
// para el usuario. El SIGNAL de un trigger (SQLSTATE 45000) ya trae su mensaje.
export async function withRuleMessages(query, messages) {
  try {
    return await query();
  } catch (error) {
    if (error.sqlState === "45000") throw new RuleError(error.sqlMessage);

    const key = Object.keys(messages).find((k) => error.message?.includes(k));
    if (key) throw new RuleError(messages[key]);

    throw error;
  }
}


// ---------- Transacciones ----------

// Ejecuta `fn` en una transacción, con una conexión propia del pool: se
// aplican todos sus cambios o ninguno.
export async function inTransaction(fn) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}


// ---------- Tipos ----------

// es_favorito es BOOLEAN, que en MySQL es TINYINT(1): se guarda como 0 o 1.
export const toBit = (value) => (value ? 1 : 0);
