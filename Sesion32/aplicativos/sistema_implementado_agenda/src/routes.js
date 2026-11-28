// Rutas de la API: una entrada por cada "MÉTODO /ruta" de la especificación.
// Cada ruta recibe { id, body } y devuelve [status, datos].
import { createContact, deleteContact, listContacts, setFavorite, updateContact } from "./db/contacts.js";
import { createGroup, deleteGroup, listGroups, updateGroup } from "./db/groups.js";
import { createMembership } from "./db/memberships.js";
import { resetData } from "./db/reset.js";
import { validateContact, validateGroup, validateMembership } from "./validation.js";

const CONTACT_NOT_FOUND = { error: "El contacto no existe." };
const GROUP_NOT_FOUND = { error: "El grupo no existe." };
const OK = { ok: true };


// ---------- Respuestas comunes ----------

// 200 con el resultado, o 404 si no existe (null o false).
const found = (result, notFound) => (result ? [200, result] : [404, notFound]);

// Valida el cuerpo y, si es correcto, crea el registro: 201, o 400 con el motivo.
async function create(body, validate, save) {
  const { error, data } = validate(body);
  if (error) return [400, { error }];

  return [201, await save(data)];
}

// Valida el cuerpo y, si es correcto, edita el registro `id`: 200, 400 o 404.
async function update(id, body, validate, save, notFound) {
  const { error, data } = validate(body);
  if (error) return [400, { error }];

  return found(await save(id, data), notFound);
}


// ---------- Tabla de rutas ----------

export const routes = {
  // Contactos (RF-01 a RF-03 y RF-06).
  "GET /api/contactos": async () => [200, await listContacts()],

  "POST /api/contactos": ({ body }) => create(body, validateContact, createContact),

  "PATCH /api/contactos/:id": async ({ id, body }) => {
    if (typeof body.es_favorito !== "boolean") return [400, { error: "Indica si es favorito." }];
    return found(await setFavorite(id, body.es_favorito), CONTACT_NOT_FOUND);
  },

  // Editar usa las mismas reglas que registrar.
  "PUT /api/contactos/:id": ({ id, body }) => update(id, body, validateContact, updateContact, CONTACT_NOT_FOUND),

  // Al eliminar un contacto, también sale de sus grupos.
  "DELETE /api/contactos/:id": async ({ id }) => found((await deleteContact(id)) && OK, CONTACT_NOT_FOUND),


  // Grupos (RF-04 y RF-07).
  "GET /api/grupos": async () => [200, await listGroups()],

  "POST /api/grupos": ({ body }) => create(body, validateGroup, createGroup),

  "PUT /api/grupos/:id": ({ id, body }) => update(id, body, validateGroup, updateGroup, GROUP_NOT_FOUND),

  // Al eliminar un grupo, sus contactos siguen en la agenda.
  "DELETE /api/grupos/:id": async ({ id }) => found((await deleteGroup(id)) && OK, GROUP_NOT_FOUND),


  // Pertenencias (RF-05).
  "POST /api/pertenencias": ({ body }) => create(body, validateMembership, createMembership),


  // Reiniciar los datos (botón del pie): utilidad de demostración.
  "POST /api/reset": async () => {
    await resetData();
    return [200, OK];
  },
};
