// Validación de la entrada de la API. Cada función recibe el cuerpo JSON de la
// petición (undefined si no hay) y devuelve { error } con el motivo, o { data }
// ya normalizados (textos recortados, vacíos como null).
// La base vuelve a exigir estas reglas con sus restricciones y triggers.

const COLORS = ["rojo", "verde", "azul", "gris"];

// El día de hoy en Lima, como AAAA-MM-DD (Regla 3).
const todayInLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

// Texto recortado; vacío o ausente es null.
const cleanText = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

// AAAA-MM-DD y además un día que existe en el calendario (rechaza 2025-02-30).
const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);


// Contacto (Reglas 1 a 3).
export function validateContact(body = {}) {
  const name = cleanText(body.nombre);
  const phone = cleanText(body.telefono);
  const email = cleanText(body.correo)?.toLowerCase() ?? null;
  const date = cleanText(body.fecha_registro);

  if (!name) return { error: "El nombre es obligatorio." };
  if (name.length > 100) return { error: "El nombre admite hasta 100 caracteres." };
  if (phone && phone.length > 20) return { error: "El teléfono admite hasta 20 caracteres." };
  if (email && email.length > 255) return { error: "El correo admite hasta 255 caracteres." };
  if (date && !isValidDate(date)) return { error: "La fecha de registro no es válida." };

  // La base lo garantiza con un trigger; aquí solo se adelanta el mensaje.
  if (date && date > todayInLima()) return { error: "La fecha de registro no puede ser futura." };

  return {
    data: { nombre: name, telefono: phone, correo: email, es_favorito: body.es_favorito === true, fecha_registro: date },
  };
}


// Grupo (Regla 4).
export function validateGroup(body = {}) {
  const name = cleanText(body.nombre);
  const color = cleanText(body.color);

  if (!name) return { error: "El nombre del grupo es obligatorio." };
  if (name.length > 50) return { error: "El nombre del grupo admite hasta 50 caracteres." };
  if (color && !COLORS.includes(color)) return { error: "El color debe ser rojo, verde, azul o gris." };

  return { data: { nombre: name, descripcion: cleanText(body.descripcion), color } };
}


// Pertenencia de un contacto a un grupo (Regla 5).
export function validateMembership(body = {}) {
  const { contacto_id, grupo_id } = body;
  const role = cleanText(body.rol);

  if (!Number.isInteger(contacto_id) || !Number.isInteger(grupo_id)) return { error: "Elige un contacto y un grupo." };
  if (role && role.length > 50) return { error: "El rol admite hasta 50 caracteres." };

  return { data: { contacto_id, grupo_id, rol: role } };
}
