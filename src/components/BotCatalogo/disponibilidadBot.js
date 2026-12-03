// Copia de disponibilidad() del backend (src/dtos/productoPublico.dto.js), solo para la vista
// previa mientras se escribe. Al guardar, el catálogo se recarga con el texto que arma el back,
// que es el que usa el bot. Si cambia uno, cambiar el otro.

const numero = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));
const dias = (n) => (n === 1 ? "1 día" : `${n} días`);

export const disponibilidadBot = ({ stock, diasEntregaConStock, diasFabricacion } = {}) => {
  const s = numero(stock);
  if (Number.isFinite(s) && s > 0) {
    const e = numero(diasEntregaConStock);
    const diasEntrega = Number.isFinite(e) && e >= 0 ? e : 2;
    return diasEntrega <= 1 ? "En stock, con despacho inmediato." : `En stock, se despacha en ${dias(diasEntrega)}.`;
  }
  const f = numero(diasFabricacion);
  if (Number.isFinite(f) && f > 0) return `Sin stock por ahora: se fabrica a pedido en ${dias(f)}.`;
  return "Sin stock por ahora: se fabrica a pedido; el plazo lo confirma una persona.";
};

export const formatoPrecio = (precio) =>
  precio === null || precio === undefined ? "A consultar" : `$ ${Number(precio).toLocaleString("es-AR")}`;

export const ETIQUETAS_FALTANTES = {
  descripcion: "Sin descripción",
  precio: "Sin precio",
  foto: "Sin foto",
  diasFabricacion: "Sin días de fabricación",
};

export const ETIQUETAS_AVISOS = {
  variante: "Falta la variante",
};

export const AYUDA_FALTANTES = {
  descripcion: "El bot no tiene qué contar del producto.",
  precio: "El bot va a decir que el precio es a consultar.",
  foto: "El bot no puede mandar una foto.",
  diasFabricacion: "Sin stock, el bot no sabe cuánto tarda en fabricarse.",
  variante: "Hay varios productos de este modelo: sin la variante el bot no los distingue.",
};
