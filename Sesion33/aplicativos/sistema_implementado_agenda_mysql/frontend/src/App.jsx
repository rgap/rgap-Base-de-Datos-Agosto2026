// La página: datos de la agenda, pestañas, el diálogo abierto, los avisos y el atajo "/".
import { useCallback, useEffect, useRef, useState } from "react";

import { listContacts, listGroups, setFavorite } from "./services/agenda.service.js";
import { Header, ResetFooter, Toast } from "./components/layout.jsx";
import ContactForm from "./forms/ContactForm.jsx";
import GroupForm from "./forms/GroupForm.jsx";
import MembershipForm from "./forms/MembershipForm.jsx";
import ContactsPage from "./pages/ContactsPage.jsx";
import GroupsPage from "./pages/GroupsPage.jsx";

// La pestaña activa se refleja en la URL (#contactos, #grupos).
const tabFromHash = () => (location.hash === "#grupos" ? "grupos" : "contactos");

export default function App() {
  // Contactos y grupos se piden juntos, porque un cambio en uno (por ejemplo,
  // poner a alguien en un grupo) también cambia el otro.
  // status: "loading" mientras llega la primera carga, "ready" o "error".
  const [{ status, contacts, groups }, setAgenda] = useState({ status: "loading", contacts: [], groups: [] });
  const [tab, setTab] = useState(tabFromHash);
  // Diálogo abierto: null, { type: "contact" | "group", record } o { type: "membership", contactId, groupId }.
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const contactsSearch = useRef(null);
  const groupsSearch = useRef(null);

  const notify = (text) => setToast({ text });
  const hideToast = useCallback(() => setToast(null), []);
  const closeDialog = () => setDialog(null);

  // Vuelve a pedir todo; se llama al inicio y tras cada cambio.
  const reload = useCallback(async () => {
    try {
      const [contacts, groups] = await Promise.all([listContacts(), listGroups()]);
      setAgenda({ status: "ready", contacts, groups });
    } catch {
      setAgenda((current) => ({ ...current, status: "error" }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  useEffect(() => {
    const onHashChange = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // "/" lleva el foco al buscador de la pestaña visible, salvo que ya se esté
  // escribiendo o haya un diálogo abierto.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;

      const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
      if (typing || document.querySelector("dialog[open]")) return;

      event.preventDefault();
      (tab === "grupos" ? groupsSearch : contactsSearch).current.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [tab]);

  // Tras guardar o eliminar: cierra el diálogo, avisa y recarga la agenda.
  async function finish(message) {
    setDialog(null);
    notify(message);
    await reload();
  }

  async function toggleFavorite(contact) {
    try {
      await setFavorite(contact.id, !contact.es_favorito);
      await reload();
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Header tab={tab} onSelect={setTab} totals={{ contactos: contacts.length, grupos: groups.length }} />

      <main className="page">
        <ContactsPage
          hidden={tab !== "contactos"}
          status={status}
          contacts={contacts}
          searchRef={contactsSearch}
          onNew={() => setDialog({ type: "contact", record: null })}
          onEdit={(contact) => setDialog({ type: "contact", record: contact })}
          onAddToGroup={(contact) => setDialog({ type: "membership", contactId: contact.id })}
          onToggleFavorite={toggleFavorite}
        />
        <GroupsPage
          hidden={tab !== "grupos"}
          status={status}
          groups={groups}
          contacts={contacts}
          searchRef={groupsSearch}
          onNew={() => setDialog({ type: "group", record: null })}
          onEdit={(group) => setDialog({ type: "group", record: group })}
          onAddContact={(group) => setDialog({ type: "membership", groupId: group.id })}
        />
      </main>

      <Toast toast={toast} onHide={hideToast} />

      {dialog?.type === "contact" && (
        <ContactForm contact={dialog.record} contacts={contacts} onClose={closeDialog} onDone={finish} />
      )}
      {dialog?.type === "group" && (
        <GroupForm group={dialog.record} groups={groups} onClose={closeDialog} onDone={finish} />
      )}
      {dialog?.type === "membership" && (
        <MembershipForm
          contactId={dialog.contactId}
          groupId={dialog.groupId}
          contacts={contacts}
          groups={groups}
          notify={notify}
          onClose={closeDialog}
          onDone={finish}
        />
      )}

      <ResetFooter />
    </>
  );
}
