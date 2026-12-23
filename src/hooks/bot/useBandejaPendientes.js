import { useCallback, useEffect, useState } from "react";
import { getConversaciones } from "../../services/bot.service.js";

const REFRESCO_MS = 30 * 1000; // igual que la Bandeja

/**
 * Cuántas conversaciones del bot esperan a una persona, para el aviso de la barra superior.
 * Se actualiza solo (cada 30 s con la pestaña visible, y al volver a ella o cambiar de pantalla).
 * `disponible` es false si el usuario no puede ver la Bandeja (403/401): ahí no se muestra el ícono.
 */
export const useBandejaPendientes = (refrescarCon) => {
  const [pendientes, setPendientes] = useState(0);
  const [disponible, setDisponible] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const { data } = await getConversaciones({ estado: "humano", limite: 100 });
      setPendientes(Array.isArray(data) ? data.filter((c) => !c.estado || c.estado === "humano").length : 0);
      setDisponible(true);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) setDisponible(false);
      // Otros errores (sin red, 5xx): se conserva el último número y se reintenta.
    }
  }, []);

  useEffect(() => {
    cargar();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") cargar();
    }, REFRESCO_MS);
    const alVolver = () => document.visibilityState === "visible" && cargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [cargar, refrescarCon]);

  return { pendientes, disponible };
};
