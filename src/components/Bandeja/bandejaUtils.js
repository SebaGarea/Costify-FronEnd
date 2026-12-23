// Reglas de presentación de la Bandeja del bot. Sin React: se prueban con `npm test`.

export const HORAS_VOLVER_AL_BOT = 24; // igual al default del back (BOT_HORAS_VOLVER_AL_BOT)

export const ESTADOS = {
  humano: { label: "Esperando a una persona", corto: "Persona", color: "orange" },
  bot: { label: "Atiende el bot", corto: "Bot", color: "teal" },
};

export const MOTIVOS = {
  pide_humano: "Pidió hablar con una persona",
  a_medida: "Trabajo a medida",
  reclamo: "Reclamo",
  compra: "Quiere comprar o señar",
  fuera_de_alcance: "Consulta que el bot no sabe responder",
  no_resuelto: "El bot no pudo resolverlo",
  palabra_clave: "Pidió una persona o un reclamo",
  mensaje_no_texto: "Mandó un audio, video o archivo",
  error_ia: "Falló la IA",
  error_envio: "No se pudo enviar la respuesta",
  respuesta_humana: "Respondió una persona desde la app",
  manual: "Pasada a una persona desde Costify",
  limite_mensajes: "Mandó demasiados mensajes seguidos",
};

export const motivoTexto = (motivo) => (motivo ? MOTIVOS[motivo] || "Necesita una persona" : "");

export const CANALES = { instagram: "Instagram", messenger: "Messenger", whatsapp: "WhatsApp" };
export const canalTexto = (canal) => CANALES[canal] || canal || "";

/** Quién es el cliente: "Nombre (@usuario)", o el que tenga. Sin datos, algo que al menos lo distinga. */
export const nombreCuenta = (c) => {
  const nombre = String(c?.nombre ?? "").trim();
  const usuario = String(c?.usuario ?? "").trim().replace(/^@/, "");
  if (nombre && usuario) return `${nombre} (@${usuario})`;
  if (usuario) return `@${usuario}`;
  if (nombre) return nombre;
  const id = String(c?.clienteId ?? "");
  return id ? `Cliente de ${canalTexto(c?.canal) || "la red"} ···${id.slice(-4)}` : "Cliente sin nombre";
};

/** Link al perfil de Instagram del cliente (solo si se conoce el usuario). */
export const linkPerfil = (c) => {
  const usuario = String(c?.usuario ?? "").trim().replace(/^@/, "");
  return c?.canal === "instagram" && /^[\w.]+$/.test(usuario) ? `https://www.instagram.com/${usuario}/` : "";
};

export const sinTildes = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const aMs = (f) => {
  const t = f ? new Date(f).getTime() : NaN;
  return Number.isNaN(t) ? null : t;
};

/** "ahora", "hace 5 min", "hace 3 h", "hace 2 días". */
export const tiempoRelativo = (fecha, ahora = Date.now()) => {
  const t = aMs(fecha);
  if (t === null) return "";
  const min = Math.floor(Math.max(0, aMs(ahora) - t) / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  return `hace ${dias} ${dias === 1 ? "día" : "días"}`;
};

/**
 * Horas que faltan para que una conversación en manos de una persona vuelva sola al bot.
 * Cuenta desde la derivación o desde la última respuesta humana. null si no aplica.
 */
export const horasParaVolverAlBot = (conversacion, ahora = Date.now(), horas = HORAS_VOLVER_AL_BOT) => {
  if (!conversacion || conversacion.estado !== "humano" || !horas) return null;
  const ultima = Math.max(aMs(conversacion.derivadaEn) ?? 0, aMs(conversacion.ultimaRespuestaHumana) ?? 0);
  if (!ultima) return null;
  return Math.max(0, horas - (aMs(ahora) - ultima) / 3600000);
};

export const textoVueltaAlBot = (conversacion, ahora = Date.now(), horas = HORAS_VOLVER_AL_BOT) => {
  const h = horasParaVolverAlBot(conversacion, ahora, horas);
  if (h === null) return "";
  if (h <= 0) return "Vuelve al bot en unos minutos";
  if (h < 1) return "Vuelve sola al bot en menos de 1 h";
  return `Vuelve sola al bot en ~${Math.ceil(h)} h si nadie responde`;
};

export const contarPorEstado = (conversaciones = []) => {
  const c = { humano: 0, bot: 0, todas: conversaciones.length };
  conversaciones.forEach((x) => {
    if (x.estado in c) c[x.estado] += 1;
  });
  return c;
};

/** Filtra por estado ("todas" = sin filtro) y por texto (nombre, resumen, motivo, canal). */
export const filtrarConversaciones = (conversaciones = [], { estado = "todas", busqueda = "" } = {}) => {
  const q = sinTildes(busqueda.trim());
  return conversaciones.filter(
    (c) =>
      (estado === "todas" || c.estado === estado) &&
      (!q || sinTildes(`${nombreCuenta(c)} ${c.resumen} ${motivoTexto(c.motivoDerivacion)} ${canalTexto(c.canal)}`).includes(q))
  );
};

/** Las que esperan a una persona primero (las más viejas arriba: llevan más tiempo esperando); el resto, más recientes primero. */
export const ordenarBandeja = (conversaciones = []) => {
  const t = (c, campo) => aMs(c[campo]) ?? 0;
  const esperando = conversaciones.filter((c) => c.estado === "humano").sort((a, b) => t(a, "derivadaEn") - t(b, "derivadaEn"));
  const resto = conversaciones.filter((c) => c.estado !== "humano").sort((a, b) => t(b, "ultimaActividad") - t(a, "ultimaActividad"));
  return [...esperando, ...resto];
};

export const ROLES_MENSAJE = {
  cliente: { label: "Cliente", lado: "izquierda" },
  bot: { label: "Bot", lado: "derecha" },
  humano: { label: "Persona", lado: "derecha" },
};

export const textoMensaje = (m) => {
  const t = String(m?.texto ?? "").trim();
  if (t) return t;
  const tipos = { imagen: "Imagen", audio: "Audio", video: "Video", sticker: "Sticker", ubicacion: "Ubicación", otro: "Archivo" };
  return m?.tipo && m.tipo !== "texto" ? `[${tipos[m.tipo] || "Archivo"}]` : "";
};

export const mensajeDeError = (err, porDefecto) =>
  err?.response?.status === 403
    ? "Solo un administrador puede ver la bandeja del bot."
    : err?.response?.data?.mensaje || err?.response?.data?.error || porDefecto;

/** Texto de la confirmación antes de borrar. Deja claro que solo se borra en Costify. */
export const textoConfirmarEliminar = (conversacion) => {
  const quien = conversacion?.nombre || conversacion?.usuario ? nombreCuenta(conversacion) : "este cliente";
  const canal = canalTexto(conversacion?.canal) || "el canal";
  return `Se borra la conversación con ${quien} y todos sus mensajes de Costify. En ${canal} no se borra nada. Si el cliente vuelve a escribir, se arma una conversación nueva con el bot. No se puede deshacer.`;
};

/** La lista sin la conversación eliminada (no muta la original). */
export const quitarConversacion = (conversaciones = [], id) => conversaciones.filter((c) => c._id !== id);

/** Texto del globito de la barra superior: vacío si no hay nadie esperando, "99+" si son muchas. */
export const textoAvisoBandeja = (cantidad) => {
  const n = Math.trunc(Number(cantidad));
  if (!Number.isFinite(n) || n <= 0) return "";
  return n > 99 ? "99+" : String(n);
};
