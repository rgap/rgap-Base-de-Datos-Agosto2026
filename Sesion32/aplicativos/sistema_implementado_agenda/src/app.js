// Atiende cada petición HTTP: sirve la interfaz (src/static.js) o ejecuta la
// ruta de la API (src/routes.js), y convierte los errores en respuestas.
import { RuleError } from "./db/connection.js";
import { routes } from "./routes.js";
import { staticFiles } from "./static.js";

const BODY_LIMIT = 10_000;

// Códigos de mysql2 que indican un problema de configuración, no de los datos.
const CONNECTION_ERRORS = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE"];


// ---------- Router ----------

// Sirve la interfaz o busca la ruta de la API por método y ruta, con el id
// numérico final reemplazado por ":id" (PUT /api/grupos/3 → "PUT /api/grupos/:id").
export async function handleRequest(request, response) {
  const { method } = request;
  const { pathname } = new URL(request.url, "http://localhost");

  if (method === "GET" && staticFiles[pathname]) {
    const [content, contentType] = staticFiles[pathname];
    return send(response, 200, content, contentType);
  }

  const route = routes[`${method} ${pathname.replace(/\/\d+$/, "/:id")}`];
  if (!route) return json(response, 404, { error: "Ruta no encontrada." });

  try {
    const id = Number(pathname.match(/\/(\d+)$/)?.[1]);
    const [status, data] = await route({ id, body: await readJson(request) });
    return json(response, status, data);
  } catch (error) {
    return sendError(response, error);
  }
}


// ---------- Respuestas ----------

// Responde con un cuerpo y un Content-Type explícitos.
function send(response, status, body, contentType) {
  response.writeHead(status, { "Content-Type": contentType });
  response.end(body);
}

function json(response, status, data) {
  send(response, status, JSON.stringify(data), "application/json; charset=utf-8");
}

// Convierte el error en una respuesta: 400 si rompe una regla, 503 si MySQL no
// está disponible y 500 en otro caso.
function sendError(response, error) {
  if (error instanceof RuleError) return json(response, 400, { error: error.message });

  // MySQL apagado, credenciales de DATABASE_URL incorrectas o esquema sin
  // aplicar: se avisa sin dar detalles al navegador.
  if (CONNECTION_ERRORS.includes(error.code)) {
    console.error(`No se pudo usar MySQL (${error.code}). Revisa DATABASE_URL y que el esquema esté aplicado (npm run db:crear).`);
    return json(response, 503, { error: "No se pudo conectar con la base de datos." });
  }

  // Los detalles se registran en el servidor, pero no se exponen al usuario.
  console.error(error);
  return json(response, 500, { error: "Error interno del servidor." });
}


// ---------- Entrada ----------

// Lee el cuerpo de la petición como objeto JSON; {} si no lo es o es demasiado largo.
async function readJson(request) {
  let body = "";

  for await (const chunk of request) {
    body += chunk;
    if (body.length > BODY_LIMIT) break;
  }

  try {
    const data = JSON.parse(body || "null");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}
