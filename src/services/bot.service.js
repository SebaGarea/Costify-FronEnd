import api from "./auth.service.js";

// Bandeja de conversaciones del bot de ventas (solo admin). Endpoints de /api/bot.
export const getConversaciones = ({ estado, canal, limite = 100 } = {}) =>
  api.get("/api/bot/conversaciones", { params: { estado, canal, limite } });
export const getConversacion = (id) => api.get(`/api/bot/conversaciones/${id}`);
export const devolverConversacionAlBot = (id) => api.post(`/api/bot/conversaciones/${id}/devolver-al-bot`);
export const pasarConversacionAHumano = (id) => api.post(`/api/bot/conversaciones/${id}/pasar-a-humano`);
