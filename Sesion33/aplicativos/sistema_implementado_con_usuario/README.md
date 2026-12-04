# Agenda de contactos con usuario de aplicación

Agenda de contactos y grupos hecha con React, Express y MySQL. Se conecta con el usuario `aplicacion`, no con `root`.

## Ejecutar

Requiere Node.js 22.12+ y MySQL 8.0.16+.

```bash
# 1. Crear la base y el usuario aplicacion (una sola vez)
cd server
npm install
npm run db:crear

# 2. API, en una terminal → http://localhost:3000
npm run dev

# 3. Interfaz, en otra terminal → http://localhost:5173
cd client
npm install
npm run dev
```

## Estructura

```text
server/
  app.js         rutas y errores
  db/            SQL contra MySQL
  routes/        API y validación
client/src/
  App.jsx        página principal
  api.js         llamadas a la API
  pages/         Contactos y Grupos
  forms/         formularios
  components/    diálogos, listas y cabecera
specs/           requisitos y modelo de datos
```

La API, el modelo y las reglas están en `specs/`.
