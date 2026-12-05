// Conexión a MongoDB y las funciones con que los archivos de models/ usan la base.
// Las reglas de los datos las exige la base (validador $jsonSchema e índices únicos).
import { MongoClient } from "mongodb";

// Abrir la base de datos. La conexión se puede cambiar con DATABASE_URL.
// serverSelectionTimeoutMS: si MongoDB está apagado, falla a los 3 s y no a los 30.
const databaseUrl = process.env.DATABASE_URL || "mongodb://localhost:27017/agenda";
const client = new MongoClient(databaseUrl, { serverSelectionTimeoutMS: 3000 });
export const db = client.db();

// Las colecciones que crea specs/modelo_fisico_mongodb.js.
export const COLLECTIONS = ["contacto", "grupo", "contador"];


// ---------- Errores de las reglas ----------

// Error de una regla del negocio: la API lo responde como 400 con su mensaje.
export class RuleError extends Error {}

// Espera la operación y devuelve su resultado. Si la base rechaza los datos, lanza
// un RuleError con el mensaje de `messages` ({ texto del error de MongoDB: mensaje
// para el usuario }): el nombre de un índice único si el valor se repite, o
// "Document failed validation" si el validador rechazó el documento.
export async function run(operation, messages = {}) {
  try {
    return await operation;
  } catch (error) {
    const key = Object.keys(messages).find((text) => error.message?.includes(text));
    if (key) throw new RuleError(messages[key]);

    throw error;
  }
}


// ---------- Esquema y números ----------

// MongoDB crea una colección la primera vez que se escribe en ella, pero sin su
// validador ni sus índices. Por eso, antes de usarla, se comprueba que el esquema
// esté aplicado (npm run db:crear); si no, la API responde 503.
export async function checkSchema() {
  const found = await db.listCollections({ name: { $in: COLLECTIONS } }, { nameOnly: true }).toArray();
  if (found.length < COLLECTIONS.length) {
    throw Object.assign(new Error("Falta aplicar el esquema."), { code: "SIN_ESQUEMA" });
  }
}

// El siguiente número de una colección ("contacto" o "grupo"). $inc suma 1 y
// devuelve el nuevo valor en una sola operación: dos altas a la vez no reciben
// el mismo número.
export async function nextId(name) {
  const counter = await db.collection("contador").findOneAndUpdate(
    { _id: name },
    { $inc: { valor: 1 } },
    { returnDocument: "after" },
  );
  return counter.valor;
}
