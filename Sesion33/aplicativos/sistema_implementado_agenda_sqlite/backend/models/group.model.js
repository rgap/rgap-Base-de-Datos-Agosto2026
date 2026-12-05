// Consultas de la tabla grupo.
import { run, runInTransaction } from "../db/database.js";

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
