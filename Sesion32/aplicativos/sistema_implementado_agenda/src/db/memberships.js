// Consultas de la tabla intermedia `contacto_grupo` (relación N:M).
import { pool, withRuleMessages } from "./connection.js";


// Pone un contacto en un grupo, con su rol (RF-05). La clave compuesta impide
// repetir la pareja y las claves foráneas, que alguno no exista.
export async function createMembership({ contacto_id, grupo_id, rol }) {
  await withRuleMessages(() => pool.query(
    "INSERT INTO contacto_grupo (contacto_id, grupo_id, rol) VALUES (?, ?, ?)",
    [contacto_id, grupo_id, rol],
  ), {
    "contacto_grupo.PRIMARY": "Ese contacto ya está en ese grupo.",
    "foreign key constraint fails": "El contacto o el grupo no existe.",
  });

  return { contacto_id, grupo_id, rol };
}
