// Llamadas a la API. Cada función devuelve el JSON de la respuesta, o lanza un
// Error con el mensaje que envió el servidor.

async function request(url, method = "GET", data) {
  const options = { method };
  if (data !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(data);
  }

  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));

  if (!response.ok) throw new Error(result.error || "No se pudo conectar. Inténtalo de nuevo.");

  return result;
}

// Contactos
export const listContacts = () => request("/api/contactos");
export const createContact = (data) => request("/api/contactos", "POST", data);
export const updateContact = (id, data) => request(`/api/contactos/${id}`, "PUT", data);
export const setFavorite = (id, isFavorite) => request(`/api/contactos/${id}`, "PATCH", { es_favorito: isFavorite });
export const deleteContact = (id) => request(`/api/contactos/${id}`, "DELETE");

// Grupos
export const listGroups = () => request("/api/grupos");
export const createGroup = (data) => request("/api/grupos", "POST", data);
export const updateGroup = (id, data) => request(`/api/grupos/${id}`, "PUT", data);
export const deleteGroup = (id) => request(`/api/grupos/${id}`, "DELETE");

// Pertenencias
export const createMembership = (data) => request("/api/pertenencias", "POST", data);

// Reiniciar los datos (utilidad de demostración)
export const resetData = () => request("/api/reset", "POST");
