// Ayudas para crear y tocar elementos de la página.

export const $ = (id) => document.getElementById(id);


export function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);

  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;

  return elemento;
}


// Botón que no envía formularios; `etiqueta` es su nombre accesible si el texto no basta.
export function boton(clase, texto, alPulsar, etiqueta) {
  const elemento = crear("button", clase, texto);

  elemento.type = "button";
  if (etiqueta) elemento.setAttribute("aria-label", etiqueta);
  elemento.addEventListener("click", alPulsar);

  return elemento;
}


// Punto de color de un grupo.
export function punto(color) {
  const dot = crear("span", `dot ${color || "gris"}`);
  dot.setAttribute("aria-hidden", "true");
  return dot;
}


// Título de un bloque de la lista (Favoritos, Todos los contactos).
export function encabezadoSeccion(texto) {
  const li = crear("li", "seccion");
  li.append(crear("h3", "seccion-titulo", texto));
  return li;
}


// Aviso breve en la parte baja de la pantalla.
let toastTimer;

export function toast(texto) {
  const elemento = $("toast");

  elemento.textContent = texto;
  elemento.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { elemento.hidden = true; }, 3500);
}
