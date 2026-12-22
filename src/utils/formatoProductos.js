// Formatos de visualización para productos. No cambian lo que se guarda en la base.

// "portones corredizos" → "Portones Corredizos". Solo sube la primera letra de cada
// palabra; el resto queda como está (así "MDF" no se vuelve "Mdf").
export const tituloPalabras = (texto) =>
  String(texto ?? "")
    .trim()
    .replace(/(^|[\s\-/(.,])(\p{Ll})/gu, (_, sep, letra) => sep + letra.toLocaleUpperCase("es"));

// Clave para comparar sin acentos, mayúsculas ni espacios de más: "Portón " = "porton".
export const claveTexto = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

// Precio con dos decimales como mucho (el precio de una plantilla se calcula y puede
// traer muchos decimales). Devuelve número; si no es un número válido, devuelve lo mismo.
export const redondearPrecio = (valor) => {
  if (valor === "" || valor === null || valor === undefined) return valor;
  const n = Number(valor);
  if (!Number.isFinite(n)) return valor;
  return Math.round(n * 100) / 100;
};

// Para mostrar: separador de miles y hasta dos decimales.
export const formatoPrecio = (valor) =>
  Number(valor || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
