// Consultas de la colección grupo.
import { db, nextId, run } from "../db/database.js";

const groups = db.collection("grupo");
const contacts = db.collection("contacto");

const DUPLICATE_NAME = { grupo_nombre_unico: "Ya hay un grupo con ese nombre." };

// Grupos por nombre, con cuántos contactos tiene cada uno: $lookup junta cada
// grupo con los contactos que lo tienen en su lista, y $size los cuenta.
export function listGroups() {
  return groups.aggregate([
    { $lookup: { from: "contacto", localField: "_id", foreignField: "grupos.grupo_id", as: "miembros" } },
    { $sort: { nombre: 1 } },
    { $project: { _id: 0, id: "$_id", nombre: 1, descripcion: 1, color: 1, contactos: { $size: "$miembros" } } },
  ]).toArray();
}

async function getGroup(id) {
  const all = await listGroups();
  return all.find((group) => group.id === id) ?? null;
}

// Crea un grupo. MongoDB no tiene valores por defecto: sin color, se pone gris.
export async function createGroup({ nombre, descripcion, color }) {
  const id = await nextId("grupo");

  await run(groups.insertOne({ _id: id, nombre, descripcion, color: color ?? "gris" }), DUPLICATE_NAME);

  return getGroup(id);
}

// Edita un grupo; null si no existe. Sin color, conserva el que tenía.
export async function updateGroup(id, { nombre, descripcion, color }) {
  const changes = { nombre, descripcion };
  if (color) changes.color = color;

  const { matchedCount } = await run(groups.updateOne({ _id: id }, { $set: changes }), DUPLICATE_NAME);

  return matchedCount ? getGroup(id) : null;
}

// Elimina un grupo; false si no existe. Sus contactos siguen en la agenda: solo
// se quita el grupo de sus listas con $pull (Regla 6). Son dos operaciones sin
// transacción, porque un MongoDB suelto (sin réplicas) no las admite.
export async function deleteGroup(id) {
  const { deletedCount } = await groups.deleteOne({ _id: id });
  if (deletedCount) {
    await contacts.updateMany({ "grupos.grupo_id": id }, { $pull: { grupos: { grupo_id: id } } });
  }

  return deletedCount > 0;
}
