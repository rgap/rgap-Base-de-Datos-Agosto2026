// Formulario "Poner en un grupo" (Historia 5): un contacto entra a un grupo con su rol.
import { api } from "./api.js";
import { connectFormDialog } from "./dialogs.js";
import { toast } from "./dom.js";
import { state } from "./state.js";

// Rol sugerido por "Datos demo" según el grupo.
const DEMO_ROLES = {
  Familia: "primo",
  Trabajo: "compañero",
  Amigos: "amigo",
  Vecinos: "vecino",
  "Fútbol": "arquero",
  Universidad: "compañera",
};


// Se abre con el contacto o el grupo ya elegidos: openMembershipForm({ contactId }) o ({ groupId }).
export const openMembershipForm = connectFormDialog({
  id: "dialogo-pertenencia",

  // Demo: la primera pareja contacto-grupo que aún no existe, empezando por el
  // contacto y el grupo ya elegidos, con un rol que va con el grupo.
  demo(form) {
    // Copia de `list` con el elemento `id` al frente.
    const firstOf = (list, id) => [...list].sort((a, b) => (b.id === id) - (a.id === id));
    const groups = firstOf(state.groups, Number(form.grupo_id.value));

    for (const contact of firstOf(state.contacts, Number(form.contacto_id.value))) {
      const group = groups.find((g) => !contact.grupos.some((own) => own.id === g.id));
      if (!group) continue;

      form.contacto_id.value = contact.id;
      form.grupo_id.value = group.id;
      form.rol.value = DEMO_ROLES[group.nombre] ?? "amigo";
      return;
    }

    toast("Todos los contactos ya están en todos los grupos.");
  },

  fill(form, selection) {
    const { contactId, groupId } = selection ?? {};

    form.contacto_id.replaceChildren(...state.contacts.map((c) => new Option(c.nombre, c.id)));
    form.grupo_id.replaceChildren(...state.groups.map((g) => new Option(g.nombre, g.id)));

    if (contactId) form.contacto_id.value = contactId;
    if (groupId) form.grupo_id.value = groupId;

    // Con el grupo ya elegido, sugiere un contacto que aún no esté en él.
    if (groupId && !contactId) {
      const available = state.contacts.find((c) => !c.grupos.some((g) => g.id === groupId));
      if (available) form.contacto_id.value = available.id;
    }

    (contactId ? form.grupo_id : form.contacto_id).focus();
  },

  async submit(form) {
    await api("/api/pertenencias", "POST", {
      contacto_id: Number(form.contacto_id.value),
      grupo_id: Number(form.grupo_id.value),
      rol: form.rol.value,
    });

    return `${form.contacto_id.selectedOptions[0].text} ahora está en ${form.grupo_id.selectedOptions[0].text}.`;
  },
});
