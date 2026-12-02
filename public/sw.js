// Caché estático: archivos esenciales que se guardan al instalar el Service Worker.
const CACHE_ESTATICO = "estatico-v3";
// Caché dinámico: lo que se va consultando mientras se usa la app.
const CACHE_DINAMICO = "dinamico-v3";

const ESTATICOS = [
  "/splash.html",
  "/index.html",
  "/manifest.json",
  "/codigo.js",
  "/bd.js",
  "/paginas/eventos.html",
  "/paginas/eventos.js",
  "/paginas/escanear.html",
  "/paginas/escanear.js",
  "/paginas/historial.html",
  "/paginas/historial.js",
  "/css/estilos.css",
  "/vendor/jsQR.js",
  "/img/logo.svg",
  "/img/icono-192.png",
  "/img/icono-512.png",
  "/vendor/font-awesome/css/font-awesome.min.css",
  "/vendor/font-awesome/fonts/fontawesome-webfont.woff2",
  "/vendor/fuentes/public-sans-latin-400-normal.woff2",
  "/vendor/fuentes/public-sans-latin-500-normal.woff2",
  "/vendor/fuentes/public-sans-latin-600-normal.woff2",
  "/vendor/fuentes/public-sans-latin-700-normal.woff2",
  "/vendor/fuentes/ibm-plex-mono-latin-500-normal.woff2",
  "/vendor/fuentes/ibm-plex-mono-latin-600-normal.woff2",
];

// Cualquier cambio en el SW dispara la instalacion, pero eso no quiere decir que se activa automaticamente
self.addEventListener("install", (event) => {
  console.log("Se instala la nueva versión del SW.");
  event.waitUntil(
    caches.open(CACHE_ESTATICO).then((kchs) => {
      return kchs.addAll(ESTATICOS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log("Se activa la nueva versión del SW.");
  // Borra los cachés de versiones anteriores.
  event.waitUntil(
    caches.keys().then((nombres) => {
      return Promise.all(
        nombres
          .filter((nombre) => nombre !== CACHE_ESTATICO && nombre !== CACHE_DINAMICO)
          .map((nombre) => caches.delete(nombre))
      );
    })
  );
});

self.addEventListener("sync", (event) => {
  console.log("Regresó la conexión");
  console.log(event.tag);
  // El SW no puede leer LocalStorage: le pide a la página que envíe los pendientes.
  if (event.tag === "sync-data") {
    event.waitUntil(SolicitarEnvioData());
  }
});

const SolicitarEnvioData = async () => {
  const clientes = await clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  if (clientes && clientes.length) {
    clientes[0].postMessage("sync-data");
  }
};

// Pide a la red y guarda una copia en el caché dinámico.
const redYGuardar = (request) => {
  return fetch(request).then((resp) => {
    const copia = resp.clone();
    caches.open(CACHE_DINAMICO).then((kch) => kch.put(request, copia));
    return resp;
  });
};

self.addEventListener("fetch", (event) => {
  // POST, PUT y DELETE van directo a la red.
  if (event.request.method !== "GET") return;

  // Solo se atiende lo del propio origen; extensiones (chrome-extension://) y externos se ignoran.
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // API: red primero; sin red, la última copia guardada.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      redYGuardar(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Archivos de la app: caché primero; si no está, red.
  event.respondWith(
    caches.match(event.request).then((resp) => {
      return resp || redYGuardar(event.request);
    })
  );
});
