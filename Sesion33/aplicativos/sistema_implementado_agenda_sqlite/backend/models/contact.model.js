// Consultas de la tabla contacto.
import { run, runInTransaction } from "../db/database.js";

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
    // es_favorito es INTEGER en SQLite: llega como 0 o 1.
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
      [nombre, telefono, correo, Number(es_favorito), fecha_registro],
      DUPLICATE_EMAIL,
    )
    : await run(
      "INSERT INTO contacto (nombre, telefono, correo, es_favorito) VALUES (?, ?, ?, ?)",
      [nombre, telefono, correo, Number(es_favorito)],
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
  `, [nombre, telefono, correo, Number(es_favorito), fecha_registro, id], DUPLICATE_EMAIL);

  return affectedRows ? getContact(id) : null;
}

// Marca o desmarca un favorito; null si el contacto no existe.
export async function setFavorite(id, isFavorite) {
  const { affectedRows } = await run("UPDATE contacto SET es_favorito = ? WHERE id = ?", [Number(isFavorite), id]);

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
