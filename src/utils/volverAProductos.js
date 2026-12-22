// Recuerda desde qué listado de Productos (filtros, búsqueda, orden, página y scroll)
// se entró a un producto, para volver al mismo lugar después de editarlo.
const CLAVE = "productos_vuelta";

const leer = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE)) || null;
  } catch {
    return null;
  }
};

const escribir = (valor) => {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(valor));
  } catch { /* sin sessionStorage */ }
};

// Se llama al salir del listado (Ver detalle, Agregar producto).
export const recordarListadoProductos = (search) => {
  escribir({ search: search || "", scrollY: window.scrollY || 0, restaurar: false });
};

// Ruta del listado tal como estaba (con los filtros en la URL).
export const rutaListadoProductos = () => `/productos${leer()?.search || ""}`;

// Al volver (guardar o el botón Productos): pide que el listado restaure el scroll.
export const volverAListadoProductos = (navigate) => {
  const vuelta = leer();
  if (vuelta) escribir({ ...vuelta, restaurar: true });
  navigate(rutaListadoProductos());
};

export const marcarRestaurarScroll = () => {
  const vuelta = leer();
  if (vuelta) escribir({ ...vuelta, restaurar: true });
};

// El listado lo consume una sola vez al montarse: devuelve el scroll a restaurar o null.
export const tomarScrollARestaurar = (search) => {
  const vuelta = leer();
  if (!vuelta?.restaurar) return null;
  escribir({ ...vuelta, restaurar: false });
  return vuelta.search === (search || "") ? vuelta.scrollY : null;
};
