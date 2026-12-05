// Pestaña Contactos (Historias 1, 2, 5 y 7): buscador y tarjetas.
// Favoritos primero; si hay favoritos, cada bloque lleva su título.
import { useState } from "react";

import { ColorDot, Highlight, ListMessage, Toolbar } from "../components/list.jsx";
import { counterText, formatDate, initials, matches } from "../utils.js";

export default function ContactsPage({ hidden, status, contacts, searchRef, onNew, onEdit, onAddToGroup, onToggleFavorite }) {
  const [search, setSearch] = useState("");
  const query = search.trim();

  // El buscador filtra por nombre, teléfono o correo.
  const visible = contacts.filter((c) => matches(query, c.nombre, c.telefono, c.correo));
  const favorites = visible.filter((c) => c.es_favorito);
  const others = visible.filter((c) => !c.es_favorito);

  const card = (contact) => (
    <ContactCard
      key={contact.id}
      contact={contact}
      query={query}
      onEdit={onEdit}
      onAddToGroup={onAddToGroup}
      onToggleFavorite={onToggleFavorite}
    />
  );

  function clearSearch() {
    setSearch("");
    searchRef.current.focus();
  }

  return (
    <section id="vista-contactos" className="view" role="tabpanel" aria-labelledby="tab-contactos" hidden={hidden}>
      <div className="view-head">
        <div>
          <p className="eyebrow">Mi agenda</p>
          <h1>Contactos</h1>
          <p className="lead">Los favoritos van primero. Toca la estrella para marcar o desmarcar uno.</p>
        </div>
      </div>
      <Toolbar
        searchRef={searchRef}
        query={search}
        onQueryChange={setSearch}
        placeholder="Nombre, teléfono o correo"
        label="Buscar contactos"
        counter={status === "ready" && counterText({ total: contacts.length, visible: visible.length, query, singular: "contacto", plural: "contactos" })}
        newLabel="+ Nuevo contacto"
        onNew={onNew}
      />
      <ul className="cards" aria-busy={status === "loading"}>
        {status === "ready" && visible.length ? (
          <>
            {favorites.length > 0 && <SectionHeading text="Favoritos" />}
            {favorites.map(card)}
            {favorites.length > 0 && others.length > 0 && <SectionHeading text="Todos los contactos" />}
            {others.map(card)}
          </>
        ) : (
          <ListMessage
            status={status}
            total={contacts.length}
            query={query}
            singular="contacto"
            loadingText="Cargando contactos…"
            emptyText="Todavía no hay contactos. Crea el primero con «Nuevo contacto»."
            onClear={clearSearch}
          />
        )}
      </ul>
    </section>
  );
}

const SectionHeading = ({ text }) => <li className="seccion"><h3 className="seccion-titulo">{text}</h3></li>;

// Una tarjeta de contacto, en una fila: avatar | nombre y datos | grupos | acciones.
function ContactCard({ contact, query, onEdit, onAddToGroup, onToggleFavorite }) {
  const [saving, setSaving] = useState(false);
  const name = contact.nombre;

  async function toggleFavorite() {
    setSaving(true);
    await onToggleFavorite(contact);
    setSaving(false);
  }

  return (
    <li className="card contact">
      <span className={`avatar tono-${contact.id % 5}`} aria-hidden="true">{initials(name)}</span>
      <div className="contact-body">
        <strong className="contact-name"><Highlight text={name} query={query} /></strong>
        <p className="contact-data">
          <span>{contact.telefono ? <>☎ <Highlight text={contact.telefono} query={query} /></> : "Sin teléfono"}</span>
          <span>{contact.correo ? <>✉ <Highlight text={contact.correo} query={query} /></> : "Sin correo"}</span>
          <span>Desde {formatDate(contact.fecha_registro)}</span>
        </p>
      </div>
      <ul className="chips" aria-label={`Grupos de ${name}`}>
        {contact.grupos.map((group) => (
          <li key={group.id} className="chip">
            <ColorDot color={group.color} />{group.nombre}{group.rol && <em>{group.rol}</em>}
          </li>
        ))}
        <li>
          <button className="chip chip-add" type="button" aria-label={`Poner a ${name} en un grupo`} onClick={() => onAddToGroup(contact)}>
            + Grupo
          </button>
        </li>
      </ul>
      <div className="contact-actions">
        <button className="link-button" type="button" aria-label={`Editar a ${name}`} onClick={() => onEdit(contact)}>Editar</button>
        <button
          className="star"
          type="button"
          aria-pressed={contact.es_favorito}
          aria-label={`${name}: ${contact.es_favorito ? "quitar de favoritos" : "marcar como favorito"}`}
          disabled={saving}
          onClick={toggleFavorite}
        >
          ★
        </button>
      </div>
    </li>
  );
}
