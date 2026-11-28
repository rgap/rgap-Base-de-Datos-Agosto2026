// Llamadas a la API del servidor. Devuelve el JSON de la respuesta o lanza un
// Error con el mensaje que envió el servidor.
export async function api(url, method = "GET", data) {
  const options = data === undefined
    ? { method }
    : { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };

  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));

  if (!response.ok) throw new Error(result.error || "No se pudo conectar. Inténtalo de nuevo.");

  return result;
}
