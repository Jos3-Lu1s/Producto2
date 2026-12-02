const videoCamara = document.querySelector("#pantalla");
let stream = null;
let lector = null;

// Tonos de la respuesta bajo "Registrar asistencia": colores e ícono por defecto.
const EXITO = { clases: "bg-exito-suave text-exito", icono: "fa-check-circle" };
const AVISO = { clases: "bg-aviso-suave text-aviso", icono: "fa-wifi" };
const ERROR = { clases: "bg-error-suave text-error", icono: "fa-exclamation-circle" };

// Muestra la respuesta con el color del tono y su ícono (o el que se indique).
const mostrarResp = (texto, tono, icono = tono.icono) => {
  const resp = document.querySelector("#resp");
  resp.innerHTML = `<span class="text-xl leading-none"><i class="fa ${icono} fa-fw" aria-hidden="true"></i></span><span>${escapar(texto)}</span>`;
  resp.className = `flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm leading-snug ${tono.clases}`;
};

// Apagada: ícono sobre fondo oscuro. Encendida: el video con las esquinas del visor encima.
const mostrarCamara = (encendida) => {
  videoCamara.classList.toggle("hidden", !encendida);
  document.querySelector("#visor").classList.toggle("hidden", !encendida);
  document.querySelector("#camaraApagada").classList.toggle("hidden", encendida);
};

// Prellenar matrícula y nombre con lo guardado la última vez.
const alumno = JSON.parse(localStorage.getItem("alumno") || "{}");
document.querySelector("#matricula").value = alumno.matricula || "";
document.querySelector("#nombre").value = alumno.nombre || "";

const encender = async () => {
  if (stream) apagar();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment"
      },
      audio: false
    });
    videoCamara.srcObject = stream;
    await videoCamara.play();
    mostrarCamara(true);
    lector = setInterval(leerQR, 300);
  } catch (err) {
    mostrarResp("No se pudo usar la cámara. Escribe el código a mano.", ERROR, "fa-stop-circle");
  }
};

const apagar = () => {
  clearInterval(lector);
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  videoCamara.srcObject = null;
  mostrarCamara(false);
};

// Dibuja el cuadro actual del video en el canvas y busca un QR en él.
const leerQR = () => {
  if (!stream || videoCamara.videoWidth === 0) return;
  const tela = document.querySelector("#lienzo");
  const dibujo = tela.getContext("2d", { willReadFrequently: true });
  tela.width = videoCamara.videoWidth;
  tela.height = videoCamara.videoHeight;
  dibujo.drawImage(videoCamara, 0, 0, tela.width, tela.height);

  const imagen = dibujo.getImageData(0, 0, tela.width, tela.height);
  const qr = jsQR(imagen.data, imagen.width, imagen.height);
  if (qr && qr.data) {
    document.querySelector("#codigo").value = qr.data;
    apagar();
    registrar();
  }
};

// Ubicación actual, o null si el alumno la niega o tarda más de 10 s.
const obtenerUbicacion = () => {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitud: pos.coords.latitude, longitud: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 10000 }
    );
  });
};

const registrar = async () => {
  // La hora que vale es la del escaneo, aunque el envío ocurra después.
  const escaneadaEn = new Date().toISOString();
  const matricula = document.querySelector("#matricula").value.trim();
  const nombre = document.querySelector("#nombre").value.trim();
  const token = document.querySelector("#codigo").value.trim().toUpperCase();

  if (!matricula || !nombre || !token) {
    return mostrarResp("Escribe tu matrícula, tu nombre y el código del evento.", ERROR);
  }
  localStorage.setItem("alumno", JSON.stringify({ matricula, nombre }));

  mostrarResp("Obteniendo ubicación...", AVISO, "fa-crosshairs");
  const ubicacion = await obtenerUbicacion();

  const data = {
    token,
    matricula,
    nombre,
    latitud: ubicacion ? ubicacion.latitud : null,
    longitud: ubicacion ? ubicacion.longitud : null,
    escaneadaEn,
  };

  if (!navigator.onLine) return guardarPendiente(data);

  try {
    const respuesta = await fetch("/api/asistencias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resultado = await respuesta.json();

    if (respuesta.status === 201) {
      await Agregar({ token, evento: resultado.evento.nombre, fecha: escaneadaEn, estado: "registrada" });
      const sinUbicacion = ubicacion ? "" : " (sin ubicación)";
      mostrarResp(`Asistencia registrada en "${resultado.evento.nombre}"${sinUbicacion}.`, EXITO);
      notificar("Asistencia registrada", `Evento: ${resultado.evento.nombre}`);
      document.querySelector("#codigo").value = "";
    } else {
      mostrarResp(resultado.mensaje, ERROR);
    }
  } catch (error) {
    await guardarPendiente(data);
  }
};

// Sin conexión: se guarda en el historial como pendiente y en LocalStorage para enviarla después.
const guardarPendiente = async (data) => {
  const idLocal = await Agregar({ token: data.token, evento: null, fecha: data.escaneadaEn, estado: "pendiente" });
  const pendientes = leerPendientes();
  pendientes.push({ idLocal, ...data });
  localStorage.setItem("pendientes", JSON.stringify(pendientes));
  await RegistrarSync();

  mostrarResp("Sin conexión. Tu asistencia se guardó y se enviará al volver la conexión.", AVISO);
  notificar("Guardada sin conexión", "Tu asistencia se enviará cuando regrese la conexión.");
  document.querySelector("#codigo").value = "";
};
