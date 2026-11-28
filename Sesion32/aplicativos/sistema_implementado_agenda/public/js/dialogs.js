// Diálogos de formulario (alta, edición y eliminación) y diálogo de confirmación.
import { api } from "./api.js";
import { $, toast } from "./dom.js";
import { cargar } from "./estado.js";


// Pregunta antes de eliminar; resuelve true solo si se pulsa "Eliminar".
export function confirmar(titulo, detalle) {
  const dialogo = $("dialogo-confirmar");

  $("confirmar-titulo").textContent = titulo;
  $("confirmar-detalle").textContent = detalle;
  dialogo.returnValue = "";
  dialogo.showModal();

  return new Promise((resolve) => {
    dialogo.addEventListener("close", () => resolve(dialogo.returnValue === "si"), { once: true });
  });
}


// Conecta un diálogo con su formulario (cancelar, demo, envío, eliminar y
// errores) y devuelve la función que lo abre: abrir(registro).
//
// Con `titulos`, el diálogo sirve para alta y edición: sin registro da de alta;
// con registro, muestra sus datos y el botón "Eliminar". `enviar` y `eliminacion`
// reciben ese registro.
export function conectarDialogo({ id, titulos, botones, demo, llenar, enviar, eliminacion }) {
  const dialogo = $(id);
  const form = dialogo.querySelector("form");
  const error = form.querySelector(".notice");
  const guardar = form.querySelector("button[type=submit]");
  let registro = null;

  const mostrarError = (mensaje) => {
    error.textContent = mensaje;
    error.hidden = false;
  };

  // Tras guardar o eliminar: cierra, avisa y recarga la agenda.
  const terminar = async (mensaje) => {
    dialogo.close();
    toast(mensaje);
    await cargar();
  };


  form.querySelector("button[value=cancelar]").addEventListener("click", () => dialogo.close());

  form.querySelector(".demo").addEventListener("click", () => {
    error.hidden = true;
    demo(form);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    guardar.disabled = true;
    error.hidden = true;

    try {
      await terminar(await enviar(form, registro));
    } catch (e) {
      mostrarError(e.message);
    } finally {
      guardar.disabled = false;
    }
  });

  form.querySelector(".eliminar")?.addEventListener("click", async () => {
    const { url, titulo, detalle, mensaje } = eliminacion(registro);
    if (!(await confirmar(titulo, detalle))) return;

    try {
      await api(url, "DELETE");
      await terminar(mensaje);
    } catch (e) {
      mostrarError(e.message);
    }
  });


  return (nuevoRegistro = null) => {
    registro = nuevoRegistro;
    form.reset();
    error.hidden = true;

    if (titulos) {
      const modo = registro ? "editar" : "nuevo";
      form.querySelector("h2").textContent = titulos[modo];
      if (botones) guardar.textContent = botones[modo];
      form.querySelector(".demo").hidden = Boolean(registro);
      form.querySelector(".sheet-danger").hidden = !registro;
    }

    dialogo.showModal();
    llenar(form, registro);
  };
}


// Un clic en el fondo oscuro cierra el diálogo.
export function cerrarAlPulsarFondo() {
  for (const dialogo of document.querySelectorAll("dialog.sheet")) {
    dialogo.addEventListener("click", (event) => {
      if (event.target === dialogo) dialogo.close();
    });
  }
}
