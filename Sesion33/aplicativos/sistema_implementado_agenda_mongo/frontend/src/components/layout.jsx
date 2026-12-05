// Partes fijas de la página: cabecera con pestañas, aviso breve y pie «Reiniciar datos».
import { useEffect, useRef, useState } from "react";

import { resetData } from "../services/agenda.service.js";
import { ConfirmDialog } from "./dialogs.jsx";


// ---------- Cabecera con las pestañas Contactos y Grupos y sus totales ----------

const TABS = [
  { id: "contactos", label: "Contactos" },
  { id: "grupos", label: "Grupos" },
];

export function Header({ tab, onSelect, totals }) {
  const buttons = useRef({});

  // Flechas izquierda y derecha cambian de pestaña, como en un tablist.
  function onKeyDown(event, index) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    onSelect(next);
    buttons.current[next].focus();
  }

  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Ir al inicio">
        <span className="brand-mark" aria-hidden="true">A</span>
        <span><strong>Agenda</strong><small>Contactos y grupos</small></span>
      </a>
      <nav className="tabs" role="tablist" aria-label="Secciones de la agenda">
        {TABS.map((t, index) => (
          <button
            key={t.id}
            ref={(element) => { buttons.current[t.id] = element; }}
            id={`tab-${t.id}`}
            className="tab"
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`vista-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => onSelect(t.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {t.label} <span className="tab-count">{totals[t.id]}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}


// ---------- Aviso breve en la parte baja de la pantalla ----------

// Se oculta solo a los 3,5 s. `toast` es { text } o null; cada aviso nuevo es
// otro objeto y reinicia el tiempo.
export function Toast({ toast, onHide }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onHide, 3500);
    return () => clearTimeout(timer);
  }, [toast, onHide]);

  return <p className="toast" role="status" hidden={!toast}>{toast?.text}</p>;
}


// ---------- Pie de demostración: "Reiniciar datos" ----------

// Pide confirmación, llama a POST /api/reset y recarga la página.
export function ResetFooter() {
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState("idle"); // "idle", "resetting" o "failed"

  async function answer(accepted) {
    setConfirming(false);
    if (!accepted) return;

    setState("resetting");
    try {
      await resetData();
      window.location.reload();
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="reset-footer">
      <button className="reset-datos-btn" type="button" disabled={state === "resetting"} onClick={() => setConfirming(true)}>
        {state === "failed" ? "No se pudo reiniciar. Reintentar" : "Reiniciar datos"}
      </button>
      {confirming && (
        <ConfirmDialog
          title="¿Reiniciar todos los datos al estado inicial?"
          detail="Se borrarán los contactos y grupos que agregaste, y la agenda volverá a sus datos de ejemplo."
          confirmLabel="Reiniciar datos"
          confirmClass="primary"
          onAnswer={answer}
        />
      )}
    </div>
  );
}
