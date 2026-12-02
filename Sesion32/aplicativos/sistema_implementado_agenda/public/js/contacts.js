// Pestaña Contactos (Historias 1, 2, 5 y 7): tarjetas, favorito y formulario de
// alta, edición y eliminación.
import { api, load, state } from "./data.js";
import { openMembershipForm } from "./memberships.js";
import {
  $, colorDot, confirmDelete, connectForm, connectSearch, countLabel, escapeHtml, formatDate, highlight,
  initials, matches, openForm, showList, toast,
} from "./ui.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_CONTACTS = [
  { nombre: "Rosa Medina", telefono: "955112233", correo: "rosa@correo.pe", es_favorito: true },
  { nombre: "Jorge Salas", telefono: "944556677", correo: "" },
  { nombre: "Mariela Ríos", telefono: "", correo: "mariela@correo.pe" },
  { nombre: "Diego Vargas", telefono: "966778899", correo: "diego@correo.pe" },
];

const list = $("contactos");
const search = $("buscar-contactos");


// ---------- Lista ----------

// Pinta la pestaña; el buscador filtra por nombre, teléfono o correo.
// Favoritos primero; si hay favoritos, cada bloque lleva su título.
export function renderContacts() {
  const query = search.value.trim();
  const visible = state.contacts.filter((c) => matches(query, c.nombre, c.telefono, c.correo));
  const favorites = visible.filter((c) => c.es_favorito);
  const others = visible.filter((c) => !c.es_favorito);

  let html = "";
  if (favorites.length) html += sectionHeading("Favoritos");
  html += favorites.map((c) => contactCard(c, query)).join("");
  if (favorites.length && others.length) html += sectionHeading("Todos los contactos");
  html += others.map((c) => contactCard(c, query)).join("");

  showList({
    id: "contactos",
    total: state.contacts.length,
    visible: visible.length,
    query,
    singular: "contacto",
    plural: "contactos",
    emptyText: "Todavía no hay contactos. Crea el primero con «Nuevo contacto».",
    html,
  });
}

const sectionHeading = (text) => `<li class="seccion"><h3 class="seccion-titulo">${text}</h3></li>`;

// Una tarjeta de contacto, en una fila: avatar | nombre y datos | grupos | acciones.
function contactCard(contact, query) {
  const name = escapeHtml(contact.nombre);

  const groups = contact.grupos.map((group) => `
    <li class="chip">${colorDot(group.color)}${escapeHtml(group.nombre)}${group.rol ? `<em>${escapeHtml(group.rol)}</em>` : ""}</li>`).join("");

  return `
    <li class="card contact" data-id="${contact.id}">
      <span class="avatar tono-${contact.id % 5}" aria-hidden="true">${escapeHtml(initials(contact.nombre))}</span>
      <div class="contact-body">
        <strong class="contact-name">${highlight(contact.nombre, query)}</strong>
        <p class="contact-data">
          <span>${contact.telefono ? `☎ ${highlight(contact.telefono, query)}` : "Sin teléfono"}</span>
          <span>${contact.correo ? `✉ ${highlight(contact.correo, query)}` : "Sin correo"}</span>
          <span>Desde ${formatDate(contact.fecha_registro)}</span>
        </p>
      </div>
      <ul class="chips" aria-label="Grupos de ${name}">
        ${groups}
        <li><button class="chip chip-add" type="button" data-action="grupo" aria-label="Poner a ${name} en un grupo">+ Grupo</button></li>
      </ul>
      <div class="contact-actions">
        <button class="link-button" type="button" data-action="editar" aria-label="Editar a ${name}">Editar</button>
        <button class="star" type="button" data-action="favorito" aria-pressed="${contact.es_favorito}"
          aria-label="${name}: ${contact.es_favorito ? "quitar de favoritos" : "marcar como favorito"}">★</button>
      </div>
    </li>`;
}

// Botones de cada tarjeta: Editar, + Grupo y la estrella de favorito.
list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  const card = button?.closest(".card");
  if (!card) return;

  const contact = state.contacts.find((c) => c.id === Number(card.dataset.id));
  const action = button.dataset.action;

  if (action === "editar") openContactForm(contact);
  if (action === "grupo") openMembershipForm({ contactId: contact.id });
  if (action === "favorito") toggleFavorite(contact, button);
});

connectSearch(search, list, renderContacts);

async function toggleFavorite(contact, star) {
  star.disabled = true;

  try {
    await api(`/api/contactos/${contact.id}`, "PATCH", { es_favorito: !contact.es_favorito });
    await load();
  } catch (error) {
    toast(error.message);
    star.disabled = false;
  }
}


// ---------- Formulario ----------

let editing = null; // contacto que se edita; null al registrar uno nuevo

const form = connectForm("dialogo-contacto", { demo, save, remove });

// Sin contacto, el formulario registra uno nuevo; con contacto, muestra sus datos.
export function openContactForm(contact = null) {
  editing = contact;
  openForm(form, contact, { titles: { create: "Nuevo contacto", edit: "Editar contacto" } });

  if (!contact) return;
  form.nombre.value = contact.nombre;
  form.telefono.value = contact.telefono ?? "";
  form.correo.value = contact.correo ?? "";
  form.es_favorito.checked = contact.es_favorito;
}

function demo() {
  const used = new Set(state.contacts.flatMap((c) => [c.nombre, c.correo]));
  const example = DEMO_CONTACTS.find((e) => !used.has(e.nombre) && !used.has(e.correo)) ?? DEMO_CONTACTS.at(-1);

  form.nombre.value = example.nombre;
  form.telefono.value = example.telefono;
  form.correo.value = example.correo;
  form.es_favorito.checked = Boolean(example.es_favorito);
}

async function save() {
  const data = {
    nombre: form.nombre.value,
    telefono: form.telefono.value,
    correo: form.correo.value,
    es_favorito: form.es_favorito.checked,
  };

  if (editing) {
    const updated = await api(`/api/contactos/${editing.id}`, "PUT", data);
    return `Se guardaron los cambios de ${updated.nombre}.`;
  }

  const created = await api("/api/contactos", "POST", data);
  return `${created.nombre} quedó guardado en la agenda.`;
}

async function remove() {
  const contact = editing;
  const detail = contact.grupos.length
    ? `También saldrá de ${countLabel(contact.grupos.length, "grupo", "grupos")}. No se puede deshacer.`
    : "No se puede deshacer.";

  if (!(await confirmDelete(`¿Eliminar a ${contact.nombre}?`, detail))) return null;

  await api(`/api/contactos/${contact.id}`, "DELETE");
  return `${contact.nombre} se eliminó de la agenda.`;
}
