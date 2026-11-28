// Pestañas Contactos y Grupos. La pestaña activa se refleja en la URL (#contactos, #grupos).
import { $ } from "./dom.js";

const tabs = [
  { tab: $("tab-contactos"), view: $("vista-contactos"), hash: "#contactos" },
  { tab: $("tab-grupos"), view: $("vista-grupos"), hash: "#grupos" },
];


export function showTab(hash, focus = false) {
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


export function connectTabs() {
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
}
