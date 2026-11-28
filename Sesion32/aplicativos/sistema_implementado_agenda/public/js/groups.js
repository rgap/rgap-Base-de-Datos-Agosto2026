// Pestaña Grupos (Historias 4 y 6): tarjetas con sus miembros y formulario de
// alta, edición y eliminación.
import { api } from "./api.js";
import { connectFormDialog } from "./dialogs.js";
import { colorDot, createButton, createElement } from "./dom.js";
import { countLabel } from "./format.js";
import { openMembershipForm } from "./memberships.js";
import { highlight, renderList } from "./search.js";
import { state } from "./state.js";
import { showTab } from "./tabs.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_GROUPS = [
  { nombre: "Vecinos", color: "verde", descripcion: "Los del edificio." },
  { nombre: "Fútbol", color: "azul", descripcion: "La pichanga de los sábados." },
  { nombre: "Universidad", color: "gris", descripcion: "" },
  { nombre: "Viaje a Cusco", color: "rojo", descripcion: "Los que van en julio." },
];


// ---------- Tarjetas ----------

// Quién está en el grupo, con su rol: el otro lado de la relación N:M.
function memberList(groupId) {
  const members = state.contacts.flatMap((contact) => contact.grupos
    .filter((group) => group.id === groupId)
    .map((group) => ({ nombre: contact.nombre, rol: group.rol })));

  const list = createElement("ul", "members");

  if (!members.length) {
    list.append(createElement("li", "members-empty", "Nadie todavía."));
    return list;
  }

  list.append(...members.map((member) => {
    const item = createElement("li", "", member.nombre);
    if (member.rol) item.append(createElement("em", "", member.rol));
    return item;
  }));
  return list;
}

// Una tarjeta de grupo: nombre y total, descripción, miembros y acciones.
function groupCard(group, query) {
  const card = createElement("li", `card group borde-${group.color || "gris"}`);

  const name = createElement("strong");
  name.replaceChildren(...highlight(group.nombre, query));

  const header = createElement("div", "group-head");
  header.append(colorDot(group.color), name, createElement("span", "count", countLabel(group.contactos, "contacto", "contactos")));
  card.append(header);

  if (group.descripcion) {
    const description = createElement("p", "group-desc");
    description.replaceChildren(...highlight(group.descripcion, query));
    card.append(description);
  }

  const actions = createElement("div", "group-actions");
  actions.append(
    createButton("link-button", "+ Agregar contacto", () => openMembershipForm({ groupId: group.id })),
    createButton("link-button", "Editar", () => openGroupForm(group), `Editar el grupo ${group.nombre}`),
  );

  card.append(memberList(group.id), actions);
  return card;
}


// ---------- Lista ----------

// Búsqueda por nombre o descripción.
export function renderGroups() {
  renderList({
    id: "grupos",
    items: state.groups,
    fields: (g) => [g.nombre, g.descripcion],
    singular: "grupo",
    plural: "grupos",
    emptyText: "Todavía no hay grupos. Crea el primero con «Nuevo grupo».",
    rows: (visible, query) => visible.map((g) => groupCard(g, query)),
    rerender: renderGroups,
  });
}


// ---------- Formulario ----------

// Aviso de qué pasa con los contactos al eliminar un grupo.
function deleteGroupDetail(total) {
  if (total === 0) return "No se puede deshacer.";
  if (total === 1) return "1 contacto saldrá del grupo, pero seguirá en la agenda. No se puede deshacer.";
  return `${total} contactos saldrán del grupo, pero seguirán en la agenda. No se puede deshacer.`;
}

export const openGroupForm = connectFormDialog({
  id: "dialogo-grupo",
  titles: { create: "Nuevo grupo", edit: "Editar grupo" },
  buttons: { create: "Crear grupo", edit: "Guardar" },

  demo(form) {
    const used = new Set(state.groups.map((g) => g.nombre));
    const example = DEMO_GROUPS.find((e) => !used.has(e.nombre)) ?? DEMO_GROUPS.at(-1);

    form.nombre.value = example.nombre;
    form.color.value = example.color;
    form.descripcion.value = example.descripcion;
  },

  fill(form, group) {
    if (!group) return;

    form.nombre.value = group.nombre;
    form.descripcion.value = group.descripcion ?? "";
    form.color.value = group.color || "gris";
  },

  async submit(form, group) {
    const data = {
      nombre: form.nombre.value,
      descripcion: form.descripcion.value,
      color: form.color.value,
    };

    if (group) {
      const updated = await api(`/api/grupos/${group.id}`, "PUT", data);
      return `Se guardaron los cambios del grupo «${updated.nombre}».`;
    }

    const created = await api("/api/grupos", "POST", data);
    showTab("#grupos");
    return `Grupo «${created.nombre}» creado.`;
  },

  deletion: (group) => ({
    url: `/api/grupos/${group.id}`,
    title: `¿Eliminar el grupo «${group.nombre}»?`,
    detail: deleteGroupDetail(group.contactos),
    message: `Grupo «${group.nombre}» eliminado.`,
  }),
});
