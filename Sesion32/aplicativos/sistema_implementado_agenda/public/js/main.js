// Punto de entrada de la página: conecta botones, buscadores y atajos, y carga
// la agenda. Cada pestaña vive en su módulo (contacts.js, groups.js).
import { openContactForm, renderContacts } from "./contacts.js";
import { closeOnBackdropClick } from "./dialogs.js";
import { $ } from "./dom.js";
import { openGroupForm, renderGroups } from "./groups.js";
import { connectSearch } from "./search.js";
import { load, onLoad } from "./state.js";
import { connectTabs } from "./tabs.js";


// Botones de alta.
$("nuevo-contacto").addEventListener("click", () => openContactForm());
$("nuevo-grupo").addEventListener("click", () => openGroupForm());

// Buscadores.
connectSearch($("buscar-contactos"), renderContacts);
connectSearch($("buscar-grupos"), renderGroups);

// "/" lleva el foco al buscador de la pestaña visible, salvo que ya se esté escribiendo o haya un diálogo abierto.
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;

  const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
  if (typing || document.querySelector("dialog[open]")) return;

  event.preventDefault();
  ($("vista-grupos").hidden ? $("buscar-contactos") : $("buscar-grupos")).focus();
});

closeOnBackdropClick();
connectTabs();


// Cada vez que llegan datos nuevos, se repintan las dos pestañas.
onLoad(renderContacts, renderGroups);
load();
