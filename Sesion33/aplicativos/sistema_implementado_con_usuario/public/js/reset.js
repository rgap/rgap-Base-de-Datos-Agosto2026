// Pie de demostración presente en todas las páginas: botón "Reiniciar datos"
// con un cuadro de confirmación propio (.confirm-dialog en style.css), en lugar
// del cuadro nativo del navegador. Llama a POST /api/reset, que no requiere sesión.
(() => {
  // Crea un elemento con clase y texto opcionales.
  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
  }

  function createButton(className, text, onClick) {
    const button = createElement("button", className, text);

    button.type = "button";
    if (onClick) button.addEventListener("click", onClick);

    return button;
  }

  // Resuelve true solo si se pulsa "Reiniciar datos".
  function confirmReset(title, detail) {
    return new Promise((resolve) => {
      const dialog = createElement("dialog", "confirm-dialog");

      const finish = (accepted) => {
        dialog.close();
        dialog.remove();
        resolve(accepted);
      };

      const actions = createElement("div", "confirm-actions");
      actions.append(
        createButton("secondary", "Cancelar", () => finish(false)),
        createButton("primary", "Reiniciar datos", () => finish(true)),
      );

      const body = createElement("div", "confirm-body");
      body.append(createElement("h2", "", title), createElement("p", "", detail), actions);
      dialog.append(body);

      // Un clic fuera del cuadro (sobre el fondo) equivale a cancelar; Escape también.
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) finish(false);
      });
      dialog.addEventListener("cancel", () => finish(false));

      document.body.append(dialog);
      dialog.showModal();
    });
  }

  const resetButton = createButton("reset-datos-btn", "Reiniciar datos");

  const footer = createElement("div", "reset-footer");
  footer.append(resetButton);
  document.body.append(footer);

  resetButton.addEventListener("click", async () => {
    const accepted = await confirmReset(
      "¿Reiniciar todos los datos al estado inicial?",
      "Se borrarán los contactos y grupos que agregaste, y la agenda volverá a sus datos de ejemplo.",
    );
    if (!accepted) return;

    resetButton.disabled = true;

    try {
      const response = await fetch("/api/reset", { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.reload();
    } catch {
      resetButton.disabled = false;
      resetButton.textContent = "No se pudo reiniciar. Reintentar";
    }
  });
})();
