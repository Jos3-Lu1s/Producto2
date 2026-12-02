const express = require('express');
const QRCode = require('qrcode');
const { db, insertarEvento } = require('../db');

const router = express.Router();

const buscarEvento = (id) =>
  db.prepare('SELECT id, nombre, lugar, fecha, token FROM eventos WHERE id = ?').get(id);

const noEncontrado = (res) =>
  res.status(404).json({ error: 'evento_no_encontrado', mensaje: 'El evento no existe.' });

// true si el valor es un texto que no está vacío (los espacios solos cuentan como vacío).
const esTexto = (valor) => {
  if (typeof valor !== 'string') return false;
  if (valor.trim() === '') return false;
  return true;
};

// Revisa el cuerpo de POST y PUT. Devuelve los datos limpios o null si falta algo.
const validarEvento = ({ nombre, lugar, fecha } = {}) => {
  if (!esTexto(nombre) || !esTexto(lugar) || !esTexto(fecha) || Number.isNaN(Date.parse(fecha))) {
    return null;
  }
  return { nombre: nombre.trim(), lugar: lugar.trim(), fecha: new Date(fecha).toISOString() };
};

const datosInvalidos = (res) =>
  res.status(400).json({
    error: 'datos_invalidos',
    mensaje: 'nombre, lugar y fecha son obligatorios.',
  });

// Lista de eventos ordenada por fecha.
router.get('/', (req, res) => {
  res.json(db.prepare('SELECT id, nombre, lugar, fecha, token FROM eventos ORDER BY fecha').all());
});

// Crea un evento.
router.post('/', (req, res) => {
  const datos = validarEvento(req.body);
  if (!datos) return datosInvalidos(res);
  const id = insertarEvento(datos);
  res.status(201).json(buscarEvento(id));
});

// Modifica un evento.
router.put('/:id', (req, res) => {
  if (!buscarEvento(req.params.id)) return noEncontrado(res);
  const datos = validarEvento(req.body);
  if (!datos) return datosInvalidos(res);
  db.prepare('UPDATE eventos SET nombre = ?, lugar = ?, fecha = ? WHERE id = ?')
    .run(datos.nombre, datos.lugar, datos.fecha, req.params.id);
  res.json(buscarEvento(req.params.id));
});

// Elimina un evento y sus asistencias.
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM eventos WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return noEncontrado(res);
  res.status(204).end();
});

// Código del evento y su QR como imagen (data URL PNG).
router.get('/:id/qr', async (req, res) => {
  const evento = buscarEvento(req.params.id);
  if (!evento) return noEncontrado(res);
  const qr = await QRCode.toDataURL(evento.token, { width: 300, margin: 2 });
  res.json({ token: evento.token, qr });
});

module.exports = router;
