# Agenda de contactos con trigger

Agenda de contactos y grupos hecha con React, Express y MySQL.

## Ejecutar

Requiere Node.js 22.12+ y MySQL 8.0.16+.

```bash
# 1. Crear la base (una sola vez)
cd backend
npm install
npm run db:crear

# 2. API, en una terminal → http://localhost:3000
npm run dev

# 3. Interfaz, en otra terminal → http://localhost:5173
cd frontend
npm install
npm run dev
```

## Publicar en Vercel

La API corre en Vercel como función serverless y la base en un MySQL en la nube.

1. Crea un MySQL 8.0.16+ en la nube que acepte conexiones desde fuera y permita triggers, y crea en él la base `agenda`.
2. Aplica el esquema como administrador: `mysql -h <host> -P <puerto> -u <usuario> -p --ssl-mode=REQUIRED agenda < specs/modelo_fisico_mysql.sql`.
3. En Vercel, importa el repositorio y elige esta carpeta como «Root Directory». `vercel.json` ya indica qué es la función (`backend/server.js`) y qué es el sitio (`frontend/`).
4. En «Settings → Environment Variables», agrega `DATABASE_URL` y vuelve a desplegar: `mysql://<usuario>:<clave>@<host>:<puerto>/agenda?ssl={"rejectUnauthorized":true}`.

## Estructura

```text
vercel.json      Vercel: backend/server.js como función y frontend/ como sitio
backend/
  server.js      rutas y errores
  db/            conexión y reinicio de la base
  models/        SQL contra MySQL
  routes/        API y validación
frontend/src/
  App.jsx        página principal
  services/      llamadas a la API
  pages/         Contactos y Grupos
  forms/         formularios
  components/    diálogos, listas y cabecera
specs/           requisitos y modelo de datos
```

La API, el modelo y las reglas están en `specs/`.
