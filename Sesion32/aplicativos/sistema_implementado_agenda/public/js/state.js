// Datos de la agenda tal como los devolvió la API. Se vuelven a pedir completos
// tras cada cambio, y entonces se repinta cada pestaña.
import { api } from "./api.js";
import { $, createElement } from "./dom.js";

export const state = { contacts: [], groups: [] };

const renderers = [];


// Registra qué funciones repintan la página cuando llegan datos nuevos.
export function onLoad(...functions) {
  renderers.push(...functions);
}


export async function load() {
  try {
    [state.contacts, state.groups] = await Promise.all([api("/api/contactos"), api("/api/grupos")]);
    for (const render of renderers) render();
  } catch {
    for (const id of ["contactos", "grupos"]) {
      $(id).removeAttribute("aria-busy");
      $(id).replaceChildren(createElement("li", "empty", "No pudimos cargar la agenda. Recarga la página."));
    }
  }
}
