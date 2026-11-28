// Consultas de la tabla `contacto`. Los triggers del esquema rechazan una fecha
// de registro futura tanto al registrar como al editar.
import { inTransaction, pool, toBit, withRuleMessages } from "./connection.js";

const DUPLICATE_EMAIL = { "contacto.correo": "Ya hay un contacto con ese correo." };


// Contactos, favoritos primero y luego por nombre, con sus grupos y su rol (RF-02).
export async function listContacts() {
  const [contacts] = await pool.query(`
    SELECT id, nombre, telefono, correo, es_favorito, fecha_registro
    FROM contacto
    ORDER BY es_favorito DESC, nombre, id
  `);

  const [memberships] = await pool.query(`
    SELECT cg.contacto_id, g.id, g.nombre, g.color, cg.rol
    FROM contacto_grupo cg
    JOIN grupo g ON g.id = cg.grupo_id
    ORDER BY g.nombre
  `);

  return contacts.map((contact) => ({
    ...contact,
    es_favorito: contact.es_favorito === 1,
    grupos: memberships
      .filter((m) => m.contacto_id === contact.id)
      .map(({ id, nombre, color, rol }) => ({ id, nombre, color, rol })),
  }));
}

const getContact = async (id) => (await listContacts()).find((c) => c.id === id) ?? null;


// Registra un contacto (RF-01). Sin fecha, la base pone la de hoy en Lima; con
// una fecha futura, el trigger de INSERT lo rechaza.
export async function createContact({ nombre, telefono, correo, es_favorito, fecha_registro }) {
  const [{ insertId }] = await withRuleMessages(() => (fecha_registro
    ? pool.query(
      "INSERT INTO contacto (nombre, telefono, correo, es_favorito, fecha_registro) VALUES (?, ?, ?, ?, ?)",
      [nombre, telefono, correo, toBit(es_favorito), fecha_registro],
    )
    : pool.query(
      "INSERT INTO contacto (nombre, telefono, correo, es_favorito) VALUES (?, ?, ?, ?)",
      [nombre, telefono, correo, toBit(es_favorito)],
    )), DUPLICATE_EMAIL);

  return getContact(insertId);
}


// Edita los datos de un contacto (RF-06); null si no existe. Sin fecha, conserva
// la que tenía; con una fecha futura, el trigger de UPDATE lo rechaza.
export async function updateContact(id, { nombre, telefono, correo, es_favorito, fecha_registro }) {
  const [{ affectedRows }] = await withRuleMessages(() => pool.query(`
    UPDATE contacto
    SET nombre = ?, telefono = ?, correo = ?, es_favorito = ?,
        fecha_registro = COALESCE(?, fecha_registro)
    WHERE id = ?
  `, [nombre, telefono, correo, toBit(es_favorito), fecha_registro, id]), DUPLICATE_EMAIL);

  return affectedRows ? getContact(id) : null;
}


// Marca o desmarca un favorito (RF-03); null si el contacto no existe.
export async function setFavorite(id, isFavorite) {
  const [{ affectedRows }] = await pool.query(
    "UPDATE contacto SET es_favorito = ? WHERE id = ?",
    [toBit(isFavorite), id],
  );

  return affectedRows ? getContact(id) : null;
}


// Elimina un contacto (RF-06); false si no existe. Antes lo saca de sus grupos,
// porque la clave foránea de contacto_grupo no borra en cascada.
export function deleteContact(id) {
  return inTransaction(async (connection) => {
    await connection.query("DELETE FROM contacto_grupo WHERE contacto_id = ?", [id]);
    const [{ affectedRows }] = await connection.query("DELETE FROM contacto WHERE id = ?", [id]);
    return affectedRows > 0;
  });
}
