// El modelo físico de la agenda en MongoDB. Es un script de mongosh:
//   mongosh agenda modelo_fisico_mongodb.js
// Se ejecuta en una base vacía (si una colección ya existe, se detiene).
//
// Dos colecciones, contacto y grupo, más contador para los números.
// La tabla intermedia contacto_grupo no existe: cada contacto guarda dentro
// la lista de sus grupos, con su rol en cada uno (documento incrustado).

// La intercalación (español, fuerza 1) no distingue mayúsculas ni tildes:
// «Amigos» = «amigos» en el nombre único, y «Díaz» se ordena junto a «Diaz».
const sinMayusculasNiTildes = { locale: "es", strength: 1 };

db.createCollection("grupo", {
  collation: sinMayusculasNiTildes,
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "nombre", "color"],
      properties: {
        _id: { bsonType: "number" },
        nombre: { bsonType: "string", minLength: 1, maxLength: 50 },
        descripcion: { bsonType: ["string", "null"] },
        // MongoDB no tiene DEFAULT: la aplicación pone 'gris' si no se elige (Regla 4).
        color: { enum: ["rojo", "verde", "azul", "gris"] },
      },
    },
  },
});

// No hay dos grupos que se llamen igual (Regla 4).
db.grupo.createIndex({ nombre: 1 }, { unique: true, name: "grupo_nombre_unico" });

db.createCollection("contacto", {
  collation: sinMayusculasNiTildes,
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "nombre", "es_favorito", "fecha_registro", "grupos"],
      properties: {
        _id: { bsonType: "number" },
        nombre: { bsonType: "string", minLength: 1, maxLength: 100 },
        telefono: { bsonType: ["string", "null"], maxLength: 20 },
        correo: { bsonType: ["string", "null"], maxLength: 255 },
        es_favorito: { bsonType: "bool" },
        // Solo el día, como texto AAAA-MM-DD (Regla 3).
        fecha_registro: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        // Los grupos del contacto, con su rol en cada uno (Regla 5).
        grupos: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["grupo_id"],
            properties: {
              grupo_id: { bsonType: "number" },
              rol: { bsonType: ["string", "null"], maxLength: 50 },
            },
          },
        },
      },
    },
    // Regla 3: la fecha nunca es posterior a hoy en Lima. $$NOW es la hora del
    // servidor, y se evalúa en cada inserción y en cada actualización.
    $expr: {
      $lte: [
        "$fecha_registro",
        { $dateToString: { date: "$$NOW", format: "%Y-%m-%d", timezone: "America/Lima" } },
      ],
    },
  },
});

// No hay dos contactos con el mismo correo (Regla 1). El índice es parcial:
// solo cuenta los correos de texto, así varios contactos pueden no tener correo.
db.contacto.createIndex(
  { correo: 1 },
  { unique: true, name: "contacto_correo_unico", partialFilterExpression: { correo: { $type: "string" } } },
);

// Un número por colección: la aplicación pide el siguiente con $inc, como un AUTO_INCREMENT.
db.createCollection("contador");

// ======================================================================
// DATOS INICIALES: documentos que la base trae al crearse
// ======================================================================

db.grupo.insertMany([
  { _id: 1, nombre: "Familia", descripcion: "Padres, hermanos y primos.", color: "rojo" },
  { _id: 2, nombre: "Trabajo", descripcion: "Compañeros de la oficina.", color: "azul" },
  { _id: 3, nombre: "Amigos", descripcion: null, color: "gris" },
]);

// Ana está en Familia y en Trabajo, con un rol distinto en cada uno.
db.contacto.insertMany([
  {
    _id: 1, nombre: "Ana Torres", telefono: "987654321", correo: "ana@correo.pe",
    es_favorito: true, fecha_registro: "2026-01-15",
    grupos: [{ grupo_id: 1, rol: "prima" }, { grupo_id: 2, rol: "compañera" }],
  },
  {
    _id: 2, nombre: "Luis Ramos", telefono: "912345678", correo: null,
    es_favorito: false, fecha_registro: "2026-03-02",
    grupos: [{ grupo_id: 2, rol: "jefe" }],
  },
  {
    _id: 3, nombre: "Carla Díaz", telefono: null, correo: "carla@correo.pe",
    es_favorito: false, fecha_registro: "2026-05-20",
    grupos: [{ grupo_id: 3, rol: null }],
  },
]);

// El último número usado en cada colección.
db.contador.insertMany([
  { _id: "grupo", valor: 3 },
  { _id: "contacto", valor: 3 },
]);
