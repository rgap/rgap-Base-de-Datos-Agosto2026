// Textos de la página y búsqueda.

// ---------- Textos ----------

// "1 grupo", "3 grupos".
export const countLabel = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`);

// Contador de la barra: "3 contactos", o "2 de 3 contactos" mientras hay búsqueda.
export function counterText({ total, visible, query, singular, plural }) {
  const word = total === 1 ? singular : plural;
  return query ? `${visible} de ${total} ${word}` : `${total} ${word}`;
}

// "2 ene. 2025" a partir de "2025-01-02".
const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatDate = (iso) => dateFormat.format(new Date(`${iso}T00:00:00Z`));

// Iniciales para el avatar: primera letra de las dos primeras palabras.
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();


// ---------- Búsqueda (Historia 7): sin distinguir mayúsculas ni tildes, "diaz" encuentra "Díaz" ----------

const normalize = (text) => (text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export const matches = (query, ...fields) => fields.some((field) => normalize(field).includes(normalize(query)));

// Corta `value` en trozos { text, match } según dónde coincide `query`.
// Cada letra normalizada recuerda de qué letra original sale, para cortar el texto original.
export function splitMatches(value, query) {
  const letters = Array.from(value ?? "");
  const term = normalize(query);
  if (!term) return [{ text: value ?? "", match: false }];

  let normalized = "";
  const source = [];
  letters.forEach((letter, i) => {
    const n = normalize(letter);
    for (let k = 0; k < n.length; k++) source.push(i);
    normalized += n;
  });

  const parts = [];
  let from = 0;
  for (let pos = normalized.indexOf(term); pos !== -1; pos = normalized.indexOf(term, pos + term.length)) {
    const start = source[pos];
    const end = source[pos + term.length - 1] + 1;

    parts.push({ text: letters.slice(from, start).join(""), match: false });
    parts.push({ text: letters.slice(start, end).join(""), match: true });
    from = end;
  }

  parts.push({ text: letters.slice(from).join(""), match: false });
  return parts;
}
