// Consultas de la tabla `grupo`.
import { inTransaction, pool, withRuleMessages } from "./connection.js";

const DUPLICATE_NAME = { "grupo.nombre": "Ya hay un grupo con ese nombre." };


// Grupos por nombre, con cuántos contactos tiene cada uno (RF-04).
export async function listGroups() {
  const [groups] = await pool.query(`
    SELECT g.id, g.nombre, g.descripcion, g.color, COUNT(cg.contacto_id) AS contactos
    FROM grupo g
    LEFT JOIN contacto_grupo cg ON cg.grupo_id = g.id
    GROUP BY g.id
    ORDER BY g.nombre
  `);

  return groups;
}

const getGroup = async (id) => (await listGroups()).find((g) => g.id === id) ?? null;


// Crea un grupo (RF-04). Sin color, la base lo deja gris.
export async function createGroup({ nombre, descripcion, color }) {
  const [{ insertId }] = await withRuleMessages(() => (color
    ? pool.query("INSERT INTO grupo (nombre, descripcion, color) VALUES (?, ?, ?)", [nombre, descripcion, color])
    : pool.query("INSERT INTO grupo (nombre, descripcion) VALUES (?, ?)", [nombre, descripcion])
  ), DUPLICATE_NAME);

  return getGroup(insertId);
}


// Edita un grupo (RF-07); null si no existe. Sin color, conserva el que tenía.
export async function updateGroup(id, { nombre, descripcion, color }) {
  const [{ affectedRows }] = await withRuleMessages(() => pool.query(
    "UPDATE grupo SET nombre = ?, descripcion = ?, color = COALESCE(?, color) WHERE id = ?",
    [nombre, descripcion, color, id],
  ), DUPLICATE_NAME);

  return affectedRows ? getGroup(id) : null;
}


// Elimina un grupo (RF-07); false si no existe. Sus contactos siguen en la
// agenda: solo se borran sus filas de contacto_grupo.
export function deleteGroup(id) {
  return inTransaction(async (connection) => {
    await connection.query("DELETE FROM contacto_grupo WHERE grupo_id = ?", [id]);
    const [{ affectedRows }] = await connection.query("DELETE FROM grupo WHERE id = ?", [id]);
    return affectedRows > 0;
  });
}
