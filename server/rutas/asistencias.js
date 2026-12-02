const express = require('express');
const { db } = require('../db');

const router = express.Router();

// 5 minutos en milisegundos
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000; // Margen para relojes de dispositivo adelantados, para que fechas absurdas como el año 2099 no se registren.

// true si el valor es un texto que no está vacío (los espacios solos cuentan como vacío).
const esTexto = (valor) => {
  if (typeof valor !== 'string') return false;
  if (valor.trim() === '') return false;
  return true;
};

// true si el valor es una coordenada válida. La ubicación es opcional,
// así que un valor que no viene (null o undefined) también se acepta.
const esCoordenada = (valor) => {
  if (valor === null || valor === undefined) return true;
  if (typeof valor !== 'number') return false;
  if (!Number.isFinite(valor)) return false; // Descarta NaN e Infinity.
  return true;
};

// true si el valor es una fecha válida que no está más de 5 min en el futuro.
const esHoraEscaneo = (valor) => {
  if (!esTexto(valor)) return false;
  const milisegundos = Date.parse(valor); // NaN si el texto no es una fecha.
  if (Number.isNaN(milisegundos)) return false;
  if (milisegundos > Date.now() + TOLERANCIA_FUTURO_MS) return false;
  return true;
};

// Registra la asistencia de un alumno con el código del QR.
router.post('/', (req, res) => {
  const { token, matricula, nombre, latitud, longitud, escaneadaEn } = req.body ?? {};

  if (
    !esTexto(token) || !esTexto(matricula) || !esTexto(nombre) ||
    !esCoordenada(latitud) || !esCoordenada(longitud) || !esHoraEscaneo(escaneadaEn)
  ) {
    return res.status(400).json({
      error: 'datos_invalidos',
      mensaje: 'token, matricula, nombre y escaneadaEn son obligatorios; latitud y longitud son números o null.',
    });
  }

  // El código del QR identifica al evento.
  const evento = db.prepare('SELECT id, nombre FROM eventos WHERE token = ?').get(token.trim().toUpperCase());
  if (!evento) {
    return res.status(404).json({
      error: 'token_invalido',
      mensaje: 'El código no corresponde a ningún evento.',
    });
  }

  // Un alumno solo se registra una vez por evento.
  const repetida = db
    .prepare('SELECT id FROM asistencias WHERE evento_id = ? AND matricula = ?')
    .get(evento.id, matricula.trim());
  if (repetida) {
    return res.status(409).json({
      error: 'ya_registrado',
      mensaje: 'Ya tienes asistencia registrada en este evento.',
    });
  }

  const info = db
    .prepare(`INSERT INTO asistencias (evento_id, matricula, nombre, latitud, longitud, escaneada_en, registrada_en)
              VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(
      evento.id,
      matricula.trim(),
      nombre.trim(),
      latitud ?? null,
      longitud ?? null,
      new Date(escaneadaEn).toISOString(),
      new Date().toISOString()
    );

  const asistencia = db.prepare('SELECT * FROM asistencias WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ asistencia, evento: { nombre: evento.nombre } });
});

module.exports = router;
