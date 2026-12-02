// Punto de entrada de la página: pestañas, botones de alta, atajo "/" y primera
// carga de la agenda.
import { openContactForm, renderContacts } from "./contacts.js";
import { load, onLoad } from "./data.js";
import { openGroupForm, renderGroups } from "./groups.js";
import { $ } from "./ui.js";


// ---------- Pestañas Contactos y Grupos ----------

// La pestaña activa se refleja en la URL (#contactos, #grupos).
const tabs = [
  { tab: $("tab-contactos"), view: $("vista-contactos"), hash: "#contactos" },
  { tab: $("tab-grupos"), view: $("vista-grupos"), hash: "#grupos" },
];

function showTab(hash, focus = false) {
  const active = tabs.find((t) => t.hash === hash) ?? tabs[0];

  for (const t of tabs) {
    const isActive = t === active;
    t.tab.setAttribute("aria-selected", String(isActive));
    t.tab.tabIndex = isActive ? 0 : -1;
    t.view.hidden = !isActive;
  }

  if (focus) active.tab.focus();
  history.replaceState(null, "", active.hash);
}

tabs.forEach((t, i) => {
  t.tab.addEventListener("click", () => showTab(t.hash));

  // Flechas izquierda y derecha cambian de pestaña, como en un tablist.
  t.tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    showTab(next.hash, true);
  });
});

window.addEventListener("hashchange", () => showTab(location.hash));
showTab(location.hash);


// ---------- Botones de alta y atajo de búsqueda ----------

$("nuevo-contacto").addEventListener("click", () => openContactForm());
$("nuevo-grupo").addEventListener("click", () => openGroupForm());

// "/" lleva el foco al buscador de la pestaña visible, salvo que ya se esté escribiendo o haya un diálogo abierto.
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;

  const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
  if (typing || document.querySelector("dialog[open]")) return;

  event.preventDefault();
  ($("vista-grupos").hidden ? $("buscar-contactos") : $("buscar-grupos")).focus();
});


// ---------- Carga ----------

// Cada vez que llegan datos nuevos, se repintan las dos pestañas.
onLoad(renderContacts, renderGroups);
load();
