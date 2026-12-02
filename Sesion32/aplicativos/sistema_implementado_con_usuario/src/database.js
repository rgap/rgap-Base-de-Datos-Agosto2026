// Acceso a MySQL: la conexión y una función por cada consulta de la agenda.
// Las reglas de los datos las exige la base (UNIQUE, CHECK, claves y triggers).
import { readFileSync } from "node:fs";

import mysql from "mysql2/promise";

// Abrir la base de datos. La conexión se puede cambiar con DATABASE_URL.
// dateStrings: las fechas DATE llegan como texto "AAAA-MM-DD", igual que las envía el navegador.
// Por defecto entra con el usuario de la aplicación, no con root (ver specs/modelo_fisico_mysql.sql).
const databaseUrl = process.env.DATABASE_URL || "mysql://aplicacion:aplicacion2026@localhost:3306/agenda";
const pool = mysql.createPool({ uri: databaseUrl, dateStrings: true });


// ---------- Errores de las reglas ----------

// Error de una regla del negocio: la API lo responde como 400 con su mensaje.
export class RuleError extends Error {}

// Ejecuta el SQL y devuelve su resultado. Si la base rechaza los datos, lanza un
// RuleError: el SIGNAL de un trigger (SQLSTATE 45000) ya trae su mensaje, y las
// violaciones de UNIQUE o de claves se traducen con `messages`
// ({ texto del error de MySQL: mensaje para el usuario }).
async function run(sql, params = [], messages = {}) {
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
async function runInTransaction(...statements) {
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


// ---------- Contactos ----------

const DUPLICATE_EMAIL = { "contacto.correo": "Ya hay un contacto con ese correo." };

// Contactos, favoritos primero y luego por nombre, con sus grupos y su rol.
export async function listContacts() {
  const contacts = await run(`
    SELECT id, nombre, telefono, correo, es_favorito, fecha_registro
    FROM contacto
    ORDER BY es_favorito DESC, nombre, id
  `);

  const memberships = await run(`
    SELECT cg.contacto_id, g.id, g.nombre, g.color, cg.rol
    FROM contacto_grupo cg
    JOIN grupo g ON g.id = cg.grupo_id
    ORDER BY g.nombre
  `);

  return contacts.map((contact) => ({
    ...contact,
    // es_favorito es BOOLEAN, que en MySQL es TINYINT(1): llega como 0 o 1.
    es_favorito: contact.es_favorito === 1,
    grupos: memberships
      .filter((m) => m.contacto_id === contact.id)
      .map(({ id, nombre, color, rol }) => ({ id, nombre, color, rol })),
  }));
}

async function getContact(id) {
  const contacts = await listContacts();
  return contacts.find((contact) => contact.id === id) ?? null;
}

// Registra un contacto. Sin fecha, la base pone la de hoy; con una fecha futura,
// el trigger de INSERT lo rechaza.
export async function createContact({ nombre, telefono, correo, es_favorito, fecha_registro }) {
  const { insertId } = fecha_registro
    ? await run(
      "INSERT INTO contacto (nombre, telefono, correo, es_favorito, fecha_registro) VALUES (?, ?, ?, ?, ?)",
      [nombre, telefono, correo, es_favorito, fecha_registro],
      DUPLICATE_EMAIL,
    )
    : await run(
      "INSERT INTO contacto (nombre, telefono, correo, es_favorito) VALUES (?, ?, ?, ?)",
      [nombre, telefono, correo, es_favorito],
      DUPLICATE_EMAIL,
    );

  return getContact(insertId);
}

// Edita un contacto; null si no existe. Sin fecha, conserva la que tenía; con una
// fecha futura, el trigger de UPDATE lo rechaza.
export async function updateContact(id, { nombre, telefono, correo, es_favorito, fecha_registro }) {
  const { affectedRows } = await run(`
    UPDATE contacto
    SET nombre = ?, telefono = ?, correo = ?, es_favorito = ?,
        fecha_registro = COALESCE(?, fecha_registro)
    WHERE id = ?
  `, [nombre, telefono, correo, es_favorito, fecha_registro, id], DUPLICATE_EMAIL);

  return affectedRows ? getContact(id) : null;
}

// Marca o desmarca un favorito; null si el contacto no existe.
export async function setFavorite(id, isFavorite) {
  const { affectedRows } = await run("UPDATE contacto SET es_favorito = ? WHERE id = ?", [isFavorite, id]);

  return affectedRows ? getContact(id) : null;
}

// Elimina un contacto; false si no existe. Antes lo saca de sus grupos, porque
// la clave foránea de contacto_grupo no borra en cascada (Regla 6).
export async function deleteContact(id) {
  const { affectedRows } = await runInTransaction(
    ["DELETE FROM contacto_grupo WHERE contacto_id = ?", [id]],
    ["DELETE FROM contacto WHERE id = ?", [id]],
  );

  return affectedRows > 0;
}


// ---------- Grupos ----------

const DUPLICATE_NAME = { "grupo.nombre": "Ya hay un grupo con ese nombre." };

// Grupos por nombre, con cuántos contactos tiene cada uno.
export function listGroups() {
  return run(`
    SELECT g.id, g.nombre, g.descripcion, g.color, COUNT(cg.contacto_id) AS contactos
    FROM grupo g
    LEFT JOIN contacto_grupo cg ON cg.grupo_id = g.id
    GROUP BY g.id
    ORDER BY g.nombre
  `);
}

async function getGroup(id) {
  const groups = await listGroups();
  return groups.find((group) => group.id === id) ?? null;
}

// Crea un grupo. Sin color, la base lo deja gris.
export async function createGroup({ nombre, descripcion, color }) {
  const { insertId } = color
    ? await run("INSERT INTO grupo (nombre, descripcion, color) VALUES (?, ?, ?)", [nombre, descripcion, color], DUPLICATE_NAME)
    : await run("INSERT INTO grupo (nombre, descripcion) VALUES (?, ?)", [nombre, descripcion], DUPLICATE_NAME);

  return getGroup(insertId);
}

// Edita un grupo; null si no existe. Sin color, conserva el que tenía.
export async function updateGroup(id, { nombre, descripcion, color }) {
  const { affectedRows } = await run(
    "UPDATE grupo SET nombre = ?, descripcion = ?, color = COALESCE(?, color) WHERE id = ?",
    [nombre, descripcion, color, id],
    DUPLICATE_NAME,
  );

  return affectedRows ? getGroup(id) : null;
}

// Elimina un grupo; false si no existe. Sus contactos siguen en la agenda:
// solo se borran sus filas de contacto_grupo (Regla 6).
export async function deleteGroup(id) {
  const { affectedRows } = await runInTransaction(
    ["DELETE FROM contacto_grupo WHERE grupo_id = ?", [id]],
    ["DELETE FROM grupo WHERE id = ?", [id]],
  );

  return affectedRows > 0;
}


// ---------- Pertenencias (tabla intermedia contacto_grupo) ----------

// Pone un contacto en un grupo, con su rol. La clave compuesta impide repetir la
// pareja, y las claves foráneas, que alguno no exista.
export async function createMembership({ contacto_id, grupo_id, rol }) {
  await run(
    "INSERT INTO contacto_grupo (contacto_id, grupo_id, rol) VALUES (?, ?, ?)",
    [contacto_id, grupo_id, rol],
    {
      "contacto_grupo.PRIMARY": "Ese contacto ya está en ese grupo.",
      "foreign key constraint fails": "El contacto o el grupo no existe.",
    },
  );

  return { contacto_id, grupo_id, rol };
}


// ---------- Reinicio (botón «Reiniciar datos») ----------

// Del esquema solo se usan los datos iniciales: desde su título hasta el final.
// Son sentencias INSERT, sin triggers ni DELIMITER.
const schemaSql = readFileSync("specs/modelo_fisico_mysql.sql", "utf8");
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
