// Poner un contacto en un grupo: agregar { grupo_id, rol } a la lista de grupos
// del contacto.
import { db, RuleError } from "../db/database.js";

const contacts = db.collection("contacto");
const groups = db.collection("grupo");

export async function createMembership({ contacto_id, grupo_id, rol }) {
  // MongoDB no tiene claves foráneas: la aplicación comprueba que el grupo exista.
  if (!(await groups.countDocuments({ _id: grupo_id }))) throw new RuleError("El contacto o el grupo no existe.");

  // Agrega el grupo solo si el contacto aún no lo tiene ($ne). El filtro y el
  // cambio son una sola operación atómica: dos pedidos a la vez no lo repiten.
  const { matchedCount } = await contacts.updateOne(
    { _id: contacto_id, "grupos.grupo_id": { $ne: grupo_id } },
    { $push: { grupos: { grupo_id, rol } } },
  );

  if (!matchedCount) {
    const contactExists = await contacts.countDocuments({ _id: contacto_id });
    throw new RuleError(contactExists ? "Ese contacto ya está en ese grupo." : "El contacto o el grupo no existe.");
  }

  return { contacto_id, grupo_id, rol };
}
