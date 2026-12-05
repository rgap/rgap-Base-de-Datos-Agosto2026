# Agent Instructions

## Source of Truth

Before modifying the application, read:

1. `specs/1_context.md`
2. `specs/2_requirements.md`
3. `specs/3_technical_spec.md`
4. `specs/modelo_fisico_mysql.sql`

These files define the problem and scope, the expected behavior, technical conventions, and database structure of the project. What is out of scope is listed at the end of section 3 of `specs/1_context.md`.

`specs/modelo_logico.dbml` defines the portable logical model; the SQL file implements its rules for MySQL, including the triggers.

`specs/modelo_fisico_sqlserver.sql` is the same physical model in SQL Server. The application does not use it, but it must stay equivalent to the MySQL file. In SQL Server the application user is a `LOGIN` plus a `USER`, with the password `aplicacion-2026` because the password policy rejects `aplicacion2026`.

## Rules

- Implement only functionality defined in `specs/2_requirements.md`.
- Follow the technical conventions defined in `specs/3_technical_spec.md`.
- Keep the implementation consistent with `specs/modelo_fisico_mysql.sql`.
- Do not invent features, requirements, entities, or business rules.
- Do not implement functionality explicitly marked as out of scope.
- Keep the implementation simple and proportional to the project.
- Avoid unnecessary dependencies and architectural layers.
- Prefer existing project patterns before introducing new ones.

## Database

- Fundamental data constraints defined in `specs/modelo_fisico_mysql.sql` must be enforced by the database whenever technically possible.
- Application validation may complement database constraints but must not replace them.
- Do not modify the database structure unless required by the specifications.
- The rule that the registration date is never in the future is enforced by the `contacto` triggers; do not remove them or replace them with application-only checks. MySQL rejects `CURRENT_DATE` in a `CHECK` (error 3814), so do not try to move the rule back into a `CHECK`.
- The foreign keys of `contacto_grupo` do not cascade. Deleting a contact or a group deletes its `contacto_grupo` rows first and then the record, in one transaction with `runInTransaction` (Regla 6). Do not add `ON DELETE CASCADE` instead.
- Case and accent insensitivity (unique group names, sorting «Díaz» next to «Diaz») comes from the default collation `utf8mb4_0900_ai_ci`. Do not change the collation of the text columns.
- Database errors are translated to a `400` with a readable message through `run` in `backend/db/database.js`: the trigger's `SQLSTATE '45000'` keeps its own message, and `UNIQUE` or foreign key violations use the messages passed to `run`.
- The application connects as the `aplicacion` user created in `specs/modelo_fisico_mysql.sql`, with only `SELECT, INSERT, UPDATE, DELETE`. Do not connect as `root` or widen its privileges; code that needs DDL does not belong in the application. The triggers keep working because they run with the privileges of their `DEFINER`.
- The reset («Reiniciar datos») runs as `aplicacion`, so it cannot drop tables: in one transaction it deletes the rows of `contacto_grupo`, `contacto` and `grupo` and runs the «DATOS INICIALES» section of `specs/modelo_fisico_mysql.sql` again (from its title to the end). Keep that section last and with only `INSERT` statements.

## Data Model

`specs/modelo_conceptual.dbml` identifies entities and attributes. `specs/modelo_logico.dbml` uses portable types and keeps the date rule as a `check`; only the physical files turn it into triggers.

If a change only affects how the engine stores the data (types, triggers, indexes), update both physical files: `specs/modelo_fisico_mysql.sql` and `specs/modelo_fisico_sqlserver.sql`.

If the data itself changes (entities, fields, relationships, rules):

- Update `specs/modelo_fisico_mysql.sql` and `specs/modelo_fisico_sqlserver.sql`.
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

- `npm run db:crear` in `backend/` creates the `agenda` database and applies `specs/modelo_fisico_mysql.sql` as `root`, which also creates the `aplicacion` user.
- `npm run dev` in `backend/` (API on port 3000) and in `frontend/` (interface on port 5173).
- `npm run build` in `frontend/` must succeed.

The same app is deployed to Vercel (see `README.md` and the «Despliegue en Vercel» section of `specs/3_technical_spec.md`): `vercel.json` uses `builds` to run `backend/server.js` (which exports the Express app) as a serverless function and to build `frontend/` as a static site. Do not add code that only works with a long-running server, such as `app.listen` outside the `VERCEL` check, in-memory state shared between requests, writing files, or running the `mysql` client or other external programs.

## Consistency

The specifications and implementation must remain consistent.

When there is a conflict between implementation and specification, treat the specification as the source of truth until it is intentionally updated.
