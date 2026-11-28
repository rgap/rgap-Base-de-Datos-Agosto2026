// Formato de textos que se muestran en la página.

// "1 grupo", "3 grupos".
export const cuantos = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`);


// "2 ene. 2025" a partir de "2025-01-02".
const formatoFecha = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const fecha = (iso) => formatoFecha.format(new Date(`${iso}T00:00:00Z`));


// Iniciales para el avatar: primera letra de las dos primeras palabras.
export const iniciales = (nombre) => nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();


// "2 de 3 contactos" mientras hay búsqueda; sin búsqueda, solo el total.
export function contadorTexto(visibles, total, singular, plural, busqueda) {
  const palabra = total === 1 ? singular : plural;
  return busqueda ? `${visibles} de ${total} ${palabra}` : `${total} ${palabra}`;
}
