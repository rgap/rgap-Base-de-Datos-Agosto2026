// Conexión a MySQL y las dos funciones con que los archivos de models/ ejecutan SQL.
// Las reglas de los datos las exige la base (UNIQUE, CHECK, claves y triggers).
import mysql from "mysql2/promise";

// Abrir la base de datos. La conexión se puede cambiar con DATABASE_URL.
// dateStrings: las fechas DATE llegan como texto "AAAA-MM-DD", igual que las envía el navegador.
// Por defecto entra con el usuario de la aplicación, no con root (ver specs/modelo_fisico_mysql.sql).
export const databaseUrl = process.env.DATABASE_URL || "mysql://aplicacion:aplicacion2026@localhost:3306/agenda";
const pool = mysql.createPool({ uri: databaseUrl, dateStrings: true });


// ---------- Errores de las reglas ----------

// Error de una regla del negocio: la API lo responde como 400 con su mensaje.
export class RuleError extends Error {}

// Ejecuta el SQL y devuelve su resultado. Si la base rechaza los datos, lanza un
// RuleError: el SIGNAL de un trigger (SQLSTATE 45000) ya trae su mensaje, y las
// violaciones de UNIQUE o de claves se traducen con `messages`
// ({ texto del error de MySQL: mensaje para el usuario }).
export async function run(sql, params = [], messages = {}) {
  try {
    const [result] = await pool.query(sql, params);
    return result;
  } catch (error) {
    if (error.sqlState === "45000") throw new RuleError(error.sqlMessage);

    const key = Object.keys(messages).find((text) => error.message?.includes(text));
    if (key) throw new RuleError(messages[key]);

    throw error;
  }
}

// Ejecuta varios SQL en una transacción: se aplican todos o ninguno.
// Devuelve el resultado del último.
export async function runInTransaction(...statements) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    let result;
    for (const [sql, params] of statements) {
      [result] = await connection.query(sql, params);
    }
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
