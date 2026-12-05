// Diálogos: el modal nativo, la confirmación y el formulario dentro de un diálogo.
import { useEffect, useId, useRef, useState } from "react";

// Diálogo modal nativo (<dialog>): se abre al montarse y avisa con onClose al
// cerrarse con Esc o con un clic en el fondo oscuro.
export function Dialog({ className, labelledBy, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current.close()}
    >
      {children}
    </dialog>
  );
}


// Pregunta antes de una acción que no se puede deshacer. onAnswer(true) solo si
// se pulsa el botón de confirmar; Cancelar, Esc o un clic fuera dan false.
export function ConfirmDialog({ title, detail, confirmLabel = "Eliminar", confirmClass = "danger", onAnswer }) {
  const titleId = useId();

  return (
    <Dialog className="confirm-dialog" labelledBy={titleId} onClose={() => onAnswer(false)}>
      <div className="confirm-body">
        <h2 id={titleId}>{title}</h2>
        <p>{detail}</p>
        <div className="confirm-actions">
          <button className="secondary" type="button" onClick={() => onAnswer(false)}>Cancelar</button>
          <button className={confirmClass} type="button" onClick={() => onAnswer(true)}>{confirmLabel}</button>
        </div>
      </div>
    </Dialog>
  );
}


// Formulario dentro de un diálogo, con sus botones:
//   - onDemo(): rellena un ejemplo («Datos demo»); sin él, no hay botón.
//   - onSave(): guarda y devuelve el aviso que se mostrará.
//   - onDelete(): elimina y devuelve el aviso; sin él, no hay «Eliminar». Antes
//     pregunta con `confirmDelete` ({ title, detail }).
// Si sale bien, llama a onDone(aviso); si falla, muestra el error en el formulario.
export function FormDialog({
  title, submitLabel = "Guardar", onDemo, onSave, onDelete, deleteLabel, confirmDelete, onClose, onDone, children,
}) {
  const titleId = useId();
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function run(action) {
    setError(null);
    try {
      onDone(await action());
    } catch (e) {
      setError(e.message);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    await run(onSave);
    setSaving(false);
  }

  function answerDelete(accepted) {
    setConfirming(false);
    if (accepted) run(onDelete);
  }

  return (
    <>
      <Dialog className="sheet" labelledBy={titleId} onClose={onClose}>
        <form className="sheet-body" noValidate onSubmit={submit}>
          <h2 id={titleId}>{title}</h2>
          <div className="form">{children}</div>
          <p className="notice notice-error" role="alert" hidden={!error}>{error}</p>
          <div className="sheet-actions">
            {onDemo && (
              <button className="secondary-button demo" type="button" onClick={() => { setError(null); onDemo(); }}>
                Datos demo
              </button>
            )}
            <span className="spacer"></span>
            <button className="ghost-button" type="button" onClick={onClose}>Cancelar</button>
            <button className="primary-button" type="submit" disabled={saving}>{submitLabel}</button>
          </div>
          {onDelete && (
            <div className="sheet-danger">
              <button className="link-danger" type="button" onClick={() => setConfirming(true)}>{deleteLabel}</button>
            </div>
          )}
        </form>
      </Dialog>
      {/* Fuera del <dialog> del formulario: su onClose no debe cerrar también el formulario */}
      {confirming && <ConfirmDialog {...confirmDelete} onAnswer={answerDelete} />}
    </>
  );
}
