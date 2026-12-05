// Reinicio de los datos (botón «Reiniciar datos», utilidad de demostración).
import { readFileSync } from "node:fs";

import { COLLECTIONS, db } from "./database.js";

// El esquema es un script de mongosh. Se ejecuta aquí mismo, con el driver, para no
// depender de mongosh: en Vercel no está instalado.
const schemaScript = readFileSync(new URL("../../specs/modelo_fisico_mongodb.js", import.meta.url), "utf8");

// Vuelve a los datos iniciales: elimina las colecciones, y con ellas sus validadores
// e índices, y vuelve a ejecutar el esquema. Se eliminan las colecciones y no la base
// porque el usuario de una base en la nube (MongoDB Atlas) suele no poder eliminarla.
export async function resetData() {
  for (const name of COLLECTIONS) await db.dropCollection(name);
  await runSchemaScript();
}

// En mongosh, `db.createCollection(...)` crea una colección y `db.grupo.insertMany(...)`
// usa la colección grupo, y cada línea espera a la anterior. Este `db` hace lo mismo
// con el driver: guarda cada operación en una cola y las ejecuta una tras otra.
async function runSchemaScript() {
  let queue = Promise.resolve();
  const enqueue = (operation) => { queue = queue.then(operation); };

  const mongoshDb = new Proxy({}, {
    get: (_, name) => name === "createCollection"
      ? (collection, options) => enqueue(() => db.createCollection(collection, options))
      : new Proxy({}, {
        get: (_, method) => (...args) => enqueue(() => db.collection(name)[method](...args)),
      }),
  });

  new Function("db", schemaScript)(mongoshDb);
  await queue;
}
