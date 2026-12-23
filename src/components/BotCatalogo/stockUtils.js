/** Convierte lo escrito en el input de stock a un entero >= 0, o null si no es válido. */
export const parseStock = (texto) => {
  const t = String(texto ?? "").trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
};
