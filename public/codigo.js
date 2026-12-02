// Código común de todas las páginas.

// Evita que un texto escrito por el usuario se interprete como HTML al usar innerHTML.
const escapar = (texto) => {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
};

// Registro del Service Worker.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").then(
      function (registration) {
        console.log("ServiceWorker registrado con alcance: ", registration.scope);
      },
      function (err) {
        console.log("Falló el registro del ServiceWorker: ", err);
      }
    );
  });

  // El Service Worker avisa que regresó la conexión.
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data === "sync-data") enviarPendientes();
  });
}

// Pide el permiso de notificaciones (botón de Home) y oculta el botón al responder.
const activarNotificaciones = async () => {
  await Notification.requestPermission();
  mostrarBotonNotificaciones();
};

// El botón solo se ve si el navegador soporta notificaciones y aún no se ha respondido el permiso.
const mostrarBotonNotificaciones = () => {
  const boton = document.querySelector("#btnNotificaciones");
  if (!boton) return;
  boton.hidden = !("Notification" in window) || Notification.permission !== "default";
};

// Muestra una notificación con el Service Worker (así funciona también en Android).
// Sin soporte o sin permiso no hace nada.
const notificar = async (titulo, cuerpo) => {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.ready;
  registration.showNotification(titulo, { body: cuerpo, icon: "/img/icono-192.png" });
};

// Asistencias guardadas sin conexión. Si el dato está dañado se toma como lista vacía.
const leerPendientes = () => {
  try {
    return JSON.parse(localStorage.getItem("pendientes")) || [];
  } catch (error) {
    return [];
  }
};

// Pide al Service Worker que avise cuando regrese la conexión (solo navegadores con Background Sync).
const RegistrarSync = async () => {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.ready;
  if (!registration.sync) return;
  await registration.sync.register("sync-data");
  console.log("Sync registrado");
};

let enviando = false;

// Envía las asistencias pendientes y actualiza su estado en el historial.
const enviarPendientes = async () => {
  const pendientes = leerPendientes();
  if (enviando || pendientes.length === 0) return;
  enviando = true;

  const historial = await Listar();
  const procesados = [];
  let enviadas = 0;

  for (const pendiente of pendientes) {
    const { idLocal, ...data } = pendiente;
    try {
      const respuesta = await fetch("/api/asistencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (respuesta.status >= 500) continue; // Falla del servidor: se reintenta después.

      const resultado = await respuesta.json();
      const registro = historial.find((r) => r.id === idLocal);
      if (respuesta.status === 201) {
        enviadas++;
        if (registro) {
          registro.estado = "registrada";
          registro.evento = resultado.evento.nombre;
        }
      } else if (registro) {
        registro.estado = "rechazada"; // Código inválido o ya registrado.
      }
      if (registro) await Modificar(registro);
      procesados.push(idLocal);
    } catch (error) {
      // Sin conexión: se queda en la lista.
    }
  }

  // Se vuelve a leer por si se agregó una pendiente mientras se enviaban.
  const quedan = leerPendientes().filter((p) => !procesados.includes(p.idLocal));
  localStorage.setItem("pendientes", JSON.stringify(quedan));
  enviando = false;

  if (enviadas > 0) {
    notificar("Asistencias sincronizadas", `Se enviaron ${enviadas} asistencia(s) pendiente(s).`);
  }

  // Si el historial está abierto, se vuelve a pintar.
  if (typeof mostrarHistorial === "function") mostrarHistorial();
  return enviadas;
};

// Respaldo para navegadores sin Background Sync, y al abrir cualquier página.
window.addEventListener("online", enviarPendientes);
window.addEventListener("load", () => {
  mostrarBotonNotificaciones();
  if (navigator.onLine) enviarPendientes();
});
