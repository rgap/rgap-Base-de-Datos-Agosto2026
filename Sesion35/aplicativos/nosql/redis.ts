// Lección 29: Redis (clave-valor) como caché
import { createClient } from "redis"

const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379" })
redis.on("error", (error) => console.error("Redis:", error))
await redis.connect()

// Expira en 60 segundos
await redis.set("user:1:name", "Ana", { EX: 60 })
console.log(await redis.get("user:1:name"))
console.log(`TTL: ${await redis.ttl("user:1:name")} s`)

await redis.quit()
