# Agenda de contactos con MongoDB

Agenda de contactos y grupos hecha con React, Express y MongoDB.

## Ejecutar

Requiere Node.js 22.12+, MongoDB 4.4+ en marcha y `mongosh`.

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

La API corre en Vercel como función serverless y la base en MongoDB Atlas.

1. En MongoDB Atlas, crea un clúster gratuito y un usuario con permiso de lectura y escritura. En «Network Access», permite el acceso desde `0.0.0.0/0`: Vercel no tiene una IP fija.
2. Copia la cadena de conexión y agrega el nombre de la base, `/agenda`, antes del `?`: `mongodb+srv://usuario:clave@cluster0.xxxxx.mongodb.net/agenda?retryWrites=true&w=majority`.
3. En Vercel, importa el repositorio y elige esta carpeta como «Root Directory». `vercel.json` ya indica qué es la función (`backend/server.js`) y qué es el sitio (`frontend/`).
4. En «Settings → Environment Variables», agrega `DATABASE_URL` con la cadena del paso 2 y vuelve a desplegar.
5. Abre la aplicación publicada y pulsa «Reiniciar datos»: crea las colecciones, sus reglas y los datos iniciales.

## Estructura

```text
vercel.json      Vercel: backend/server.js como función y frontend/ como sitio
backend/
  server.js      rutas y errores
  db/            conexión y reinicio de la base
  models/        consultas a MongoDB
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
