// Lección 29: MongoDB (documentos) con el driver oficial
import { MongoClient } from "mongodb"

const client = new MongoClient(process.env.MONGO_URL ?? "mongodb://localhost:27017")
await client.connect()

const products = client.db("tienda").collection("products")

// Sin esquema fijo: tags es un array dentro del documento
await products.insertOne({ name: "Teclado mecánico", price: 79.99, tags: ["periféricos", "gaming"] })

// Equivale a: SELECT * FROM products WHERE price < 100;
const baratos = await products.find({ price: { $lt: 100 } }).toArray()
console.log(baratos)

await client.close()
