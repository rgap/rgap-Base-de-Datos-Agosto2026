// Diálogos de formulario (alta, edición y eliminación) y diálogo de confirmación.
import { api } from "./api.js";
import { $, toast } from "./dom.js";
import { load } from "./state.js";


// Pregunta antes de eliminar; resuelve true solo si se pulsa "Eliminar".
export function confirmDelete(title, detail) {
  const dialog = $("dialogo-confirmar");

  $("confirmar-titulo").textContent = title;
  $("confirmar-detalle").textContent = detail;
  dialog.returnValue = "";
  dialog.showModal();

  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "si"), { once: true });
  });
}


// Conecta un diálogo con su formulario (cancelar, demo, envío, eliminar y
// errores) y devuelve la función que lo abre: open(record).
//
// Con `titles`, el diálogo sirve para alta y edición: sin registro da de alta;
// con registro, muestra sus datos y el botón "Eliminar". `submit` y `deletion`
// reciben ese registro.
export function connectFormDialog({ id, titles, buttons, demo, fill, submit, deletion }) {
  const dialog = $(id);
  const form = dialog.querySelector("form");
  const error = form.querySelector(".notice");
  const saveButton = form.querySelector("button[type=submit]");
  let record = null;

  const showError = (message) => {
    error.textContent = message;
    error.hidden = false;
  };

  // Tras guardar o eliminar: cierra, avisa y recarga la agenda.
  const finish = async (message) => {
    dialog.close();
    toast(message);
    await load();
  };


  form.querySelector("button[value=cancelar]").addEventListener("click", () => dialog.close());

  form.querySelector(".demo").addEventListener("click", () => {
    error.hidden = true;
    demo(form);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    saveButton.disabled = true;
    error.hidden = true;

    try {
      await finish(await submit(form, record));
    } catch (e) {
      showError(e.message);
    } finally {
      saveButton.disabled = false;
    }
  });

  form.querySelector(".eliminar")?.addEventListener("click", async () => {
    const { url, title, detail, message } = deletion(record);
    if (!(await confirmDelete(title, detail))) return;

    try {
      await api(url, "DELETE");
      await finish(message);
    } catch (e) {
      showError(e.message);
    }
  });


  return (newRecord = null) => {
    record = newRecord;
    form.reset();
    error.hidden = true;

    if (titles) {
      const mode = record ? "edit" : "create";
      form.querySelector("h2").textContent = titles[mode];
      if (buttons) saveButton.textContent = buttons[mode];
      form.querySelector(".demo").hidden = Boolean(record);
      form.querySelector(".sheet-danger").hidden = !record;
    }

    dialog.showModal();
    fill(form, record);
  };
}


// Un clic en el fondo oscuro cierra el diálogo.
export function closeOnBackdropClick() {
  for (const dialog of document.querySelectorAll("dialog.sheet")) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}
