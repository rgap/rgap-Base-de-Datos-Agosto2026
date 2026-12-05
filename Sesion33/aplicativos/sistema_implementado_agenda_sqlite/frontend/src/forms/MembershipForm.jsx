// Formulario "Poner en un grupo" (Historia 4): un contacto entra a un grupo con su rol.
// Se abre con el contacto (`contactId`) o el grupo (`groupId`) ya elegidos.
import { useEffect, useRef, useState } from "react";

import { createMembership } from "../services/agenda.service.js";
import { FormDialog } from "../components/dialogs.jsx";

// Rol sugerido por "Datos demo" según el grupo.
const DEMO_ROLES = {
  Familia: "primo",
  Trabajo: "compañero",
  Amigos: "amigo",
  Vecinos: "vecino",
  "Fútbol": "arquero",
  Universidad: "compañera",
};

// Copia de `list` con el elemento `id` al frente.
const firstOf = (list, id) => [...list].sort((a, b) => (b.id === id) - (a.id === id));

// Con el grupo ya elegido, sugiere un contacto que aún no esté en él.
function initialContact(contacts, contactId, groupId) {
  if (contactId) return contactId;
  const available = groupId && contacts.find((c) => !c.grupos.some((g) => g.id === groupId));
  return (available || contacts[0])?.id ?? "";
}

export default function MembershipForm({ contactId, groupId, contacts, groups, notify, onClose, onDone }) {
  const [values, setValues] = useState({
    contacto_id: String(initialContact(contacts, contactId, groupId)),
    grupo_id: String(groupId ?? groups[0]?.id ?? ""),
    rol: "",
  });
  const groupSelect = useRef(null);

  // Con el contacto ya elegido, lo siguiente es elegir el grupo.
  useEffect(() => {
    if (contactId) groupSelect.current.focus();
  }, [contactId]);

  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));

  // La primera pareja contacto-grupo que aún no existe, empezando por el contacto
  // y el grupo ya elegidos, con un rol que va con el grupo.
  function demo() {
    const orderedGroups = firstOf(groups, Number(values.grupo_id));

    for (const contact of firstOf(contacts, Number(values.contacto_id))) {
      const group = orderedGroups.find((g) => !contact.grupos.some((own) => own.id === g.id));
      if (!group) continue;

      setValues({ contacto_id: String(contact.id), grupo_id: String(group.id), rol: DEMO_ROLES[group.nombre] ?? "amigo" });
      return;
    }

    notify("Todos los contactos ya están en todos los grupos.");
  }

  async function save() {
    const contacto_id = Number(values.contacto_id);
    const grupo_id = Number(values.grupo_id);
    await createMembership({ contacto_id, grupo_id, rol: values.rol });

    const contactName = contacts.find((c) => c.id === contacto_id).nombre;
    const groupName = groups.find((g) => g.id === grupo_id).nombre;
    return `${contactName} ahora está en ${groupName}.`;
  }

  return (
    <FormDialog title="Poner en un grupo" submitLabel="Agregar" onDemo={demo} onSave={save} onClose={onClose} onDone={onDone}>
      <label className="field">Contacto
        <select name="contacto_id" required value={values.contacto_id} onChange={change}>
          {contacts.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </label>
      <label className="field">Grupo
        <select ref={groupSelect} name="grupo_id" required value={values.grupo_id} onChange={change}>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
        </select>
      </label>
      <label className="field wide">Rol en ese grupo <small>opcional: prima, jefa, vecino…</small>
        <input name="rol" maxLength={50} autoComplete="off" value={values.rol} onChange={change} />
      </label>
    </FormDialog>
  );
}
