// Pestaña Grupos (Historias 4 y 6): tarjetas con sus miembros y formulario de
// alta, edición y eliminación.
import { api } from "./api.js";
import { pintarLista, resaltar } from "./busqueda.js";
import { conectarDialogo } from "./dialogos.js";
import { boton, crear, punto } from "./dom.js";
import { estado } from "./estado.js";
import { mostrarPestaña } from "./pestanas.js";
import { abrirPertenencia } from "./pertenencias.js";
import { cuantos } from "./texto.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_GRUPOS = [
  { nombre: "Vecinos", color: "verde", descripcion: "Los del edificio." },
  { nombre: "Fútbol", color: "azul", descripcion: "La pichanga de los sábados." },
  { nombre: "Universidad", color: "gris", descripcion: "" },
  { nombre: "Viaje a Cusco", color: "rojo", descripcion: "Los que van en julio." },
];


// ---------- Tarjetas ----------

// Quién está en el grupo, con su rol: el otro lado de la relación N:M.
function listaDeMiembros(grupoId) {
  const miembros = estado.contactos.flatMap((c) => c.grupos
    .filter((g) => g.id === grupoId)
    .map((g) => ({ nombre: c.nombre, rol: g.rol })));

  const ul = crear("ul", "members");

  if (!miembros.length) {
    ul.append(crear("li", "members-empty", "Nadie todavía."));
    return ul;
  }

  ul.append(...miembros.map((m) => {
    const li = crear("li", "", m.nombre);
    if (m.rol) li.append(crear("em", "", m.rol));
    return li;
  }));
  return ul;
}

// Una tarjeta de grupo: nombre y total, descripción, miembros y acciones.
function tarjetaGrupo(g, busqueda) {
  const item = crear("li", `card group borde-${g.color || "gris"}`);

  const nombre = crear("strong");
  nombre.replaceChildren(...resaltar(g.nombre, busqueda));

  const cabeza = crear("div", "group-head");
  cabeza.append(punto(g.color), nombre, crear("span", "count", cuantos(g.contactos, "contacto", "contactos")));
  item.append(cabeza);

  if (g.descripcion) {
    const descripcion = crear("p", "group-desc");
    descripcion.replaceChildren(...resaltar(g.descripcion, busqueda));
    item.append(descripcion);
  }

  const acciones = crear("div", "group-actions");
  acciones.append(
    boton("link-button", "+ Agregar contacto", () => abrirPertenencia({ grupoId: g.id })),
    boton("link-button", "Editar", () => abrirGrupo(g), `Editar el grupo ${g.nombre}`),
  );

  item.append(listaDeMiembros(g.id), acciones);
  return item;
}


// ---------- Lista ----------

// Búsqueda por nombre o descripción.
export function pintarGrupos() {
  pintarLista({
    nombre: "grupos",
    elementos: estado.grupos,
    campos: (g) => [g.nombre, g.descripcion],
    singular: "grupo",
    plural: "grupos",
    sinElementos: "Todavía no hay grupos. Crea el primero con «Nuevo grupo».",
    filas: (visibles, busqueda) => visibles.map((g) => tarjetaGrupo(g, busqueda)),
    repintar: pintarGrupos,
  });
}


// ---------- Formulario ----------

// Aviso de qué pasa con los contactos al eliminar un grupo.
function detalleEliminarGrupo(total) {
  if (total === 0) return "No se puede deshacer.";
  if (total === 1) return "1 contacto saldrá del grupo, pero seguirá en la agenda. No se puede deshacer.";
  return `${total} contactos saldrán del grupo, pero seguirán en la agenda. No se puede deshacer.`;
}

export const abrirGrupo = conectarDialogo({
  id: "dialogo-grupo",
  titulos: { nuevo: "Nuevo grupo", editar: "Editar grupo" },
  botones: { nuevo: "Crear grupo", editar: "Guardar" },

  demo(form) {
    const usados = new Set(estado.grupos.map((g) => g.nombre));
    const ejemplo = DEMO_GRUPOS.find((e) => !usados.has(e.nombre)) ?? DEMO_GRUPOS.at(-1);

    form.nombre.value = ejemplo.nombre;
    form.color.value = ejemplo.color;
    form.descripcion.value = ejemplo.descripcion;
  },

  llenar(form, grupo) {
    if (!grupo) return;

    form.nombre.value = grupo.nombre;
    form.descripcion.value = grupo.descripcion ?? "";
    form.color.value = grupo.color || "gris";
  },

  async enviar(form, grupo) {
    const datos = {
      nombre: form.nombre.value,
      descripcion: form.descripcion.value,
      color: form.color.value,
    };

    if (grupo) {
      const editado = await api(`/api/grupos/${grupo.id}`, "PUT", datos);
      return `Se guardaron los cambios del grupo «${editado.nombre}».`;
    }

    const creado = await api("/api/grupos", "POST", datos);
    mostrarPestaña("#grupos");
    return `Grupo «${creado.nombre}» creado.`;
  },

  eliminacion: (grupo) => ({
    url: `/api/grupos/${grupo.id}`,
    titulo: `¿Eliminar el grupo «${grupo.nombre}»?`,
    detalle: detalleEliminarGrupo(grupo.contactos),
    mensaje: `Grupo «${grupo.nombre}» eliminado.`,
  }),
});
