// Ayudas de la página: textos, avisos, buscadores y diálogos.
import { load } from "./data.js";

export const $ = (id) => document.getElementById(id);


// ---------- Textos ----------

// Escapa un texto para ponerlo dentro de HTML sin que se interprete como etiquetas.
export const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

// "1 grupo", "3 grupos".
export const countLabel = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`);

// "2 ene. 2025" a partir de "2025-01-02".
const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatDate = (iso) => dateFormat.format(new Date(`${iso}T00:00:00Z`));

// Iniciales para el avatar: primera letra de las dos primeras palabras.
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

// Punto de color de un grupo.
export const colorDot = (color) => `<span class="dot ${escapeHtml(color || "gris")}" aria-hidden="true"></span>`;


// ---------- Aviso breve en la parte baja de la pantalla ----------

let toastTimer;

export function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3500);
}


// ---------- Buscadores (Historia 7) ----------

// Para buscar sin distinguir mayúsculas ni tildes: "diaz" encuentra "Díaz".
const normalize = (text) => (text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export const matches = (query, ...fields) => fields.some((field) => normalize(field).includes(normalize(query)));

// Devuelve `value` como HTML, con <mark> donde coincide `query`.
// Cada letra normalizada recuerda de qué letra original sale, para cortar el texto original.
export function highlight(value, query) {
  const letters = Array.from(value ?? "");
  const term = normalize(query);
  if (!term) return escapeHtml(value);

  let normalized = "";
  const source = [];
  letters.forEach((letter, i) => {
    const n = normalize(letter);
    for (let k = 0; k < n.length; k++) source.push(i);
    normalized += n;
  });

  let html = "";
  let from = 0;
  for (let pos = normalized.indexOf(term); pos !== -1; pos = normalized.indexOf(term, pos + term.length)) {
    const start = source[pos];
    const end = source[pos + term.length - 1] + 1;

    html += escapeHtml(letters.slice(from, start).join(""));
    html += `<mark>${escapeHtml(letters.slice(start, end).join(""))}</mark>`;
    from = end;
  }

  return html + escapeHtml(letters.slice(from).join(""));
}

// Pinta una pestaña: el total, el contador ("2 de 3 contactos" mientras hay
// búsqueda) y la lista, o un mensaje si está vacía o nada coincide.
// Los ids del HTML siguen el patrón `<id>`, `total-<id>` y `contador-<id>`.
export function showList({ id, total, visible, query, singular, plural, emptyText, html }) {
  const list = $(id);
  const word = total === 1 ? singular : plural;

  list.removeAttribute("aria-busy");
  $(`total-${id}`).textContent = total;
  $(`contador-${id}`).textContent = query ? `${visible} de ${total} ${word}` : `${total} ${word}`;

  if (!total) {
    list.innerHTML = `<li class="empty">${emptyText}</li>`;
  } else if (!visible) {
    list.innerHTML = `
      <li class="empty">Ningún ${singular} coincide con «${escapeHtml(query)}».<button class="link-button" type="button" data-action="limpiar">Limpiar búsqueda</button></li>`;
  } else {
    list.innerHTML = html;
  }
}

// Conecta un buscador con su lista: filtra al escribir; Esc vacía el campo (o
// quita el foco si ya está vacío); «Limpiar búsqueda» lo vacía.
export function connectSearch(input, list, render) {
  const clear = () => {
    input.value = "";
    render();
  };

  input.addEventListener("input", render);

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (input.value) clear();
    else input.blur();
  });

  list.addEventListener("click", (event) => {
    if (!event.target.closest("[data-action=limpiar]")) return;
    clear();
    input.focus();
  });
}


// ---------- Diálogos ----------

// Pregunta antes de eliminar; resuelve true solo si se pulsa "Eliminar".
export function confirmDelete(title, detail) {
  const dialog = $("dialogo-confirmar");

  $("confirmar-titulo").textContent = title;
  $("confirmar-detalle").textContent = detail;
  dialog.returnValue = "";
  dialog.showModal();

  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "si"), { once: true });
  });
}

// Conecta los botones del formulario del diálogo `id` y devuelve el formulario:
//   - demo(): rellena un ejemplo («Datos demo»).
//   - save(): guarda y devuelve el aviso que se mostrará.
//   - remove(): elimina y devuelve el aviso, o null si no se confirmó.
// Si save o remove fallan, el mensaje del error se muestra en el formulario.
export function connectForm(id, { demo, save, remove }) {
  const dialog = $(id);
  const form = dialog.querySelector("form");
  const error = form.querySelector(".notice");
  const saveButton = form.querySelector("button[type=submit]");

  // Hace la acción; si sale bien, cierra el diálogo, avisa y recarga la agenda.
  async function run(action) {
    error.hidden = true;

    try {
      const message = await action();
      if (!message) return;

      dialog.close();
      toast(message);
      await load();
    } catch (e) {
      error.textContent = e.message;
      error.hidden = false;
    }
  }

  form.querySelector("button[value=cancelar]").addEventListener("click", () => dialog.close());

  form.querySelector(".demo").addEventListener("click", () => {
    error.hidden = true;
    demo();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    saveButton.disabled = true;
    await run(save);
    saveButton.disabled = false;
  });

  form.querySelector(".eliminar")?.addEventListener("click", () => run(remove));

  // Un clic en el fondo oscuro cierra el diálogo.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  return form;
}

// Abre el diálogo del formulario, vacío y sin errores. Con `titles`, lo pone en
// modo alta (record = null) o edición: cambia el título y el botón Guardar, y
// muestra «Datos demo» solo al dar de alta y «Eliminar» solo al editar.
export function openForm(form, record = null, { titles, buttons } = {}) {
  form.reset();
  form.querySelector(".notice").hidden = true;

  if (titles) {
    const mode = record ? "edit" : "create";
    form.querySelector("h2").textContent = titles[mode];
    if (buttons) form.querySelector("button[type=submit]").textContent = buttons[mode];
    form.querySelector(".demo").hidden = Boolean(record);
    form.querySelector(".sheet-danger").hidden = !record;
  }

  form.closest("dialog").showModal();
}
