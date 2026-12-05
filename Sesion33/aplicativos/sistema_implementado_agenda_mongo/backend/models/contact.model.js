// Consultas de la colección contacto. Cada contacto guarda dentro sus grupos:
// grupos: [{ grupo_id, rol }].
import { db, nextId, run } from "../db/database.js";

const contacts = db.collection("contacto");
const groups = db.collection("grupo");

const RULES = {
  contacto_correo_unico: "Ya hay un contacto con ese correo.",
  // Las demás reglas ya las revisó la ruta: si el validador rechaza el
  // documento, es por la fecha (Regla 3).
  "Document failed validation": "La fecha de registro no puede ser futura.",
};

// El día de hoy en Lima, como AAAA-MM-DD (Regla 3). MongoDB no tiene valores por
// defecto: la fecha de un contacto nuevo la pone la aplicación.
export const todayInLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

// Contactos, favoritos primero y luego por nombre, con sus grupos y su rol.
// El orden por nombre usa la intercalación de la colección: «Díaz» junto a «Diaz».
export async function listContacts() {
  const allContacts = await contacts.find().sort({ es_favorito: -1, nombre: 1, _id: 1 }).toArray();
  const allGroups = await groups.find().sort({ nombre: 1 }).toArray();

  return allContacts.map(({ _id, grupos, ...contact }) => ({
    id: _id,
    ...contact,
    // Los grupos del contacto, por nombre, con el rol que tiene en cada uno.
    grupos: allGroups.flatMap((group) => {
      const membership = grupos.find((m) => m.grupo_id === group._id);
      return membership ? [{ id: group._id, nombre: group.nombre, color: group.color, rol: membership.rol }] : [];
    }),
  }));
}

async function getContact(id) {
  const all = await listContacts();
  return all.find((contact) => contact.id === id) ?? null;
}

// Registra un contacto, todavía sin grupos. Sin fecha, se pone la de hoy; con
// una fecha futura, el validador de la colección lo rechaza.
export async function createContact({ nombre, telefono, correo, es_favorito, fecha_registro }) {
  const id = await nextId("contacto");

  await run(contacts.insertOne({
    _id: id, nombre, telefono, correo, es_favorito,
    fecha_registro: fecha_registro ?? todayInLima(),
    grupos: [],
  }), RULES);

  return getContact(id);
}

// Edita un contacto; null si no existe. Sin fecha, conserva la que tenía; con una
// fecha futura, el validador lo rechaza. Sus grupos no cambian.
export async function updateContact(id, { nombre, telefono, correo, es_favorito, fecha_registro }) {
  const changes = { nombre, telefono, correo, es_favorito };
  if (fecha_registro) changes.fecha_registro = fecha_registro;

  const { matchedCount } = await run(contacts.updateOne({ _id: id }, { $set: changes }), RULES);

  return matchedCount ? getContact(id) : null;
}

// Marca o desmarca un favorito; null si el contacto no existe.
export async function setFavorite(id, isFavorite) {
  const { matchedCount } = await contacts.updateOne({ _id: id }, { $set: { es_favorito: isFavorite } });

  return matchedCount ? getContact(id) : null;
}

// Elimina un contacto; false si no existe. Sus grupos están dentro del
// documento, así que se van con él (Regla 6): basta una sola operación.
export async function deleteContact(id) {
  const { deletedCount } = await contacts.deleteOne({ _id: id });

  return deletedCount > 0;
}
