// Archivos de la interfaz (carpeta public/). Son estáticos, así que se leen una
// sola vez al iniciar el proceso; solo se sirve lo que está en esta lista.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

// "/ruta" → [contenido, Content-Type]. La página principal se sirve en "/".
export const staticFiles = {};

for (const fileName of readdirSync(publicDir, { recursive: true })) {
  const contentType = CONTENT_TYPES[extname(fileName)];
  if (!contentType) continue;

  const urlPath = fileName === "index.html" ? "/" : `/${fileName.split(sep).join("/")}`;
  staticFiles[urlPath] = [readFileSync(join(publicDir, fileName)), contentType];
}
