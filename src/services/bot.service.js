import api from "./auth.service.js";

// Bandeja de conversaciones del bot de ventas (solo admin). Endpoints de /api/bot.
export const getConversaciones = ({ estado, canal, limite = 100 } = {}) =>
  api.get("/api/bot/conversaciones", { params: { estado, canal, limite } });
export const getConversacion = (id) => api.get(`/api/bot/conversaciones/${id}`);
export const devolverConversacionAlBot = (id) => api.post(`/api/bot/conversaciones/${id}/devolver-al-bot`);
export const pasarConversacionAHumano = (id) => api.post(`/api/bot/conversaciones/${id}/pasar-a-humano`);
// Borra la conversación y sus mensajes solo en Costify (no toca Instagram).
export const eliminarConversacion = (id) => api.delete(`/api/bot/conversaciones/${id}`);

// Anuncios e historias desde los que escribieron, y el producto de cada uno.
export const getOrigenes = () => api.get("/api/bot/origenes");
export const asignarProductosOrigen = (id, productos) => api.put(`/api/bot/origenes/${id}`, { productos });
export const eliminarOrigen = (id) => api.delete(`/api/bot/origenes/${id}`);
