// Ayudas para crear y tocar elementos de la página.

export const $ = (id) => document.getElementById(id);


export function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}


// Botón que no envía formularios; `label` es su nombre accesible si el texto no basta.
export function createButton(className, text, onClick, label) {
  const button = createElement("button", className, text);

  button.type = "button";
  if (label) button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);

  return button;
}


// Punto de color de un grupo.
export function colorDot(color) {
  const dot = createElement("span", `dot ${color || "gris"}`);
  dot.setAttribute("aria-hidden", "true");
  return dot;
}


// Título de un bloque de la lista (Favoritos, Todos los contactos).
export function sectionHeading(text) {
  const item = createElement("li", "seccion");
  item.append(createElement("h3", "seccion-titulo", text));
  return item;
}


// Aviso breve en la parte baja de la pantalla.
let toastTimer;

export function toast(text) {
  const element = $("toast");

  element.textContent = text;
  element.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.hidden = true; }, 3500);
}
