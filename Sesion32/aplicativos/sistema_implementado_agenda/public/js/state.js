// Datos de la agenda tal como los devolvió la API. Se vuelven a pedir completos
// tras cada cambio, y entonces se repinta cada pestaña.
import { api } from "./api.js";
import { $, crear } from "./dom.js";

export const estado = { contactos: [], grupos: [] };

const repintores = [];


// Registra qué funciones repintan la página cuando llegan datos nuevos.
export function alCargar(...funciones) {
  repintores.push(...funciones);
}


export async function cargar() {
  try {
    [estado.contactos, estado.grupos] = await Promise.all([api("/api/contactos"), api("/api/grupos")]);
    for (const repintar of repintores) repintar();
  } catch {
    for (const id of ["contactos", "grupos"]) {
      $(id).removeAttribute("aria-busy");
      $(id).replaceChildren(crear("li", "empty", "No pudimos cargar la agenda. Recarga la página."));
    }
  }
}
