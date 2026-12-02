// Texto, colores e ícono de la etiqueta de cada estado del historial.
const ESTADOS = {
  registrada: { texto: "Registrada", clases: "bg-exito-suave text-exito", icono: "fa-check" },
  pendiente: { texto: "Pendiente de envío", clases: "bg-aviso-suave text-aviso", icono: "fa-clock-o" },
  rechazada: { texto: "Rechazada", clases: "bg-error-suave text-error", icono: "fa-times" },
};

// Lee el historial de IndexedDB y genera una tarjeta por registro, del más reciente al más viejo.
const mostrarHistorial = async () => {
  const lista = document.querySelector("#lista");
  const registros = await Listar();

  if (registros.length === 0) {
    lista.innerHTML = `
      <div class="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-borde bg-white px-6 py-14 text-center text-tenue lg:col-span-2 lg:rounded-xl lg:py-18">
        <span class="flex size-13 items-center justify-center rounded-[14px] bg-marca-suave text-[28px] text-marca"><i class="fa fa-history" aria-hidden="true"></i></span>
        <p class="text-[15px] font-medium">Aún no tienes asistencias.</p>
      </div>`;
    return;
  }

  registros.sort((a, b) => b.fecha.localeCompare(a.fecha));
  lista.innerHTML = registros.map((registro) => {
    const estado = ESTADOS[registro.estado];
    return `
      <article class="flex flex-col gap-1 rounded-xl border border-linea bg-white px-4 py-3.5 lg:gap-1.5 lg:px-5 lg:py-4.5">
        <div class="flex items-start justify-between gap-2 lg:gap-3">
          <h2 class="text-[15px] font-semibold lg:text-base">${escapar(registro.evento || `Código ${registro.token}`)}</h2>
          <span class="flex shrink-0 items-center gap-1 rounded-full px-2.25 py-0.75 text-xs font-semibold ${estado.clases}">
            <i class="fa ${estado.icono}" aria-hidden="true"></i>${estado.texto}
          </span>
        </div>
        <p class="text-sm text-tenue">
          ${new Date(registro.fecha).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      </article>
    `;
  }).join("");
};

mostrarHistorial();
