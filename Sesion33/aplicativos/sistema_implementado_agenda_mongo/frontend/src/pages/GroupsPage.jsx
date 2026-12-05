// Pestaña Grupos (Historias 3, 6 y 7): buscador y tarjetas con sus miembros.
import { useState } from "react";

import { ColorDot, Highlight, ListMessage, Toolbar } from "../components/list.jsx";
import { countLabel, counterText, matches } from "../utils.js";

export default function GroupsPage({ hidden, status, groups, contacts, searchRef, onNew, onEdit, onAddContact }) {
  const [search, setSearch] = useState("");
  const query = search.trim();

  // El buscador filtra por nombre o descripción.
  const visible = groups.filter((g) => matches(query, g.nombre, g.descripcion));

  function clearSearch() {
    setSearch("");
    searchRef.current.focus();
  }

  return (
    <section id="vista-grupos" className="view" role="tabpanel" aria-labelledby="tab-grupos" hidden={hidden}>
      <div className="view-head">
        <div>
          <p className="eyebrow">Para ordenarlos</p>
          <h1>Grupos</h1>
          <p className="lead">Un contacto puede estar en varios grupos, con un rol distinto en cada uno.</p>
        </div>
      </div>
      <Toolbar
        searchRef={searchRef}
        query={search}
        onQueryChange={setSearch}
        placeholder="Nombre o descripción"
        label="Buscar grupos"
        counter={status === "ready" && counterText({ total: groups.length, visible: visible.length, query, singular: "grupo", plural: "grupos" })}
        newLabel="+ Nuevo grupo"
        onNew={onNew}
      />
      <ul className="group-grid" aria-busy={status === "loading"}>
        {status === "ready" && visible.length ? (
          visible.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              members={membersOf(group.id, contacts)}
              query={query}
              onAddContact={onAddContact}
              onEdit={onEdit}
            />
          ))
        ) : (
          <ListMessage
            status={status}
            total={groups.length}
            query={query}
            singular="grupo"
            loadingText="Cargando grupos…"
            emptyText="Todavía no hay grupos. Crea el primero con «Nuevo grupo»."
            onClear={clearSearch}
          />
        )}
      </ul>
    </section>
  );
}

// Quién está en el grupo, con su rol: el otro lado de la relación N:M.
function membersOf(groupId, contacts) {
  return contacts.flatMap((contact) => {
    const membership = contact.grupos.find((group) => group.id === groupId);
    return membership ? [{ id: contact.id, nombre: contact.nombre, rol: membership.rol }] : [];
  });
}

// Una tarjeta de grupo: nombre y total, descripción, miembros y acciones.
function GroupCard({ group, members, query, onAddContact, onEdit }) {
  return (
    <li className={`card group borde-${group.color || "gris"}`}>
      <div className="group-head">
        <ColorDot color={group.color} />
        <strong><Highlight text={group.nombre} query={query} /></strong>
        <span className="count">{countLabel(group.contactos, "contacto", "contactos")}</span>
      </div>
      {group.descripcion && <p className="group-desc"><Highlight text={group.descripcion} query={query} /></p>}
      <ul className="members">
        {members.length
          ? members.map((m) => <li key={m.id}>{m.nombre}{m.rol && <em>{m.rol}</em>}</li>)
          : <li className="members-empty">Nadie todavía.</li>}
      </ul>
      <div className="group-actions">
        <button className="link-button" type="button" onClick={() => onAddContact(group)}>+ Agregar contacto</button>
        <button className="link-button" type="button" aria-label={`Editar el grupo ${group.nombre}`} onClick={() => onEdit(group)}>
          Editar
        </button>
      </div>
    </li>
  );
}
