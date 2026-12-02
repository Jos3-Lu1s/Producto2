const url = "/api/eventos";
let eventos = [];

// Mensaje bajo el formulario: palomita verde si salió bien, círculo rojo si hubo error. Vacío, se oculta.
const mostrarMensaje = (texto, error = false) => {
  const mensaje = document.querySelector("#mensaje");
  const icono = error ? "fa-exclamation-circle" : "fa-check-circle";
  mensaje.innerHTML = texto ? `<span class="text-lg"><i class="fa ${icono}" aria-hidden="true"></i></span>${escapar(texto)}` : "";
  mensaje.className = `flex items-center gap-2 text-[13px] font-medium empty:hidden ${error ? "text-error" : "text-exito"}`;
};

// Franja sobre la lista: aviso ámbar sin conexión o error rojo si no se pudo cargar. Sin texto, se oculta.
const mostrarAviso = (texto, error = false) => {
  const aviso = document.querySelector("#aviso");
  const icono = error ? "fa-exclamation-circle" : "fa-wifi";
  aviso.innerHTML = texto ? `<span class="text-xl"><i class="fa ${icono}" aria-hidden="true"></i></span>${texto}` : "";
  aviso.className = `flex items-center gap-2.5 rounded-[10px] px-3.5 py-2.5 text-sm font-medium empty:hidden ${error ? "bg-error-suave text-error" : "bg-aviso-suave text-aviso"}`;
};

// Marca el formulario como "Nuevo evento" o, con borde y lápiz, como "Editar evento".
const modoFormulario = (editando) => {
  document.querySelector("#tituloForm").innerHTML = editando
    ? `<span class="text-xl text-marca"><i class="fa fa-pencil" aria-hidden="true"></i></span>Editar evento`
    : "Nuevo evento";
  const formulario = document.querySelector("#formulario");
  formulario.classList.toggle("border-linea", !editando);
  formulario.classList.toggle("border-marca", editando);
  formulario.classList.toggle("ring-3", editando);
  formulario.classList.toggle("ring-marca-suave", editando);
};

// Fecha ISO del servidor a valor de <input type="datetime-local"> en hora local.
const aFechaLocal = (iso) => {
  const fecha = new Date(iso);
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().slice(0, 16);
};

// Pide los eventos al servidor y genera una tarjeta por cada uno.
const cargarEventos = async () => {
  try {
    const respuesta = await fetch(url);
    eventos = await respuesta.json();
  } catch (error) {
    mostrarAviso("No se pudieron cargar los eventos.", true);
    return;
  }
  mostrarAviso(navigator.onLine ? "" : "Sin conexión: se muestran los datos guardados.");

  const lista = document.querySelector("#lista");
  if (eventos.length === 0) {
    lista.innerHTML = `
      <div class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-borde bg-white px-6 py-16 text-center text-tenue">
        <span class="flex size-13 items-center justify-center rounded-[14px] bg-marca-suave text-[28px] text-marca"><i class="fa fa-calendar" aria-hidden="true"></i></span>
        <p class="text-[15px] font-medium">No hay eventos.</p>
      </div>`;
    return;
  }
  // En móvil los botones van en 4 columnas con el ícono encima; en escritorio, en fila.
  const boton = "flex h-13 flex-col items-center justify-center gap-0.5 rounded-lg text-xs lg:h-8.5 lg:flex-row lg:gap-1.5 lg:px-3 lg:text-[13px]";
  const secundario = `${boton} border border-borde font-medium hover:bg-fondo`;
  lista.innerHTML = eventos.map((evento) => `
    <article class="flex flex-col gap-1 rounded-[14px] border border-linea bg-white p-4 lg:flex-row lg:items-start lg:gap-6 lg:rounded-xl lg:px-6 lg:py-5.5">
      <div class="flex min-w-0 flex-1 flex-col gap-1 lg:gap-1.5">
        <h3 class="text-base font-semibold lg:text-[17px]">${escapar(evento.nombre)}</h3>
        <p class="text-sm text-tenue">${escapar(evento.lugar)} · ${new Date(evento.fecha).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</p>
        <div class="mt-3 grid grid-cols-4 gap-1.5 lg:mt-2.5 lg:flex lg:flex-wrap lg:gap-2">
          <button type="button" onclick="verQR(${evento.id})" class="${boton} bg-marca font-semibold text-white hover:bg-marca/90">
            <span class="text-xl lg:text-lg"><i class="fa fa-qrcode" aria-hidden="true"></i></span>Ver QR
          </button>
          <a href="/eventos/${evento.id}/lista" target="_blank" class="${secundario}">
            <span class="text-xl lg:text-lg"><i class="fa fa-external-link" aria-hidden="true"></i></span>Lista
          </a>
          <button type="button" onclick="editar(${evento.id})" class="${secundario}">
            <span class="text-xl lg:text-lg"><i class="fa fa-pencil" aria-hidden="true"></i></span>Editar
          </button>
          <button type="button" onclick="eliminar(${evento.id})" class="${boton} border border-error-borde font-medium text-error hover:bg-error-suave">
            <span class="text-xl lg:text-lg"><i class="fa fa-trash" aria-hidden="true"></i></span>Eliminar
          </button>
        </div>
      </div>
      <!-- Aquí aparece el QR al tocar "Ver QR": a la derecha en escritorio, debajo en móvil. -->
      <div id="qr-${evento.id}" class="empty:hidden"></div>
    </article>
  `).join("");
};

