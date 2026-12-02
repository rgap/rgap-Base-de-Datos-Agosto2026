// Pestaña Grupos (Historias 3, 6 y 7): tarjetas con sus miembros y formulario de
// alta, edición y eliminación.
import { api, state } from "./data.js";
import { openMembershipForm } from "./memberships.js";
import {
  $, colorDot, confirmDelete, connectForm, connectSearch, countLabel, escapeHtml, highlight, matches, openForm,
  showList,
} from "./ui.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_GROUPS = [
  { nombre: "Vecinos", color: "verde", descripcion: "Los del edificio." },
  { nombre: "Fútbol", color: "azul", descripcion: "La pichanga de los sábados." },
  { nombre: "Universidad", color: "gris", descripcion: "" },
  { nombre: "Viaje a Cusco", color: "rojo", descripcion: "Los que van en julio." },
];

const list = $("grupos");
const search = $("buscar-grupos");


// ---------- Lista ----------

// Pinta la pestaña; el buscador filtra por nombre o descripción.
export function renderGroups() {
  const query = search.value.trim();
  const visible = state.groups.filter((g) => matches(query, g.nombre, g.descripcion));

  showList({
    id: "grupos",
    total: state.groups.length,
    visible: visible.length,
    query,
    singular: "grupo",
    plural: "grupos",
    emptyText: "Todavía no hay grupos. Crea el primero con «Nuevo grupo».",
    html: visible.map((g) => groupCard(g, query)).join(""),
  });
}

// Una tarjeta de grupo: nombre y total, descripción, miembros y acciones.
function groupCard(group, query) {
  return `
    <li class="card group borde-${escapeHtml(group.color || "gris")}" data-id="${group.id}">
      <div class="group-head">
        ${colorDot(group.color)}
        <strong>${highlight(group.nombre, query)}</strong>
        <span class="count">${countLabel(group.contactos, "contacto", "contactos")}</span>
      </div>
      ${group.descripcion ? `<p class="group-desc">${highlight(group.descripcion, query)}</p>` : ""}
      <ul class="members">${memberItems(group.id)}</ul>
      <div class="group-actions">
        <button class="link-button" type="button" data-action="agregar">+ Agregar contacto</button>
        <button class="link-button" type="button" data-action="editar" aria-label="Editar el grupo ${escapeHtml(group.nombre)}">Editar</button>
      </div>
    </li>`;
}

// Quién está en el grupo, con su rol: el otro lado de la relación N:M.
function memberItems(groupId) {
  let html = "";

  for (const contact of state.contacts) {
    const membership = contact.grupos.find((group) => group.id === groupId);
    if (!membership) continue;
    html += `<li>${escapeHtml(contact.nombre)}${membership.rol ? `<em>${escapeHtml(membership.rol)}</em>` : ""}</li>`;
  }

  return html || '<li class="members-empty">Nadie todavía.</li>';
}

// Botones de cada tarjeta: + Agregar contacto y Editar.
list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  const card = button?.closest(".card");
  if (!card) return;

  const group = state.groups.find((g) => g.id === Number(card.dataset.id));

  if (button.dataset.action === "agregar") openMembershipForm({ groupId: group.id });
  if (button.dataset.action === "editar") openGroupForm(group);
});

connectSearch(search, list, renderGroups);


// ---------- Formulario ----------

let editing = null; // grupo que se edita; null al crear uno nuevo

const form = connectForm("dialogo-grupo", { demo, save, remove });

// Sin grupo, el formulario crea uno nuevo; con grupo, muestra sus datos.
export function openGroupForm(group = null) {
  editing = group;
  openForm(form, group, {
    titles: { create: "Nuevo grupo", edit: "Editar grupo" },
    buttons: { create: "Crear grupo", edit: "Guardar" },
  });

  if (!group) return;
  form.nombre.value = group.nombre;
  form.descripcion.value = group.descripcion ?? "";
  form.color.value = group.color || "gris";
}

function demo() {
  const used = new Set(state.groups.map((g) => g.nombre));
  const example = DEMO_GROUPS.find((e) => !used.has(e.nombre)) ?? DEMO_GROUPS.at(-1);

  form.nombre.value = example.nombre;
  form.color.value = example.color;
  form.descripcion.value = example.descripcion;
}

async function save() {
  const data = {
    nombre: form.nombre.value,
    descripcion: form.descripcion.value,
    color: form.color.value,
  };

  if (editing) {
    const updated = await api(`/api/grupos/${editing.id}`, "PUT", data);
    return `Se guardaron los cambios del grupo «${updated.nombre}».`;
  }

  const created = await api("/api/grupos", "POST", data);
  return `Grupo «${created.nombre}» creado.`;
}

async function remove() {
  const group = editing;
  const total = group.contactos;
  let detail = "No se puede deshacer.";
  if (total === 1) detail = "1 contacto saldrá del grupo, pero seguirá en la agenda. No se puede deshacer.";
  if (total > 1) detail = `${total} contactos saldrán del grupo, pero seguirán en la agenda. No se puede deshacer.`;

  if (!(await confirmDelete(`¿Eliminar el grupo «${group.nombre}»?`, detail))) return null;

  await api(`/api/grupos/${group.id}`, "DELETE");
  return `Grupo «${group.nombre}» eliminado.`;
}
