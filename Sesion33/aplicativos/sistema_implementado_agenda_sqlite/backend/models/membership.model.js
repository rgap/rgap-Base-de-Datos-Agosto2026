// Consultas de la tabla intermedia contacto_grupo.
import { run } from "../db/database.js";

// Pone un contacto en un grupo, con su rol. La clave compuesta impide repetir la
// pareja, y las claves foráneas, que alguno no exista.
export async function createMembership({ contacto_id, grupo_id, rol }) {
  await run(
    "INSERT INTO contacto_grupo (contacto_id, grupo_id, rol) VALUES (?, ?, ?)",
    [contacto_id, grupo_id, rol],
    {
      "UNIQUE constraint failed: contacto_grupo": "Ese contacto ya está en ese grupo.",
      "FOREIGN KEY constraint failed": "El contacto o el grupo no existe.",
    },
  );

  return { contacto_id, grupo_id, rol };
}
