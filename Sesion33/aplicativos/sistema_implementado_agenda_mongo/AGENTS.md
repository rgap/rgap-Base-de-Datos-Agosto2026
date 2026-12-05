# Agent Instructions

## Source of Truth

Before modifying the application, read:

1. `specs/1_context.md`
2. `specs/2_requirements.md`
3. `specs/3_technical_spec.md`
4. `specs/modelo_fisico_mongodb.js`

These files define the problem and scope, the expected behavior, technical conventions, and database structure of the project. What is out of scope is listed at the end of section 3 of `specs/1_context.md`.

`specs/modelo_logico.dbml` defines the portable logical model; the mongosh script implements it in MongoDB: two collections (`contacto` with its groups embedded, and `grupo`), a `$jsonSchema` validator, unique indexes and a `contador` collection for the numeric ids.

## Rules

- Implement only functionality defined in `specs/2_requirements.md`.
- Follow the technical conventions defined in `specs/3_technical_spec.md`.
- Keep the implementation consistent with `specs/modelo_fisico_mongodb.js`.
- Do not invent features, requirements, entities, or business rules.
- Do not implement functionality explicitly marked as out of scope.
- Keep the implementation simple and proportional to the project.
- Avoid unnecessary dependencies and architectural layers.
- Prefer existing project patterns before introducing new ones.

## Database

- Fundamental data constraints defined in `specs/modelo_fisico_mongodb.js` must be enforced by the database whenever technically possible.
- Application validation may complement database constraints but must not replace them.
- Do not modify the database structure unless required by the specifications.
- The rule that the registration date is never in the future is enforced by the `$expr` with `$$NOW` in the `contacto` validator; do not remove it or replace it with application-only checks.
- MongoDB has no defaults and no foreign keys: the application sets the defaults (today's date, not favorite, gray color) and checks that a group exists before adding it to a contact.
- A contact is in the same group only once (Regla 5). A unique index cannot enforce this inside an array: keep the single atomic `updateOne` with the filter `"grupos.grupo_id": { $ne: grupo_id }` and `$push`. Do not replace it with a read followed by a write.
- Deleting a group is `deleteOne` plus `updateMany` with `$pull` (Regla 6), without a transaction: a standalone MongoDB does not support multi-document transactions. Do not add transactions or require a replica set.
- Ids are numbers taken from the `contador` collection with `nextId` (`findOneAndUpdate` and `$inc`), not `ObjectId`, so the API stays the same as in the MySQL version.
- `fecha_registro` is a `AAAA-MM-DD` string, not a `Date`: the validator's `$expr` compares it as text.
- Both collections use the collation `{ locale: "es", strength: 1 }`: unique names and sorting ignore case and accents. Keep it on new indexes and queries that sort or compare names.
- The application never creates collections: `checkSchema` answers `503` if any of `contacto`, `grupo` or `contador` is missing, because a collection created by a write has no validator or indexes.
- Database errors (121 «Document failed validation», 11000 duplicate key) are translated to a `400` with a readable message through `run` in `backend/db/database.js`.

## Data Model

`specs/modelo_conceptual.dbml` and `specs/modelo_logico.dbml` are the same as in the relational version: they describe what data exists, not how MongoDB stores it. The logical model keeps the `contacto_grupo` table, which the physical model embeds in `contacto.grupos`.

If a change only affects how MongoDB stores the data (validator, indexes, embedding), update only `specs/modelo_fisico_mongodb.js`.

If the data itself changes (entities, fields, relationships, rules):

- Update `specs/modelo_fisico_mongodb.js`.
- Update `specs/modelo_logico.dbml`, and `specs/modelo_conceptual.dbml` if it affects entities or relationships.

They must remain consistent.

## Conventions

- File, function and variable names are in English; database names (`contacto`, `fecha_registro`, …) and API fields stay in Spanish, as in the specs.
- Code comments and every text the user sees are in Spanish.

## Running and Checking

There are no automated tests. After a change, check it by running the app (see `README.md`):

- `npm run db:crear` in `backend/` applies `specs/modelo_fisico_mongodb.js` to an empty database with `mongosh`; «Reiniciar datos» in the app drops the three collections and runs the same script through the driver in `backend/db/reset.js`, without `mongosh`. Keep the script limited to `db.createCollection(...)` and `db.<collection>.<method>(...)` so both ways keep working.
- `npm run dev` in `backend/` (API on port 3000) and in `frontend/` (interface on port 5173).
- `npm run build` in `frontend/` must succeed.

The same app is deployed to Vercel (see `README.md` and the «Despliegue en Vercel» section of `specs/3_technical_spec.md`): `vercel.json` uses `builds` to run `backend/server.js` (which exports the Express app) as a serverless function and to build `frontend/` as a static site. Do not add code that only works with a long-running server, such as `app.listen` outside the `VERCEL` check, in-memory state shared between requests, writing files, or running `mongosh` or other external programs.

## Specification Changes

If product behavior, scope, business rules, or acceptance criteria change:

- Update `specs/2_requirements.md`.

If reusable technical conventions, technologies, or project structure change:

- Update `specs/3_technical_spec.md`.

If the database structure changes, follow the Data Model section above.

## Consistency

The specifications and implementation must remain consistent.

When there is a conflict between implementation and specification, treat the specification as the source of truth until it is intentionally updated.
