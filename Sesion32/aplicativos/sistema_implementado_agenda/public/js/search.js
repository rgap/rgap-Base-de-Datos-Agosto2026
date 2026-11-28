// Buscador de cada pestaña (Historia 7): filtra la lista ya cargada, sin
// distinguir mayúsculas ni tildes, y resalta lo que coincide.
import { $, createButton, createElement } from "./dom.js";
import { counterText } from "./format.js";


// Para buscar sin distinguir mayúsculas ni tildes: "diaz" encuentra "Díaz".
const normalize = (text) => (text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const matches = (query, ...fields) => fields.some((field) => normalize(field).includes(normalize(query)));


// Parte `value` en trozos de texto y <mark> donde coincide `query`.
// Cada letra normalizada recuerda de qué letra original sale, para cortar el texto original.
export function highlight(value, query) {
  const letters = Array.from(value ?? "");
  const term = normalize(query);
  if (!term) return [letters.join("")];

  let normalized = "";
  const source = [];
  letters.forEach((letter, i) => {
    const n = normalize(letter);
    for (let k = 0; k < n.length; k++) source.push(i);
    normalized += n;
  });

  const nodes = [];
  let from = 0;
  for (let pos = normalized.indexOf(term); pos !== -1; pos = normalized.indexOf(term, pos + term.length)) {
    const start = source[pos];
    const end = source[pos + term.length - 1] + 1;

    if (start > from) nodes.push(letters.slice(from, start).join(""));
    nodes.push(createElement("mark", "", letters.slice(start, end).join("")));
    from = end;
  }
  if (from < letters.length) nodes.push(letters.slice(from).join(""));

  return nodes;
}


// Mensaje de lista sin resultados; si hay búsqueda, ofrece limpiarla.
function noResults(message, input, rerender) {
  const item = createElement("li", "empty", message);

  if (input.value.trim()) {
    item.append(createButton("link-button", "Limpiar búsqueda", () => {
      input.value = "";
      rerender();
      input.focus();
    }));
  }

  return item;
}


// Pinta una pestaña: filtra con su buscador, actualiza el total y el contador,
// y muestra las tarjetas o el mensaje de lista vacía. Los ids del HTML siguen
// el patrón `<id>`, `buscar-<id>`, `total-<id>` y `contador-<id>`.
export function renderList({ id, items, fields, singular, plural, emptyText, rows, rerender }) {
  const list = $(id);
  const input = $(`buscar-${id}`);
  const query = input.value.trim();
  const visible = items.filter((item) => matches(query, ...fields(item)));

  list.removeAttribute("aria-busy");
  $(`total-${id}`).textContent = String(items.length);
  $(`contador-${id}`).textContent = counterText(visible.length, items.length, singular, plural, query);

  if (!items.length) {
    list.replaceChildren(createElement("li", "empty", emptyText));
  } else if (!visible.length) {
    list.replaceChildren(noResults(`Ningún ${singular} coincide con «${query}».`, input, rerender));
  } else {
    list.replaceChildren(...rows(visible, query));
  }
}


// Conecta un buscador: filtra al escribir; Esc vacía el campo (o quita el foco si ya está vacío).
export function connectSearch(input, rerender) {
  input.addEventListener("input", rerender);

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();

    if (input.value) {
      input.value = "";
      rerender();
    } else {
      input.blur();
    }
  });
}
