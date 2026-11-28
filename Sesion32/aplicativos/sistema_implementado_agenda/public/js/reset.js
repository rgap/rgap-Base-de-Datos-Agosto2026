// Pie de demostración presente en todas las páginas: botón "Reiniciar datos"
// con un cuadro de confirmación propio (.confirm-dialog en style.css), en lugar
// del cuadro nativo del navegador. Llama a POST /api/reset, que no requiere sesión.
(() => {
  // Crea un elemento con clase y texto opcionales.
  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);

    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;

    return elemento;
  }

  function boton(clase, texto, alPulsar) {
    const elemento = crear("button", clase, texto);

    elemento.type = "button";
    if (alPulsar) elemento.addEventListener("click", alPulsar);

    return elemento;
  }

  // Resuelve true solo si se pulsa "Reiniciar datos".
  function confirmar(titulo, detalle) {
    return new Promise((resolve) => {
      const dialogo = crear("dialog", "confirm-dialog");

      const terminar = (aceptado) => {
        dialogo.close();
        dialogo.remove();
        resolve(aceptado);
      };

      const acciones = crear("div", "confirm-actions");
      acciones.append(
        boton("secondary", "Cancelar", () => terminar(false)),
        boton("primary", "Reiniciar datos", () => terminar(true)),
      );

      const cuerpo = crear("div", "confirm-body");
      cuerpo.append(crear("h2", "", titulo), crear("p", "", detalle), acciones);
      dialogo.append(cuerpo);

      // Un clic fuera del cuadro (sobre el fondo) equivale a cancelar; Escape también.
      dialogo.addEventListener("click", (event) => {
        if (event.target === dialogo) terminar(false);
      });
      dialogo.addEventListener("cancel", () => terminar(false));

      document.body.append(dialogo);
      dialogo.showModal();
    });
  }

  const reiniciar = boton("reset-datos-btn", "Reiniciar datos");

  const pie = crear("div", "reset-footer");
  pie.append(reiniciar);
  document.body.append(pie);

  reiniciar.addEventListener("click", async () => {
    const aceptado = await confirmar(
      "¿Reiniciar todos los datos al estado inicial?",
      "Se borrarán los contactos y grupos que agregaste, y la agenda volverá a sus datos de ejemplo.",
    );
    if (!aceptado) return;

    reiniciar.disabled = true;

    try {
      const response = await fetch("/api/reset", { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.reload();
    } catch {
      reiniciar.disabled = false;
      reiniciar.textContent = "No se pudo reiniciar. Reintentar";
    }
  });
})();