// Crea el evento si no hay id; si lo hay, lo modifica.
const guardar = async () => {
  if (!navigator.onLine) return mostrarMensaje("Necesitas conexión para guardar.", true);

  const id = document.querySelector("#id").value;
  const fecha = document.querySelector("#fecha").value;
  const data = {
    nombre: document.querySelector("#nombre").value,
    lugar: document.querySelector("#lugar").value,
    fecha: fecha ? new Date(fecha).toISOString() : "",
  };

  try {
    const respuesta = await fetch(id ? `${url}/${id}` : url, {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resultado = await respuesta.json();
    if (!respuesta.ok) return mostrarMensaje(resultado.mensaje, true);

    limpiar();
    mostrarMensaje(id ? "Evento modificado." : "Evento creado.");
    cargarEventos();
  } catch (error) {
    mostrarMensaje("Necesitas conexión para guardar.", true);
  }
};

// Llena el formulario con los datos del evento.
const editar = (id) => {
  const evento = eventos.find((e) => e.id === id);
  document.querySelector("#id").value = evento.id;
  document.querySelector("#nombre").value = evento.nombre;
  document.querySelector("#lugar").value = evento.lugar;
  document.querySelector("#fecha").value = aFechaLocal(evento.fecha);
  modoFormulario(true);
  mostrarMensaje("");
  window.scrollTo(0, 0);
};

const limpiar = () => {
  document.querySelector("#id").value = "";
  document.querySelector("#nombre").value = "";
  document.querySelector("#lugar").value = "";
  document.querySelector("#fecha").value = "";
  modoFormulario(false);
  mostrarMensaje("");
};

const eliminar = async (id) => {
  if (!navigator.onLine) return mostrarMensaje("Necesitas conexión para eliminar.", true);
  if (!confirm("¿Eliminar el evento y todas sus asistencias?")) return;

  try {
    await fetch(`${url}/${id}`, { method: "DELETE" });
    mostrarMensaje("Evento eliminado.");
    cargarEventos();
  } catch (error) {
    mostrarMensaje("Necesitas conexión para eliminar.", true);
  }
};

// Pide el QR al servidor y lo muestra dentro de la tarjeta.
const verQR = async (id) => {
  const contenedor = document.querySelector(`#qr-${id}`);
  try {
    const respuesta = await fetch(`${url}/${id}/qr`);
    const { token, qr } = await respuesta.json();
    contenedor.innerHTML = `
      <div class="mt-2.5 flex flex-col items-center gap-2.5 rounded-xl border border-linea bg-[oklch(0.985_0.003_85)] p-4 lg:mt-0 lg:gap-2 lg:rounded-[10px] lg:p-3">
        <img src="${qr}" alt="QR del evento" class="size-60 rounded [image-rendering:pixelated] lg:size-38">
        <span class="pl-[0.22em] font-mono text-[28px] font-semibold tracking-[0.22em] lg:pl-[0.2em] lg:text-[22px] lg:tracking-[0.2em]">${token}</span>
      </div>`;
  } catch (error) {
    contenedor.innerHTML = `
      <div class="mt-2.5 flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-borde px-4 py-5 text-center text-sm leading-snug text-tenue lg:mt-0 lg:h-51.5 lg:w-44.5 lg:flex-col lg:rounded-[10px] lg:p-4 lg:text-[13px]">
        <span class="text-xl lg:text-[28px]"><i class="fa fa-wifi" aria-hidden="true"></i></span>Necesitas conexión para ver este QR.
      </div>`;
  }
};

cargarEventos();
