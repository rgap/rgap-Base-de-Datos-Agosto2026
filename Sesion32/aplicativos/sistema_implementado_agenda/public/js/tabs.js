// Pestañas Contactos y Grupos. La pestaña activa se refleja en la URL (#contactos, #grupos).
import { $ } from "./dom.js";

const pestañas = [
  { tab: $("tab-contactos"), vista: $("vista-contactos"), hash: "#contactos" },
  { tab: $("tab-grupos"), vista: $("vista-grupos"), hash: "#grupos" },
];


export function mostrarPestaña(hash, enfocar = false) {
  const activa = pestañas.find((p) => p.hash === hash) ?? pestañas[0];

  for (const p of pestañas) {
    const es = p === activa;
    p.tab.setAttribute("aria-selected", String(es));
    p.tab.tabIndex = es ? 0 : -1;
    p.vista.hidden = !es;
  }

  if (enfocar) activa.tab.focus();
  history.replaceState(null, "", activa.hash);
}


export function conectarPestañas() {
  pestañas.forEach((p, i) => {
    p.tab.addEventListener("click", () => mostrarPestaña(p.hash));

    // Flechas izquierda y derecha cambian de pestaña, como en un tablist.
    p.tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

      const paso = event.key === "ArrowRight" ? 1 : -1;
      const siguiente = pestañas[(i + paso + pestañas.length) % pestañas.length];
      mostrarPestaña(siguiente.hash, true);
    });
  });

  window.addEventListener("hashchange", () => mostrarPestaña(location.hash));
  mostrarPestaña(location.hash);
}
