// Llamadas a la API del servidor. Devuelve el JSON de la respuesta o lanza un
// Error con el mensaje que envió el servidor.
export async function api(url, metodo = "GET", datos) {
  const opciones = datos === undefined
    ? { method: metodo }
    : { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) };

  const response = await fetch(url, opciones);
  const resultado = await response.json().catch(() => ({}));

  if (!response.ok) throw new Error(resultado.error || "No se pudo conectar. Inténtalo de nuevo.");

  return resultado;
}
