// Formato de textos que se muestran en la página.

// "1 grupo", "3 grupos".
export const countLabel = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`);


// "2 ene. 2025" a partir de "2025-01-02".
const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatDate = (iso) => dateFormat.format(new Date(`${iso}T00:00:00Z`));


// Iniciales para el avatar: primera letra de las dos primeras palabras.
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();


// "2 de 3 contactos" mientras hay búsqueda; sin búsqueda, solo el total.
export function counterText(visible, total, singular, plural, query) {
  const word = total === 1 ? singular : plural;
  return query ? `${visible} de ${total} ${word}` : `${total} ${word}`;
}
