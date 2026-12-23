import test from "node:test";
import assert from "node:assert/strict";
import {
  HORAS_VOLVER_AL_BOT,
  contarPorEstado,
  filtrarConversaciones,
  horasParaVolverAlBot,
  linkPerfil,
  motivoTexto,
  nombreCuenta,
  ordenarBandeja,
  quitarConversacion,
  textoConfirmarEliminar,
  textoMensaje,
  textoVueltaAlBot,
  tiempoRelativo,
} from "./bandejaUtils.js";

const ahora = new Date("2026-12-23T12:00:00Z").getTime();
const hace = (horas) => new Date(ahora - horas * 3600000).toISOString();
const conv = (id, extra) => ({ _id: id, estado: "humano", canal: "instagram", nombre: "Ana", resumen: "", derivadaEn: hace(1), ultimaActividad: hace(1), ...extra });

test("el plazo del front coincide con el default del back (24 h)", () => {
  assert.equal(HORAS_VOLVER_AL_BOT, 24);
});

test("tiempoRelativo", () => {
  assert.equal(tiempoRelativo(hace(0), ahora), "ahora");
  assert.equal(tiempoRelativo(new Date(ahora - 5 * 60000), ahora), "hace 5 min");
  assert.equal(tiempoRelativo(hace(3), ahora), "hace 3 h");
  assert.equal(tiempoRelativo(hace(24), ahora), "hace 1 día");
  assert.equal(tiempoRelativo(hace(72), ahora), "hace 3 días");
  assert.equal(tiempoRelativo(null, ahora), "");
  assert.equal(tiempoRelativo("fecha rota", ahora), "");
});

test("horasParaVolverAlBot: cuenta desde la derivación o la última respuesta humana", () => {
  assert.equal(Math.round(horasParaVolverAlBot(conv("a", { derivadaEn: hace(4) }), ahora)), 20);
  assert.equal(Math.round(horasParaVolverAlBot(conv("b", { derivadaEn: hace(30), ultimaRespuestaHumana: hace(2) }), ahora)), 22);
  assert.equal(horasParaVolverAlBot(conv("c", { derivadaEn: hace(40) }), ahora), 0);
});

test("horasParaVolverAlBot: null si está con el bot, no tiene fechas o el plazo es 0", () => {
  assert.equal(horasParaVolverAlBot(conv("a", { estado: "bot" }), ahora), null);
  assert.equal(horasParaVolverAlBot(conv("b", { derivadaEn: null }), ahora), null);
  assert.equal(horasParaVolverAlBot(conv("c"), ahora, 0), null);
  assert.equal(horasParaVolverAlBot(null, ahora), null);
});

test("textoVueltaAlBot", () => {
  assert.equal(textoVueltaAlBot(conv("a", { derivadaEn: hace(4) }), ahora), "Vuelve sola al bot en ~20 h si nadie responde");
  assert.equal(textoVueltaAlBot(conv("b", { derivadaEn: hace(23.5) }), ahora), "Vuelve sola al bot en menos de 1 h");
  assert.equal(textoVueltaAlBot(conv("c", { derivadaEn: hace(30) }), ahora), "Vuelve al bot en unos minutos");
  assert.equal(textoVueltaAlBot(conv("d", { estado: "bot" }), ahora), "");
});

test("contarPorEstado", () => {
  const r = contarPorEstado([conv("a"), conv("b"), conv("c", { estado: "bot" })]);
  assert.deepEqual(r, { humano: 2, bot: 1, todas: 3 });
  assert.deepEqual(contarPorEstado(), { humano: 0, bot: 0, todas: 0 });
});

test("filtrarConversaciones: por estado y por texto sin tildes ni mayúsculas", () => {
  const lista = [
    conv("a", { nombre: "Ángela", motivoDerivacion: "compra" }),
    conv("b", { nombre: "Beto", estado: "bot" }),
    conv("c", { nombre: "Carla", resumen: "Quiere una mesa a medida", motivoDerivacion: "a_medida" }),
  ];
  assert.deepEqual(filtrarConversaciones(lista, { estado: "humano" }).map((c) => c._id), ["a", "c"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas" }).map((c) => c._id), ["a", "b", "c"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas", busqueda: "angela" }).map((c) => c._id), ["a"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas", busqueda: "MEDIDA" }).map((c) => c._id), ["c"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas", busqueda: "señar" }).map((c) => c._id), ["a"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "bot", busqueda: "carla" }), []);
});

test("ordenarBandeja: primero las que esperan a una persona (la más vieja arriba), después el resto por actividad", () => {
  const lista = [
    conv("bot-nueva", { estado: "bot", ultimaActividad: hace(1) }),
    conv("humana-nueva", { derivadaEn: hace(2) }),
    conv("bot-vieja", { estado: "bot", ultimaActividad: hace(9) }),
    conv("humana-vieja", { derivadaEn: hace(10) }),
  ];
  assert.deepEqual(ordenarBandeja(lista).map((c) => c._id), ["humana-vieja", "humana-nueva", "bot-nueva", "bot-vieja"]);
  assert.deepEqual(lista[0]._id, "bot-nueva", "no muta la lista original");
});

