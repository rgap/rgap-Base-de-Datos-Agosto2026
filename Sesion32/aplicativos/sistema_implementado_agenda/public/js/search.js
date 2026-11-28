// Buscador de cada pestaña (Historia 7): filtra la lista ya cargada, sin
// distinguir mayúsculas ni tildes, y resalta lo que coincide.
import { $, boton, crear } from "./dom.js";
import { contadorTexto } from "./texto.js";


// Para buscar sin distinguir mayúsculas ni tildes: "diaz" encuentra "Díaz".
const normalizar = (texto) => (texto ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const coincide = (busqueda, ...campos) => campos.some((campo) => normalizar(campo).includes(normalizar(busqueda)));


// Parte `valor` en trozos de texto y <mark> donde coincide `busqueda`.
// Cada letra normalizada recuerda de qué letra original sale, para cortar el texto original.
export function resaltar(valor, busqueda) {
  const letras = Array.from(valor ?? "");
  const termino = normalizar(busqueda);
  if (!termino) return [letras.join("")];

  let normal = "";
  const origen = [];
  letras.forEach((letra, i) => {
    const n = normalizar(letra);
    for (let k = 0; k < n.length; k++) origen.push(i);
    normal += n;
  });

  const nodos = [];
  let desde = 0;
  for (let pos = normal.indexOf(termino); pos !== -1; pos = normal.indexOf(termino, pos + termino.length)) {
    const inicio = origen[pos];
    const fin = origen[pos + termino.length - 1] + 1;

    if (inicio > desde) nodos.push(letras.slice(desde, inicio).join(""));
    nodos.push(crear("mark", "", letras.slice(inicio, fin).join("")));
    desde = fin;
  }
  if (desde < letras.length) nodos.push(letras.slice(desde).join(""));

  return nodos;
}


// Mensaje de lista sin resultados; si hay búsqueda, ofrece limpiarla.
function listaVacia(mensaje, input, repintar) {
  const li = crear("li", "empty", mensaje);

  if (input.value.trim()) {
    li.append(boton("link-button", "Limpiar búsqueda", () => {
      input.value = "";
      repintar();
      input.focus();
    }));
  }

  return li;
}


// Pinta una pestaña: filtra con su buscador, actualiza el total y el contador,
// y muestra las tarjetas o el mensaje de lista vacía. Los ids del HTML siguen
// el patrón `<nombre>`, `buscar-<nombre>`, `total-<nombre>` y `contador-<nombre>`.
export function pintarLista({ nombre, elementos, campos, singular, plural, sinElementos, filas, repintar }) {
  const lista = $(nombre);
  const input = $(`buscar-${nombre}`);
  const busqueda = input.value.trim();
  const visibles = elementos.filter((e) => coincide(busqueda, ...campos(e)));

  lista.removeAttribute("aria-busy");
  $(`total-${nombre}`).textContent = String(elementos.length);
  $(`contador-${nombre}`).textContent = contadorTexto(visibles.length, elementos.length, singular, plural, busqueda);

  if (!elementos.length) {
    lista.replaceChildren(crear("li", "empty", sinElementos));
  } else if (!visibles.length) {
    lista.replaceChildren(listaVacia(`Ningún ${singular} coincide con «${busqueda}».`, input, repintar));
  } else {
    lista.replaceChildren(...filas(visibles, busqueda));
  }
}


// Conecta un buscador: filtra al escribir; Esc vacía el campo (o quita el foco si ya está vacío).
export function conectarBuscador(input, repintar) {
  input.addEventListener("input", repintar);

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();

    if (input.value) {
      input.value = "";
      repintar();
    } else {
      input.blur();
    }
  });
}
