// Formulario "Poner en un grupo" (Historia 5): un contacto entra a un grupo con su rol.
import { api } from "./api.js";
import { conectarDialogo } from "./dialogos.js";
import { toast } from "./dom.js";
import { estado } from "./estado.js";

// Rol sugerido por "Datos demo" según el grupo.
const DEMO_ROLES = {
  Familia: "primo",
  Trabajo: "compañero",
  Amigos: "amigo",
  Vecinos: "vecino",
  "Fútbol": "arquero",
  Universidad: "compañera",
};


// Se abre con el contacto o el grupo ya elegidos: abrirPertenencia({ contactoId }) o ({ grupoId }).
export const abrirPertenencia = conectarDialogo({
  id: "dialogo-pertenencia",

  // Demo: la primera pareja contacto-grupo que aún no existe, empezando por el
  // contacto y el grupo ya elegidos, con un rol que va con el grupo.
  demo(form) {
    // Copia de `lista` con el elemento `id` al frente.
    const primero = (lista, id) => [...lista].sort((a, b) => (b.id === id) - (a.id === id));
    const grupos = primero(estado.grupos, Number(form.grupo_id.value));

    for (const contacto of primero(estado.contactos, Number(form.contacto_id.value))) {
      const grupo = grupos.find((g) => !contacto.grupos.some((suyo) => suyo.id === g.id));
      if (!grupo) continue;

      form.contacto_id.value = contacto.id;
      form.grupo_id.value = grupo.id;
      form.rol.value = DEMO_ROLES[grupo.nombre] ?? "amigo";
      return;
    }

    toast("Todos los contactos ya están en todos los grupos.");
  },

  llenar(form, eleccion) {
    const { contactoId, grupoId } = eleccion ?? {};

    form.contacto_id.replaceChildren(...estado.contactos.map((c) => new Option(c.nombre, c.id)));
    form.grupo_id.replaceChildren(...estado.grupos.map((g) => new Option(g.nombre, g.id)));

    if (contactoId) form.contacto_id.value = contactoId;
    if (grupoId) form.grupo_id.value = grupoId;

    // Con el grupo ya elegido, sugiere un contacto que aún no esté en él.
    if (grupoId && !contactoId) {
      const libre = estado.contactos.find((c) => !c.grupos.some((g) => g.id === grupoId));
      if (libre) form.contacto_id.value = libre.id;
    }

    (contactoId ? form.grupo_id : form.contacto_id).focus();
  },

  async enviar(form) {
    await api("/api/pertenencias", "POST", {
      contacto_id: Number(form.contacto_id.value),
      grupo_id: Number(form.grupo_id.value),
      rol: form.rol.value,
    });

    return `${form.contacto_id.selectedOptions[0].text} ahora está en ${form.grupo_id.selectedOptions[0].text}.`;
  },
});
