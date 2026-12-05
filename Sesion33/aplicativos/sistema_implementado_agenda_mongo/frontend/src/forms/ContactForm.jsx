// Nuevo contacto, o editar y eliminar contacto (Historias 1 y 5).
// Sin `contact`, registra uno nuevo; con `contact`, muestra sus datos.
import { useState } from "react";

import { createContact, deleteContact, updateContact } from "../services/agenda.service.js";
import { FormDialog } from "../components/dialogs.jsx";
import { countLabel } from "../utils.js";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_CONTACTS = [
  { nombre: "Rosa Medina", telefono: "955112233", correo: "rosa@correo.pe", es_favorito: true },
  { nombre: "Jorge Salas", telefono: "944556677", correo: "" },
  { nombre: "Mariela Ríos", telefono: "", correo: "mariela@correo.pe" },
  { nombre: "Diego Vargas", telefono: "966778899", correo: "diego@correo.pe" },
];

export default function ContactForm({ contact, contacts, onClose, onDone }) {
  const [values, setValues] = useState({
    nombre: contact?.nombre ?? "",
    telefono: contact?.telefono ?? "",
    correo: contact?.correo ?? "",
    es_favorito: contact?.es_favorito ?? false,
  });

  const change = (event) => {
    const { name, type, checked, value } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  function demo() {
    const used = new Set(contacts.flatMap((c) => [c.nombre, c.correo]));
    const example = DEMO_CONTACTS.find((e) => !used.has(e.nombre) && !used.has(e.correo)) ?? DEMO_CONTACTS.at(-1);
    setValues({ ...example, es_favorito: Boolean(example.es_favorito) });
  }

  async function save() {
    if (contact) {
      const updated = await updateContact(contact.id, values);
      return `Se guardaron los cambios de ${updated.nombre}.`;
    }

    const created = await createContact(values);
    return `${created.nombre} quedó guardado en la agenda.`;
  }

  async function remove() {
    await deleteContact(contact.id);
    return `${contact.nombre} se eliminó de la agenda.`;
  }

  const groupCount = contact?.grupos.length;

  return (
    <FormDialog
      title={contact ? "Editar contacto" : "Nuevo contacto"}
      onDemo={contact ? null : demo}
      onSave={save}
      onDelete={contact ? remove : null}
      deleteLabel="Eliminar contacto"
      confirmDelete={contact && {
        title: `¿Eliminar a ${contact.nombre}?`,
        detail: groupCount
          ? `También saldrá de ${countLabel(groupCount, "grupo", "grupos")}. No se puede deshacer.`
          : "No se puede deshacer.",
      }}
      onClose={onClose}
      onDone={onDone}
    >
      <label className="field wide">Nombre
        <input name="nombre" required maxLength={100} autoComplete="off" value={values.nombre} onChange={change} />
      </label>
      <label className="field">Teléfono <small>opcional</small>
        <input name="telefono" type="tel" maxLength={20} autoComplete="off" value={values.telefono} onChange={change} />
      </label>
      <label className="field">Correo <small>opcional</small>
        <input name="correo" type="email" maxLength={255} autoComplete="off" value={values.correo} onChange={change} />
      </label>
      <label className="check">
        <input name="es_favorito" type="checkbox" checked={values.es_favorito} onChange={change} /> Favorito
      </label>
    </FormDialog>
  );
}
