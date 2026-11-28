import api from "./auth.service.js";

export const getConfiguracion = () => api.get("/api/configuracion");
export const updateConfiguracion = (data) => api.put("/api/configuracion", data);
// Información pública y estado del bot de ventas (solo admin).
export const getInfoPublica = () => api.get("/api/configuracion/info-publica");
export const aplicarPrecioPinturaATodas = (precioPinturaM2) =>
  api.post("/api/configuracion/aplicar-precio-pintura", { precioPinturaM2 });
