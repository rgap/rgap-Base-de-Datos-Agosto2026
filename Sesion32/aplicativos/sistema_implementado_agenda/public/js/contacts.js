// Pestaña Contactos (Historias 1, 2, 3 y 6): tarjetas, favorito y formulario
// de alta, edición y eliminación.
import { api } from "./api.js";
import { connectFormDialog } from "./dialogs.js";
import { colorDot, createButton, createElement, sectionHeading, toast } from "./dom.js";
import { countLabel, formatDate, initials } from "./format.js";
import { openMembershipForm } from "./memberships.js";
import { highlight, renderList } from "./search.js";
import { load, state } from "./state.js";
import { showTab } from "./tabs.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_CONTACTS = [
  { nombre: "Rosa Medina", telefono: "955112233", correo: "rosa@correo.pe", es_favorito: true },
  { nombre: "Jorge Salas", telefono: "944556677", correo: "" },
  { nombre: "Mariela Ríos", telefono: "", correo: "mariela@correo.pe" },
  { nombre: "Diego Vargas", telefono: "966778899", correo: "diego@correo.pe" },
];


// ---------- Tarjetas ----------

// Un dato del contacto: teléfono o correo, con la búsqueda resaltada.
function contactDetail(icon, value, emptyText, query) {
  if (!value) return createElement("span", "", emptyText);

  const span = createElement("span");
  span.append(`${icon} `, ...highlight(value, query));
  return span;
}

// Los grupos del contacto como chips (con su rol), más el chip "+ Grupo".
function groupChips(contact) {
  const chips = createElement("ul", "chips");
  chips.setAttribute("aria-label", `Grupos de ${contact.nombre}`);

  chips.append(...contact.grupos.map((group) => {
    const chip = createElement("li", "chip");
    chip.append(colorDot(group.color), group.nombre);
    if (group.rol) chip.append(createElement("em", "", group.rol));
    return chip;
  }));

  const addItem = createElement("li");
  addItem.append(createButton("chip chip-add", "+ Grupo",
    () => openMembershipForm({ contactId: contact.id }), `Poner a ${contact.nombre} en un grupo`));
  chips.append(addItem);

  return chips;
}

// Una tarjeta de contacto, en una fila: avatar | nombre y datos | grupos | acciones.
function contactCard(contact, query) {
  const avatar = createElement("span", `avatar tono-${contact.id % 5}`, initials(contact.nombre));
  avatar.setAttribute("aria-hidden", "true");

  const name = createElement("strong", "contact-name");
  name.replaceChildren(...highlight(contact.nombre, query));

  const details = createElement("p", "contact-data");
  details.append(
    contactDetail("☎", contact.telefono, "Sin teléfono", query),
    contactDetail("✉", contact.correo, "Sin correo", query),
    createElement("span", "", `Desde ${formatDate(contact.fecha_registro)}`),
  );

  const body = createElement("div", "contact-body");
  body.append(name, details);

  const editButton = createButton("link-button", "Editar", () => openContactForm(contact), `Editar a ${contact.nombre}`);
  const star = createButton("star", "★", () => toggleFavorite(contact, star),
    `${contact.nombre}: ${contact.es_favorito ? "quitar de favoritos" : "marcar como favorito"}`);
  star.setAttribute("aria-pressed", String(contact.es_favorito));

  const actions = createElement("div", "contact-actions");
  actions.append(editButton, star);

  const card = createElement("li", "card contact");
  card.append(avatar, body, groupChips(contact), actions);
  return card;
}

// Favoritos primero; si hay favoritos, cada bloque lleva su título.
function contactRows(visible, query) {
  const favorites = visible.filter((c) => c.es_favorito);
  const others = visible.filter((c) => !c.es_favorito);
  const rows = [];

  if (favorites.length) rows.push(sectionHeading("Favoritos"));
  rows.push(...favorites.map((c) => contactCard(c, query)));

  if (favorites.length && others.length) rows.push(sectionHeading("Todos los contactos"));
  rows.push(...others.map((c) => contactCard(c, query)));

  return rows;
}


// ---------- Lista ----------

// Búsqueda por nombre, teléfono o correo.
export function renderContacts() {
  renderList({
    id: "contactos",
    items: state.contacts,
    fields: (c) => [c.nombre, c.telefono, c.correo],
    singular: "contacto",
    plural: "contactos",
    emptyText: "Todavía no hay contactos. Crea el primero con «Nuevo contacto».",
    rows: contactRows,
    rerender: renderContacts,
  });
}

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

export const openContactForm = connectFormDialog({
  id: "dialogo-contacto",
  titles: { create: "Nuevo contacto", edit: "Editar contacto" },

  demo(form) {
    const used = new Set(state.contacts.flatMap((c) => [c.nombre, c.correo]));
    const example = DEMO_CONTACTS.find((e) => !used.has(e.nombre) && !used.has(e.correo)) ?? DEMO_CONTACTS.at(-1);

    form.nombre.value = example.nombre;
    form.telefono.value = example.telefono;
    form.correo.value = example.correo;
    form.es_favorito.checked = Boolean(example.es_favorito);
  },

  fill(form, contact) {
    if (!contact) return;

    form.nombre.value = contact.nombre;
    form.telefono.value = contact.telefono ?? "";
    form.correo.value = contact.correo ?? "";
    form.es_favorito.checked = contact.es_favorito;
  },

  async submit(form, contact) {
    const data = {
      nombre: form.nombre.value,
      telefono: form.telefono.value,
      correo: form.correo.value,
      es_favorito: form.es_favorito.checked,
    };

    if (contact) {
      const updated = await api(`/api/contactos/${contact.id}`, "PUT", data);
      return `Se guardaron los cambios de ${updated.nombre}.`;
    }

    const created = await api("/api/contactos", "POST", data);
    showTab("#contactos");
    return `${created.nombre} quedó guardado en la agenda.`;
  },

  deletion: (contact) => ({
    url: `/api/contactos/${contact.id}`,
    title: `¿Eliminar a ${contact.nombre}?`,
    detail: contact.grupos.length
      ? `También saldrá de ${countLabel(contact.grupos.length, "grupo", "grupos")}. No se puede deshacer.`
      : "No se puede deshacer.",
    message: `${contact.nombre} se eliminó de la agenda.`,
  }),
});
