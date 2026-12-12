# NoSQL con Node (Lección 29)

```sh
npm install
npm run db:up      # MongoDB 7 y Redis 7 (Mongo 8 no arranca en el kernel actual de Docker, SERVER-121912) en Docker
npm run mongo      # inserta y busca productos en tienda.products
npm run redis      # guarda user:1:name con expiración de 60 s
npm run db:stop
```

URLs configurables con `MONGO_URL` y `REDIS_URL`.
