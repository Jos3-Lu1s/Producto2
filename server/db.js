const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Database = require('better-sqlite3');

const RUTA_BD = path.join(__dirname, 'data', 'asistqr.db');

// Fechas en ISO 8601 UTC. Borrar un evento borra sus asistencias.
// escaneada_en es la hora del escaneo en el dispositivo; registrada_en, la de llegada al servidor.
const ESQUEMA = `
CREATE TABLE IF NOT EXISTS eventos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT NOT NULL,
  lugar      TEXT NOT NULL,
  fecha      TEXT NOT NULL,
  token      TEXT NOT NULL UNIQUE,
  creado_en  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS asistencias (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id      INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  matricula      TEXT NOT NULL,
  nombre         TEXT NOT NULL,
  latitud        REAL,
  longitud       REAL,
  escaneada_en   TEXT NOT NULL,
  registrada_en  TEXT NOT NULL,
  UNIQUE (evento_id, matricula)
);
`;

// Sin 0/O/1/I para que el código se pueda escribir a mano sin confusiones.
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Código de 6 caracteres que va dentro del QR del evento.
const generarToken = () => {
  let token = '';
  for (let i = 0; i < 6; i++) {
    token += ALFABETO[crypto.randomInt(ALFABETO.length)];
  }
  return token;
};

fs.mkdirSync(path.dirname(RUTA_BD), { recursive: true });
const db = new Database(RUTA_BD);
db.pragma('foreign_keys = ON'); // SQLite no aplica ON DELETE CASCADE sin esto.
db.exec(ESQUEMA);

// Inserta un evento con su token y devuelve su id.
const insertarEvento = ({ nombre, lugar, fecha }) => {
  const info = db
    .prepare('INSERT INTO eventos (nombre, lugar, fecha, token, creado_en) VALUES (?, ?, ?, ?, ?)')
    .run(nombre, lugar, fecha, generarToken(), new Date().toISOString());
  return Number(info.lastInsertRowid);
};

// Evento de prueba para la demo, solo si no hay ninguno.
const { total } = db.prepare('SELECT COUNT(*) AS total FROM eventos').get();
if (total === 0) {
  insertarEvento({ nombre: 'Evento de prueba', lugar: 'Aula 5A', fecha: new Date().toISOString() });
  console.log('Se creó el evento de prueba.');
}

module.exports = { db, insertarEvento };
