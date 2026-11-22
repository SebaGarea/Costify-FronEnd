import { forwardRef, useEffect, useRef, useState } from "react";
import { Input } from "@chakra-ui/react";

// Campo de dinero en formato argentino mientras se escribe: 10.000,83
// - "." separa miles (lo pone solo) y "," separa decimales (máximo 2).
// - El punto del teclado numérico también sirve como coma decimal.
// - Hacia afuera entrega el número "crudo" (10000.83) en e.target.value, así
//   reemplaza a un <Input type="number"> sin tocar la lógica de quien lo usa.

const miles = (digitos) => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Texto tipeado -> { texto formateado, valor crudo }
const normalizar = (texto) => {
  let t = String(texto ?? "");
  // Un "." recién tipeado al final (teclado numérico) se toma como coma decimal.
  if (!t.includes(",") && t.endsWith(".")) t = `${t.slice(0, -1)},`;
  const coma = t.indexOf(",");
  const entero = (coma === -1 ? t : t.slice(0, coma)).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const decimales = coma === -1 ? null : t.slice(coma + 1).replace(/\D/g, "").slice(0, 2);
  if (!entero && decimales === null) return { texto: "", crudo: "" };
  const ent = entero || "0";
  return {
    texto: miles(ent) + (decimales === null ? "" : `,${decimales}`),
    crudo: ent + (decimales ? `.${decimales}` : ""),
  };
};

// Valor crudo (número o "10000.83") -> texto formateado
const desdeCrudo = (valor) => {
  if (valor === "" || valor === null || valor === undefined) return "";
  const n = Number(valor);
  if (!Number.isFinite(n)) return "";
  const [ent, dec] = String(Math.abs(Math.round(n * 100) / 100)).split(".");
  return miles(ent) + (dec ? `,${dec}` : "");
};

const crudoDe = (texto) => normalizar(texto).crudo;

export const MoneyInput = forwardRef(({ value, onChange, ...rest }, ref) => {
  const [texto, setTexto] = useState(() => desdeCrudo(value));
  const inputRef = useRef(null);
  const caretRef = useRef(null);

  // Si el valor cambia desde afuera (reset, precarga), se reformatea.
  useEffect(() => {
    const actual = crudoDe(texto);
    const externo = value === null || value === undefined ? "" : String(value);
    if (Number(actual || 0) !== Number(externo || 0) || (externo === "" && actual !== "")) {
      setTexto(desdeCrudo(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Mantener el cursor en su lugar aunque se agreguen o saquen puntos de miles.
  useEffect(() => {
    const el = inputRef.current;
    if (!el || caretRef.current === null || document.activeElement !== el) return;
    const objetivo = caretRef.current;
    let pos = 0;
    let vistos = 0;
    while (pos < texto.length && vistos < objetivo) {
      if (/[\d,]/.test(texto[pos])) vistos += 1;
      pos += 1;
    }
    el.setSelectionRange(pos, pos);
    caretRef.current = null;
  }, [texto]);

  const handleChange = (e) => {
    let crudoTexto = e.target.value;
    const cursor = e.target.selectionStart ?? crudoTexto.length;
    const { inputType = "", data } = e.nativeEvent || {};
    if (!crudoTexto.includes(",")) {
      if (data === "." && cursor > 0 && crudoTexto[cursor - 1] === ".") {
        // Punto tipeado (teclado numérico) -> coma decimal.
        crudoTexto = `${crudoTexto.slice(0, cursor - 1)},${crudoTexto.slice(cursor)}`;
      } else if (!inputType.startsWith("delete")) {
        // Pegado tipo "10000.83" o "1500.5": un solo punto con 1-2 decimales.
        const m = crudoTexto.match(/^(\d*)\.(\d{1,2})$/);
        if (m) crudoTexto = `${m[1]},${m[2]}`;
      }
    }
    // Cuántos dígitos/comas hay antes del cursor (el "." final cuenta como coma).
    const antes = crudoTexto.slice(0, cursor);
    caretRef.current =
      cursor >= crudoTexto.length
        ? Infinity // escribiendo al final: el cursor queda al final
        : (antes.match(/[\d,]/g) || []).length;
    const { texto: nuevo, crudo } = normalizar(crudoTexto);
    setTexto(nuevo);
    onChange?.({ ...e, target: { ...e.target, value: crudo } });
  };

  return (
    <Input
      ref={(el) => {
        inputRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0,00"
      {...rest}
      value={texto}
      onChange={handleChange}
    />
  );
});

MoneyInput.displayName = "MoneyInput";
