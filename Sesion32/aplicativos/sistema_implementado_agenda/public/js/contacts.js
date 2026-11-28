// Pestaña Contactos (Historias 1, 2, 3 y 6): tarjetas, favorito y formulario
// de alta, edición y eliminación.
import { api } from "./api.js";
import { pintarLista, resaltar } from "./busqueda.js";
import { conectarDialogo } from "./dialogos.js";
import { boton, crear, encabezadoSeccion, punto, toast } from "./dom.js";
import { cargar, estado } from "./estado.js";
import { mostrarPestaña } from "./pestanas.js";
import { abrirPertenencia } from "./pertenencias.js";
import { cuantos, fecha, iniciales } from "./texto.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_CONTACTOS = [
  { nombre: "Rosa Medina", telefono: "955112233", correo: "rosa@correo.pe", es_favorito: true },
  { nombre: "Jorge Salas", telefono: "944556677", correo: "" },
  { nombre: "Mariela Ríos", telefono: "", correo: "mariela@correo.pe" },
  { nombre: "Diego Vargas", telefono: "966778899", correo: "diego@correo.pe" },
];


// ---------- Tarjetas ----------

// Un dato del contacto: teléfono o correo, con la búsqueda resaltada.
function dato(icono, valor, vacio, busqueda) {
  if (!valor) return crear("span", "", vacio);

  const span = crear("span");
  span.append(`${icono} `, ...resaltar(valor, busqueda));
  return span;
}

// Los grupos del contacto como chips (con su rol), más el chip "+ Grupo".
function chipsDeGrupos(c) {
  const chips = crear("ul", "chips");
  chips.setAttribute("aria-label", `Grupos de ${c.nombre}`);

  chips.append(...c.grupos.map((g) => {
    const chip = crear("li", "chip");
    chip.append(punto(g.color), g.nombre);
    if (g.rol) chip.append(crear("em", "", g.rol));
    return chip;
  }));

  const ultimo = crear("li");
  ultimo.append(boton("chip chip-add", "+ Grupo", () => abrirPertenencia({ contactoId: c.id }), `Poner a ${c.nombre} en un grupo`));
  chips.append(ultimo);

  return chips;
}

// Una tarjeta de contacto, en una fila: avatar | nombre y datos | grupos | acciones.
function tarjetaContacto(c, busqueda) {
  const avatar = crear("span", `avatar tono-${c.id % 5}`, iniciales(c.nombre));
  avatar.setAttribute("aria-hidden", "true");

  const nombre = crear("strong", "contact-name");
  nombre.replaceChildren(...resaltar(c.nombre, busqueda));

  const datos = crear("p", "contact-data");
  datos.append(
    dato("☎", c.telefono, "Sin teléfono", busqueda),
    dato("✉", c.correo, "Sin correo", busqueda),
    crear("span", "", `Desde ${fecha(c.fecha_registro)}`),
  );

  const cuerpo = crear("div", "contact-body");
  cuerpo.append(nombre, datos);

  const editar = boton("link-button", "Editar", () => abrirContacto(c), `Editar a ${c.nombre}`);
  const estrella = boton("star", "★", () => marcarFavorito(c, estrella),
    `${c.nombre}: ${c.es_favorito ? "quitar de favoritos" : "marcar como favorito"}`);
  estrella.setAttribute("aria-pressed", String(c.es_favorito));

  const acciones = crear("div", "contact-actions");
  acciones.append(editar, estrella);

  const item = crear("li", "card contact");
  item.append(avatar, cuerpo, chipsDeGrupos(c), acciones);
  return item;
}

// Favoritos primero; si hay favoritos, cada bloque lleva su título.
function filasDeContactos(visibles, busqueda) {
  const favoritos = visibles.filter((c) => c.es_favorito);
  const demas = visibles.filter((c) => !c.es_favorito);
  const filas = [];

  if (favoritos.length) filas.push(encabezadoSeccion("Favoritos"));
  filas.push(...favoritos.map((c) => tarjetaContacto(c, busqueda)));

  if (favoritos.length && demas.length) filas.push(encabezadoSeccion("Todos los contactos"));
  filas.push(...demas.map((c) => tarjetaContacto(c, busqueda)));

  return filas;
}


// ---------- Lista ----------

// Búsqueda por nombre, teléfono o correo.
export function pintarContactos() {
  pintarLista({
    nombre: "contactos",
    elementos: estado.contactos,
    campos: (c) => [c.nombre, c.telefono, c.correo],
    singular: "contacto",
    plural: "contactos",
    sinElementos: "Todavía no hay contactos. Crea el primero con «Nuevo contacto».",
    filas: filasDeContactos,
    repintar: pintarContactos,
  });
}

async function marcarFavorito(contacto, estrella) {
  estrella.disabled = true;

  try {
    await api(`/api/contactos/${contacto.id}`, "PATCH", { es_favorito: !contacto.es_favorito });
    await cargar();
  } catch (error) {
    toast(error.message);
    estrella.disabled = false;
  }
}


// ---------- Formulario ----------

export const abrirContacto = conectarDialogo({
  id: "dialogo-contacto",
  titulos: { nuevo: "Nuevo contacto", editar: "Editar contacto" },

  demo(form) {
    const usados = new Set(estado.contactos.flatMap((c) => [c.nombre, c.correo]));
    const ejemplo = DEMO_CONTACTOS.find((e) => !usados.has(e.nombre) && !usados.has(e.correo)) ?? DEMO_CONTACTOS.at(-1);

    form.nombre.value = ejemplo.nombre;
    form.telefono.value = ejemplo.telefono;
    form.correo.value = ejemplo.correo;
    form.es_favorito.checked = Boolean(ejemplo.es_favorito);
  },

  llenar(form, contacto) {
    if (!contacto) return;

    form.nombre.value = contacto.nombre;
    form.telefono.value = contacto.telefono ?? "";
    form.correo.value = contacto.correo ?? "";
    form.es_favorito.checked = contacto.es_favorito;
  },

  async enviar(form, contacto) {
    const datos = {
      nombre: form.nombre.value,
      telefono: form.telefono.value,
      correo: form.correo.value,
      es_favorito: form.es_favorito.checked,
    };

    if (contacto) {
      const editado = await api(`/api/contactos/${contacto.id}`, "PUT", datos);
      return `Se guardaron los cambios de ${editado.nombre}.`;
    }

    const creado = await api("/api/contactos", "POST", datos);
    mostrarPestaña("#contactos");
    return `${creado.nombre} quedó guardado en la agenda.`;
  },

  eliminacion: (contacto) => ({
    url: `/api/contactos/${contacto.id}`,
    titulo: `¿Eliminar a ${contacto.nombre}?`,
    detalle: contacto.grupos.length
      ? `También saldrá de ${cuantos(contacto.grupos.length, "grupo", "grupos")}. No se puede deshacer.`
      : "No se puede deshacer.",
    mensaje: `${contacto.nombre} se eliminó de la agenda.`,
  }),
});
