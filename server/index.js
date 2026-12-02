const path = require('node:path');
const express = require('express');
const { db } = require('./db');
const rutasEventos = require('./rutas/eventos');
const rutasAsistencias = require('./rutas/asistencias');

const PORT = process.env.PORT || 3000;
const ZONA = 'America/Mexico_City';
const SINCRONIZADA_MS = 60 * 1000;

const app = express();

// Vista generada en el servidor.
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'vistas'));

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public'))); // Archivos de la PWA.

app.use('/api/eventos', rutasEventos);
app.use('/api/asistencias', rutasAsistencias);

// Lista de asistencia de un evento: el servidor ordena, cuenta y da formato antes de enviar el HTML.
app.get('/eventos/:id/lista', (req, res) => {
  const evento = db.prepare('SELECT * FROM eventos WHERE id = ?').get(req.params.id);
  if (!evento) return res.status(404).type('text').send('Evento no encontrado');

  const asistencias = db
    .prepare('SELECT * FROM asistencias WHERE evento_id = ?')
    .all(evento.id)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((a) => ({
      matricula: a.matricula,
      nombre: a.nombre,
      hora: new Date(a.escaneada_en).toLocaleTimeString('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' }),
      // Llegó más de 1 min después del escaneo: se envió al recuperar la conexión.
      sincronizada: Date.parse(a.registrada_en) - Date.parse(a.escaneada_en) > SINCRONIZADA_MS,
      mapa: a.latitud === null ? null : `https://www.google.com/maps?q=${a.latitud},${a.longitud}`,
    }));

  res.render('lista', {
    evento,
    fecha: new Date(evento.fecha).toLocaleString('es-MX', { timeZone: ZONA, dateStyle: 'long', timeStyle: 'short' }),
    total: asistencias.length,
    conUbicacion: asistencias.filter((a) => a.mapa).length,
    sincronizadas: asistencias.filter((a) => a.sincronizada).length,
    asistencias,
  });
});

// ponemos a escuchar peticiones
app.listen(PORT, () => {
  console.log(`AsistQR escuchando en http://localhost:${PORT}`);
});
