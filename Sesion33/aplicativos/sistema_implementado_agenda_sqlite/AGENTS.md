# Agent Instructions

## Source of Truth

Before modifying the application, read:

1. `specs/1_context.md`
2. `specs/2_requirements.md`
3. `specs/3_technical_spec.md`
4. `specs/modelo_fisico_sqlite.sql`

These files define the problem and scope, the expected behavior, technical conventions, and database structure of the project. What is out of scope is listed at the end of section 3 of `specs/1_context.md`.

`specs/modelo_logico.dbml` defines the portable logical model; the SQL file implements its rules for SQLite, including the triggers.

## Rules

- Implement only functionality defined in `specs/2_requirements.md`.
- Follow the technical conventions defined in `specs/3_technical_spec.md`.
- Keep the implementation consistent with `specs/modelo_fisico_sqlite.sql`.
- Do not invent features, requirements, entities, or business rules.
- Do not implement functionality explicitly marked as out of scope.
- Keep the implementation simple and proportional to the project.
- Avoid unnecessary dependencies and architectural layers.
- Prefer existing project patterns before introducing new ones.

## Database

- Fundamental data constraints defined in `specs/modelo_fisico_sqlite.sql` must be enforced by the database whenever technically possible.
- Application validation may complement database constraints but must not replace them.
- Do not modify the database structure unless required by the specifications.
- The rule that the registration date is never in the future is enforced by the `contacto` triggers; do not remove them or replace them with application-only checks. SQLite rejects `date('now', ...)` in a `CHECK` when a row is written («non-deterministic use of date() in a CHECK constraint»), and `CURRENT_DATE` is the day in UTC, not in Lima, so do not try to move the rule back into a `CHECK`.
- The foreign keys of `contacto_grupo` do not cascade. Deleting a contact or a group deletes its `contacto_grupo` rows first and then the record, in one transaction with `runInTransaction` (Regla 6). Do not add `ON DELETE CASCADE` instead.
- `grupo.nombre` and `contacto.nombre` use `COLLATE NOCASE`: unique group names and sorting ignore case, but only for letters without accents (SQLite has no accent-insensitive collation). Do not add a custom collation or extension for it.
- SQLite has no `BOOLEAN`: `es_favorito` is `INTEGER` 0/1, and the code binds `Number(...)` because `node:sqlite` does not accept JavaScript booleans as parameters. SQLite does not enforce `VARCHAR(n)`: the length limits are `CHECK (length(...) <= n)`.
- SQLite only checks foreign keys when `PRAGMA foreign_keys = ON`; `backend/db/database.js` sets it on its connection. Do not remove it.
- Database errors are translated to a `400` with a readable message through `run` in `backend/db/database.js`: the trigger's `RAISE(ABORT, ...)` (error code 1811, `SQLITE_CONSTRAINT_TRIGGER`) keeps its own message, and `UNIQUE` or foreign key violations use the messages passed to `run`.
- The reset («Reiniciar datos») and `npm run db:crear` drop the tables and run `specs/modelo_fisico_sqlite.sql` again with `exec`, as it is. Keep the file runnable that way and also with the `sqlite3` client (`sqlite3 agenda.db < ../specs/modelo_fisico_sqlite.sql`).

## Data Model

`specs/modelo_conceptual.dbml` identifies entities and attributes. `specs/modelo_logico.dbml` uses portable types and keeps the date rule as a `check`; only the physical file turns it into triggers.

If a change only affects how the engine stores the data (types, triggers, indexes), update `specs/modelo_fisico_sqlite.sql`.

If the data itself changes (entities, fields, relationships, rules):

- Update `specs/modelo_fisico_sqlite.sql`.
- Update `specs/modelo_logico.dbml`, and `specs/modelo_conceptual.dbml` if it affects entities or relationships.

They must remain consistent.

## Specification Changes

If product behavior, scope, business rules, or acceptance criteria change:

- Update `specs/2_requirements.md`.

If reusable technical conventions, technologies, or project structure change:

- Update `specs/3_technical_spec.md`.

If the database structure changes, follow the Data Model section above.

## Conventions

- File, function and variable names are in English; database names (`contacto`, `fecha_registro`, …) and API fields stay in Spanish, as in the specs.
- Code comments and every text the user sees are in Spanish.

## Running and Checking

There are no automated tests. After a change, check it by running the app (see `README.md`):

- `npm run db:crear` in `backend/` creates `backend/agenda.db` (or empties it) and applies `specs/modelo_fisico_sqlite.sql`.
- `npm run dev` in `backend/` (API on port 3000) and in `frontend/` (interface on port 5173).
- `npm run build` in `frontend/` must succeed.

The database is the file `backend/agenda.db` (or `DATABASE_FILE`), opened once with `node:sqlite`, which is synchronous. There is no Vercel deployment: a serverless function cannot keep a file between requests. Do not add a database server or a driver package; `express` is the only backend dependency.

## Consistency

The specifications and implementation must remain consistent.

When there is a conflict between implementation and specification, treat the specification as the source of truth until it is intentionally updated.
