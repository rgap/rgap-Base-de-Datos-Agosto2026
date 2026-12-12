// Lección 27: SQLite en Node.js con el módulo nativo node:sqlite (sin npm install)
import { DatabaseSync } from "node:sqlite"

interface Book {
  id: number
  title: string
  author: string
  year: number
  read: number
}

// Usa ":memory:" para una base en RAM; aquí va a disco
const db = new DatabaseSync("biblioteca.db")

db.exec(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    year INTEGER,
    read INTEGER NOT NULL DEFAULT 0
  )
`)

const insert = db.prepare("INSERT INTO books (title, author, year) VALUES (?, ?, ?)")

// Sembrar solo si la tabla está vacía, para no duplicar filas en cada ejecución
const { total } = db.prepare("SELECT COUNT(*) AS total FROM books").get() as { total: number }
if (total === 0) {
  insert.run("SQL para humanos", "midudev", 2025)
  insert.run("1984", "Orwell", 1949)

  // Transacción: o entran los dos libros o ninguno
  db.exec("BEGIN")
  try {
    insert.run("Dune", "Herbert", 1965)
    insert.run("Neuromante", "Gibson", 1984)
    db.exec("COMMIT")
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

// Parámetro con nombre
const leido = db.prepare("UPDATE books SET read = 1 WHERE author = :author").run({ author: "Orwell" })
console.log(`Marcados como leídos: ${leido.changes}`)

const books = db.prepare("SELECT * FROM books ORDER BY year").all() as unknown as Book[]
for (const b of books) {
  console.log(`📚 ${b.title} — ${b.author} (${b.year})${b.read ? " ✔" : ""}`)
}

db.close()
