// Lección 28: MySQL con Node.js usando mysql2/promise
import mysql from "mysql2/promise"
import type { ResultSetHeader, RowDataPacket } from "mysql2"

const host = process.env.DB_HOST ?? "localhost"

const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT ?? 3316),
  user: process.env.DB_USER ?? "app",
  password: process.env.DB_PASSWORD ?? "clave_de_app",
  database: process.env.DB_NAME ?? "tienda",
  waitForConnections: true,
  connectionLimit: 10,
  // MySQL 8 sin TLS pide la clave RSA del servidor: aceptarla solo en local
  allowPublicKeyRetrieval: host === "localhost",
})

// DECIMAL llega como string desde mysql2
interface Product extends RowDataPacket {
  id: number
  name: string
  price: string
  stock: number
}

await pool.execute(`
  CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0
  )
`)

// execute() = consulta preparada con ?: nunca concatenes datos del usuario
const [insert] = await pool.execute<ResultSetHeader>(
  "INSERT INTO products (name, price, stock) VALUES (?, ?, ?)",
  ["Ratón inalámbrico", 29.99, 40],
)
console.log(`insertId: ${insert.insertId}, affectedRows: ${insert.affectedRows}`)

const [rows] = await pool.execute<Product[]>(
  "SELECT id, name, price, stock FROM products WHERE price < ? ORDER BY price",
  [100],
)
console.table(rows)

await pool.end()
