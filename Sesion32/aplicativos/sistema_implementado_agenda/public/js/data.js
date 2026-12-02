// Datos de la agenda: llamadas a la API y lo último que devolvió. Tras cada
// cambio se vuelven a pedir completos y se repinta la página.

export const state = { contacts: [], groups: [] };

// Funciones que repintan la página cuando llegan datos nuevos (las registra main.js).
const renderers = [];

export function onLoad(...functions) {
  renderers.push(...functions);
}


// Llama a la API. Devuelve el JSON de la respuesta, o lanza un Error con el
// mensaje que envió el servidor.
export async function api(url, method = "GET", data) {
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


// Pide los contactos y los grupos, y repinta la página.
export async function load() {
  try {
    [state.contacts, state.groups] = await Promise.all([api("/api/contactos"), api("/api/grupos")]);
    for (const render of renderers) render();
  } catch {
    for (const id of ["contactos", "grupos"]) {
      const list = document.getElementById(id);
      list.removeAttribute("aria-busy");
      list.innerHTML = '<li class="empty">No pudimos cargar la agenda. Recarga la página.</li>';
    }
  }
}