test("motivoTexto cubre los motivos del back y tiene un valor por defecto", () => {
  ["pide_humano", "a_medida", "reclamo", "compra", "fuera_de_alcance", "no_resuelto", "palabra_clave", "mensaje_no_texto", "error_ia", "error_envio", "respuesta_humana", "manual", "limite_mensajes"].forEach((m) =>
    assert.notEqual(motivoTexto(m), "Necesita una persona", m)
  );
  assert.equal(motivoTexto("desconocido"), "Necesita una persona");
  assert.equal(motivoTexto(null), "");
});

test("textoMensaje: muestra el texto o un marcador para audio, imagen, etc.", () => {
  assert.equal(textoMensaje({ texto: "  Hola  " }), "Hola");
  assert.equal(textoMensaje({ texto: "", tipo: "audio" }), "[Audio]");
  assert.equal(textoMensaje({ texto: "", tipo: "imagen" }), "[Imagen]");
  assert.equal(textoMensaje({ texto: "", tipo: "texto" }), "");
});

test("textoConfirmarEliminar: nombra al cliente, aclara que solo se borra en Costify y que no se puede deshacer", () => {
  const t = textoConfirmarEliminar({ nombre: "Laura", canal: "instagram" });
  assert.match(t, /Laura/);
  assert.match(t, /de Costify/);
  assert.match(t, /En Instagram no se borra nada/);
  assert.match(t, /No se puede deshacer/);
  assert.match(textoConfirmarEliminar({ canal: "whatsapp" }), /este cliente/);
  assert.match(textoConfirmarEliminar(null), /este cliente/);
});

test("quitarConversacion saca solo la elegida y no muta la lista", () => {
  const lista = [conv("a"), conv("b"), conv("c")];
  assert.deepEqual(quitarConversacion(lista, "b").map((c) => c._id), ["a", "c"]);
  assert.equal(lista.length, 3);
  assert.deepEqual(quitarConversacion(lista, "no-esta").map((c) => c._id), ["a", "b", "c"]);
  assert.deepEqual(quitarConversacion(undefined, "a"), []);
});

test("nombreCuenta: nombre y @usuario, o el que haya, o algo que distinga al cliente", () => {
  assert.equal(nombreCuenta({ nombre: "Laura Pérez", usuario: "laura.p" }), "Laura Pérez (@laura.p)");
  assert.equal(nombreCuenta({ usuario: "@laura.p" }), "@laura.p");
  assert.equal(nombreCuenta({ nombre: " Laura " }), "Laura");
  assert.equal(nombreCuenta({ canal: "instagram", clienteId: "17841400000001234" }), "Cliente de Instagram ···1234");
  assert.equal(nombreCuenta({}), "Cliente sin nombre");
  assert.equal(nombreCuenta(null), "Cliente sin nombre");
});

test("linkPerfil: solo para Instagram con un usuario válido", () => {
  assert.equal(linkPerfil({ canal: "instagram", usuario: "laura.p" }), "https://www.instagram.com/laura.p/");
  assert.equal(linkPerfil({ canal: "instagram", usuario: "@laura_p" }), "https://www.instagram.com/laura_p/");
  assert.equal(linkPerfil({ canal: "whatsapp", usuario: "laura" }), "");
  assert.equal(linkPerfil({ canal: "instagram" }), "");
  assert.equal(linkPerfil({ canal: "instagram", usuario: "x/../evil" }), "");
});

test("la búsqueda encuentra por @usuario y por nombre", () => {
  const lista = [conv("a", { nombre: "Laura", usuario: "laura.p" }), conv("b", { nombre: "", usuario: "tallerjuan" })];
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas", busqueda: "@laura" }).map((c) => c._id), ["a"]);
  assert.deepEqual(filtrarConversaciones(lista, { estado: "todas", busqueda: "taller" }).map((c) => c._id), ["b"]);
});

test("el texto de eliminar usa el nombre y @usuario del cliente", () => {
  assert.match(textoConfirmarEliminar({ nombre: "Laura", usuario: "laura.p", canal: "instagram" }), /Laura \(@laura\.p\)/);
  assert.match(textoConfirmarEliminar({ usuario: "laura.p", canal: "instagram" }), /@laura\.p/);
});

test("textoAvisoBandeja: vacío sin pendientes, número o 99+", async () => {
  const { textoAvisoBandeja } = await import("./bandejaUtils.js");
  assert.equal(textoAvisoBandeja(0), "");
  assert.equal(textoAvisoBandeja(undefined), "");
  assert.equal(textoAvisoBandeja(-3), "");
  assert.equal(textoAvisoBandeja(3), "3");
  assert.equal(textoAvisoBandeja(99), "99");
  assert.equal(textoAvisoBandeja(100), "99+");
});
