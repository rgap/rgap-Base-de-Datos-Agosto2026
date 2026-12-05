# Agenda de contactos con SQLite

Agenda de contactos y grupos hecha con React, Express y SQLite. Es la misma agenda de `sistema_implementado_agenda_mysql`: la base es un archivo, `backend/agenda.db`, y no hace falta instalar ni encender un servidor de base de datos.

## Ejecutar

Requiere Node.js 22.13+ (trae SQLite en el módulo `node:sqlite`).

```bash
# 1. Crear la base (una sola vez; si ya existe, vuelve a los datos iniciales)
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

Para ver la base con el cliente `sqlite3`: `sqlite3 backend/agenda.db`.

## Estructura

```text
backend/
  server.js      rutas y errores
  agenda.db      la base (la crea npm run db:crear; no se sube al repositorio)
  db/            conexión y reinicio de la base
  models/        SQL contra SQLite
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
