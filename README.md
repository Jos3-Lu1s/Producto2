# AsistQR

PWA de control de asistencia con QR y geolocalización. El alumno escanea el QR del evento y su asistencia se registra con hora y ubicación; si no hay conexión, se guarda en el dispositivo y se envía al recuperarla.

**Stack:** Node.js + Express 5, SQLite (better-sqlite3), EJS, Tailwind CSS 4, Service Worker + IndexedDB.

## Requisitos

- Node.js **22.9** o superior
- npm

## Levantar el proyecto

```bash
npm install
npm start
```

## Estructura

```
server/
  index.js            Servidor Express y vista de lista
  db.js               Esquema SQLite y evento de prueba
  rutas/              API de eventos y asistencias
  vistas/lista.ejs    Lista de asistencia (renderizada en servidor)
  estilos/entrada.css Fuente de Tailwind
public/               PWA: páginas, Service Worker (sw.js), manifest, IndexedDB (bd.js)
postman/              Colección de la API
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/eventos` | Lista de eventos |
| POST | `/api/eventos` | Crea un evento (`nombre`, `lugar`, `fecha`) |
| PUT | `/api/eventos/:id` | Modifica un evento |
| DELETE | `/api/eventos/:id` | Elimina un evento y sus asistencias |
| GET | `/api/eventos/:id/qr` | Código del evento y QR (data URL PNG) |
| POST | `/api/asistencias` | Registra asistencia (`token`, `matricula`, `nombre`, `escaneadaEn`, `latitud?`, `longitud?`) |
| GET | `/eventos/:id/lista` | Lista de asistencia en HTML |
