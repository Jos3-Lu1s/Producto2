// Historial de asistencias guardado en el dispositivo con IndexedDB.

const abrirBD = async () => {
  return new Promise((exito, fallo) => {
    const refBD = indexedDB.open("DBasistqr", 1);

    refBD.onupgradeneeded = (event) => {
      let BD = event.target.result;

      if (!BD.objectStoreNames.contains("historial")) {
        BD.createObjectStore("historial", {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    };
    refBD.onsuccess = (event) => {
      exito(event.target.result);
    };
    refBD.onerror = (event) => {
      fallo(event.target.error);
    };
  });
};

// Agrega un registro y resuelve con el id que le asignó IndexedDB.
const Agregar = async (dato) => {
  const BD = await abrirBD();
  return new Promise((resolve, reject) => {
    const tran = BD.transaction("historial", "readwrite");
    const tabla = tran.objectStore("historial");
    const resp = tabla.add(dato);
    tran.oncomplete = () => {
      resolve(resp.result);
    };
    tran.onerror = () => {
      reject(tran.error);
    };
  });
};

// Devuelve todos los registros.
const Listar = async () => {
  const BD = await abrirBD();
  return new Promise((resolve, reject) => {
    const tran = BD.transaction("historial", "readonly");
    const tabla = tran.objectStore("historial");
    const resp = tabla.getAll();
    resp.onsuccess = () => {
      resolve(resp.result);
    };
    resp.onerror = () => {
      reject(resp.error);
    };
  });
};

// Reemplaza un registro existente (mismo id).
const Modificar = async (dato) => {
  const BD = await abrirBD();
  return new Promise((resolve, reject) => {
    const tran = BD.transaction("historial", "readwrite");
    const tabla = tran.objectStore("historial");
    tabla.put(dato);
    tran.oncomplete = () => {
      resolve();
    };
    tran.onerror = () => {
      reject(tran.error);
    };
  });
};
