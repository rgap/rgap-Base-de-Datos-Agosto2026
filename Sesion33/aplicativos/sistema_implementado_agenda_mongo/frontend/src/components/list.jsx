// Piezas de las listas de cada pestaña: barra con buscador, mensaje de lista
// vacía, resaltado de la búsqueda y punto de color de un grupo.
import { splitMatches } from "../utils.js";

// Barra de una pestaña: buscador, contador y botón de alta (Historia 7).
// Esc vacía el buscador, o le quita el foco si ya está vacío.
export function Toolbar({ searchRef, query, onQueryChange, placeholder, label, counter, newLabel, onNew }) {
  function onKeyDown(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (query) onQueryChange("");
    else event.currentTarget.blur();
  }

  return (
    <div className="toolbar">
      <input
        ref={searchRef}
        className="search"
        type="search"
        placeholder={placeholder}
        aria-label={label}
        aria-keyshortcuts="/"
        autoComplete="off"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <p className="contador" aria-live="polite">{counter}</p>
      <button className="primary-button" type="button" onClick={onNew}>{newLabel}</button>
    </div>
  );
}


// Mensaje en lugar de la lista: cargando, error de carga, lista vacía o búsqueda
// sin resultados (con «Limpiar búsqueda»).
export function ListMessage({ status, total, query, singular, loadingText, emptyText, onClear }) {
  let content;
  if (status === "loading") content = loadingText;
  else if (status === "error") content = "No pudimos cargar la agenda. Recarga la página.";
  else if (!total) content = emptyText;
  else {
    content = (
      <>
        Ningún {singular} coincide con «{query}».
        <button className="link-button" type="button" onClick={onClear}>Limpiar búsqueda</button>
      </>
    );
  }

  return <li className="empty">{content}</li>;
}


// Muestra `text` con <mark> donde coincide la búsqueda.
export function Highlight({ text, query }) {
  return splitMatches(text, query).map((part, i) => (part.match ? <mark key={i}>{part.text}</mark> : part.text));
}


// Punto de color de un grupo.
export function ColorDot({ color }) {
  return <span className={`dot ${color || "gris"}`} aria-hidden="true"></span>;
}
