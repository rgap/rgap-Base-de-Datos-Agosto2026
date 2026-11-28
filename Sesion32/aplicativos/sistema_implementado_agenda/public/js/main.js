// Punto de entrada de la página: conecta botones, buscadores y atajos, y carga
// la agenda. Cada pestaña vive en su módulo (contactos.js, grupos.js).
import { conectarBuscador } from "./busqueda.js";
import { abrirContacto, pintarContactos } from "./contactos.js";
import { cerrarAlPulsarFondo } from "./dialogos.js";
import { $ } from "./dom.js";
import { alCargar, cargar } from "./estado.js";
import { abrirGrupo, pintarGrupos } from "./grupos.js";
import { conectarPestañas } from "./pestanas.js";


// Botones de alta.
$("nuevo-contacto").addEventListener("click", () => abrirContacto());
$("nuevo-grupo").addEventListener("click", () => abrirGrupo());

// Buscadores.
conectarBuscador($("buscar-contactos"), pintarContactos);
conectarBuscador($("buscar-grupos"), pintarGrupos);

// "/" lleva el foco al buscador de la pestaña visible, salvo que ya se esté escribiendo o haya un diálogo abierto.
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;

  const escribiendo = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
  if (escribiendo || document.querySelector("dialog[open]")) return;

  event.preventDefault();
  ($("vista-grupos").hidden ? $("buscar-contactos") : $("buscar-grupos")).focus();
});

cerrarAlPulsarFondo();
conectarPestañas();


// Cada vez que llegan datos nuevos, se repintan las dos pestañas.
alCargar(pintarContactos, pintarGrupos);
cargar();
