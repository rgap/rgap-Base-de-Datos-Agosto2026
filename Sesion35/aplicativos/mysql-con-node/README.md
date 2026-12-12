# MySQL con Node (Lección 28)

```sh
npm install
npm run db:up      # MySQL 8 en Docker, puerto 3316 (3306 y 3307 ya están ocupados aquí) (contenedor mysql-curso, usuario app / clave_de_app, base tienda)
# espera ~20 s a que MySQL arranque
npm start          # node tienda.ts
npm run db:stop
```

Conexión configurable con `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
