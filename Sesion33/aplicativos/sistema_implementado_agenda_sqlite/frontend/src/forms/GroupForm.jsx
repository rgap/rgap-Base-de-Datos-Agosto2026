// Nuevo grupo, o editar y eliminar grupo (Historias 3 y 6).
// Sin `group`, crea uno nuevo; con `group`, muestra sus datos.
import { useState } from "react";

import { createGroup, deleteGroup, updateGroup } from "../services/agenda.service.js";
import { FormDialog } from "../components/dialogs.jsx";

// Ejemplos para "Datos demo": se usa el primero que aún no esté en la agenda.
const DEMO_GROUPS = [
  { nombre: "Vecinos", color: "verde", descripcion: "Los del edificio." },
  { nombre: "Fútbol", color: "azul", descripcion: "La pichanga de los sábados." },
  { nombre: "Universidad", color: "gris", descripcion: "" },
  { nombre: "Viaje a Cusco", color: "rojo", descripcion: "Los que van en julio." },
];

const COLORS = [
  { value: "gris", label: "Gris" },
  { value: "rojo", label: "Rojo" },
  { value: "verde", label: "Verde" },
  { value: "azul", label: "Azul" },
];

export default function GroupForm({ group, groups, onClose, onDone }) {
  const [values, setValues] = useState({
    nombre: group?.nombre ?? "",
    descripcion: group?.descripcion ?? "",
    color: group?.color || "gris",
  });

  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));

  function demo() {
    const used = new Set(groups.map((g) => g.nombre));
    setValues(DEMO_GROUPS.find((e) => !used.has(e.nombre)) ?? DEMO_GROUPS.at(-1));
  }

  async function save() {
    if (group) {
      const updated = await updateGroup(group.id, values);
      return `Se guardaron los cambios del grupo «${updated.nombre}».`;
    }

    const created = await createGroup(values);
    return `Grupo «${created.nombre}» creado.`;
  }

  async function remove() {
    await deleteGroup(group.id);
    return `Grupo «${group.nombre}» eliminado.`;
  }

  // Qué pasa con sus contactos al eliminarlo.
  const total = group?.contactos;
  let detail = "No se puede deshacer.";
  if (total === 1) detail = "1 contacto saldrá del grupo, pero seguirá en la agenda. No se puede deshacer.";
  if (total > 1) detail = `${total} contactos saldrán del grupo, pero seguirán en la agenda. No se puede deshacer.`;

  return (
    <FormDialog
      title={group ? "Editar grupo" : "Nuevo grupo"}
      submitLabel={group ? "Guardar" : "Crear grupo"}
      onDemo={group ? null : demo}
      onSave={save}
      onDelete={group ? remove : null}
      deleteLabel="Eliminar grupo"
      confirmDelete={group && { title: `¿Eliminar el grupo «${group.nombre}»?`, detail }}
      onClose={onClose}
      onDone={onDone}
    >
      <label className="field wide">Nombre
        <input name="nombre" required maxLength={50} autoComplete="off" value={values.nombre} onChange={change} />
      </label>
      <fieldset className="field wide colors">
        <legend>Color</legend>
        {COLORS.map((c) => (
          <label key={c.value}>
            <input type="radio" name="color" value={c.value} checked={values.color === c.value} onChange={change} />
            <span className={`swatch ${c.value}`}></span>{c.label}
          </label>
        ))}
      </fieldset>
      <label className="field wide">Descripción <small>opcional</small>
        <input name="descripcion" autoComplete="off" value={values.descripcion} onChange={change} />
      </label>
    </FormDialog>
  );
}
