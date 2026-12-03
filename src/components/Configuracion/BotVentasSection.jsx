import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Switch,
  Text,
  Textarea,
  Tooltip,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { getInfoPublica, updateConfiguracion } from "../../services/configuracion.service.js";

// Mismos límites que el backend (ConfiguracionSchema).
const MAX_SECCION = 2000;
const MAX_PREGUNTA = 200;
const MAX_RESPUESTA = 1000;
const MAX_FAQ = 30;

const SECCIONES = [
  { key: "envios", label: "Envíos y zonas", ayuda: "Zonas, costos y plazos de envío.", ejemplo: "Ej: CABA $8.000, GBA $12.000, interior por transporte a convenir. Despachamos en 48 h hábiles." },
  { key: "formasPago", label: "Formas de pago", ayuda: "Efectivo, transferencia, Mercado Pago, cuotas…", ejemplo: "Ej: Efectivo, transferencia o Mercado Pago (hasta 3 cuotas sin interés)." },
  { key: "sena", label: "Seña", ayuda: "Cuánto se pide y cuándo.", ejemplo: "Ej: Para trabajos a medida pedimos una seña del 50% al confirmar." },
  { key: "retiro", label: "Retiro", ayuda: "Dónde y en qué horario se puede retirar.", ejemplo: "Ej: Se puede retirar por el taller en Ituzaingó, de lunes a viernes de 9 a 17." },
  { key: "garantia", label: "Garantía", ayuda: "Qué cubre y por cuánto tiempo.", ejemplo: "Ej: 6 meses por defectos de fabricación." },
  { key: "horarioAtencion", label: "Horario de atención", ayuda: "Cuándo responde una persona.", ejemplo: "Ej: Lunes a viernes de 9 a 18, sábados de 9 a 13." },
];

const CANALES = [
  { key: "instagram", label: "Instagram" },
  { key: "messenger", label: "Messenger" },
  { key: "whatsapp", label: "WhatsApp" },
];

const INFO_VACIA = { ...Object.fromEntries(SECCIONES.map((s) => [s.key, ""])), faq: [] };

const mensajeDeError = (err, porDefecto) =>
  err?.response?.data?.mensaje || err?.response?.data?.error || porDefecto;

/** Sección "Bot de ventas" de Configuración. Solo se muestra a admins (el back también lo exige). */
export const BotVentasSection = () => {
  const toast = useToast();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const faqBg = useColorModeValue("gray.50", "gray.900");

  const [cargando, setCargando] = useState(true);
  const [info, setInfo] = useState(INFO_VACIA);
  const [guardada, setGuardada] = useState(INFO_VACIA); // lo último guardado, para saber si hay cambios
  const [botActivo, setBotActivo] = useState(false);
  const [canales, setCanales] = useState({ instagram: false, messenger: false, whatsapp: false });
  const [guardando, setGuardando] = useState(false);
  const [interruptorGuardando, setInterruptorGuardando] = useState(null);

  useEffect(() => {
    let activo = true;
    getInfoPublica()
      .then(({ data }) => {
        if (!activo) return;
        const inicial = { ...INFO_VACIA, ...data.infoPublica };
        setInfo(inicial);
        setGuardada(inicial);
        setBotActivo(data.botActivo);
        setCanales(data.botActivoPorCanal);
      })
      .catch((err) => {
        toast({ status: "error", title: "No se pudo cargar el bot de ventas", description: mensajeDeError(err), isClosable: true });
      })
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [toast]);

  const hayCambios = JSON.stringify(info) !== JSON.stringify(guardada);

  // Los interruptores se guardan al tocarlos. Si falla, vuelven a como estaban.
  const cambiarInterruptor = async (clave, valor) => {
    const anteriorBot = botActivo;
    const anteriorCanales = canales;
    const body = clave === "botActivo" ? { botActivo: valor } : { botActivoPorCanal: { [clave]: valor } };
    if (clave === "botActivo") setBotActivo(valor);
    else setCanales((prev) => ({ ...prev, [clave]: valor }));
    setInterruptorGuardando(clave);
    try {
      await updateConfiguracion(body);
      const nombre = clave === "botActivo" ? "El bot" : `El bot en ${CANALES.find((c) => c.key === clave).label}`;
      toast({ status: "success", title: `${nombre} quedó ${valor ? "prendido" : "apagado"}`, duration: 2000, isClosable: true });
    } catch (err) {
      setBotActivo(anteriorBot);
      setCanales(anteriorCanales);
      toast({ status: "error", title: "No se pudo cambiar el interruptor", description: mensajeDeError(err), isClosable: true });
    } finally {
      setInterruptorGuardando(null);
    }
  };

  const cambiarSeccion = (key, valor) => setInfo((prev) => ({ ...prev, [key]: valor }));
  const cambiarFaq = (i, campo, valor) =>
    setInfo((prev) => ({ ...prev, faq: prev.faq.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)) }));
  const agregarFaq = () => setInfo((prev) => ({ ...prev, faq: [...prev.faq, { pregunta: "", respuesta: "" }] }));
  const quitarFaq = (i) => setInfo((prev) => ({ ...prev, faq: prev.faq.filter((_, j) => j !== i) }));

  const faqIncompletas = info.faq.filter((f) => !f.pregunta.trim() !== !f.respuesta.trim()).length;

  const guardarInfo = async () => {
    setGuardando(true);
    try {
      const { data } = await updateConfiguracion({ infoPublica: info });
      // El back descarta las preguntas vacías: usamos lo que quedó guardado.
      const nueva = { ...INFO_VACIA, ...data.infoPublica };
      nueva.faq = (nueva.faq || []).map(({ pregunta, respuesta }) => ({ pregunta, respuesta }));
      setInfo(nueva);
      setGuardada(nueva);
      toast({ status: "success", title: "Información del bot guardada", duration: 2000, isClosable: true });
    } catch (err) {
      toast({ status: "error", title: "No se pudo guardar", description: mensajeDeError(err, "Probá de nuevo."), isClosable: true });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Card bg={cardBg} borderColor={borderColor} borderWidth="1px" mb={6}>
      <CardHeader>
        <Heading size="md">Bot de ventas</Heading>
        <Text color={muted} fontSize="sm" mt={1}>
          Lo que el bot les contesta a los clientes por chat. Esta información la ve el cliente: no pongas
          costos ni datos internos (para eso está el perfil del negocio).
        </Text>
        <Button as={RouterLink} to="/bot/catalogo" size="sm" variant="link" colorScheme="teal" mt={2}>
          Completar los datos de cada producto en el Catálogo del bot →
        </Button>
      </CardHeader>
      <CardBody pt={0}>
        {cargando ? (
          <Flex justify="center" py={6}>
            <Spinner />
          </Flex>
        ) : (
          <Stack spacing={6}>
            <Alert status="info" borderRadius="md">
              <AlertIcon />
              <AlertDescription fontSize="sm">
                Todavía no hay canales conectados: los interruptores quedan guardados, pero el bot no responde en
                ningún lado hasta conectar WhatsApp, Instagram o Messenger.
              </AlertDescription>
            </Alert>

            <Box>
              <Heading size="sm" mb={3}>Interruptores</Heading>
              <FormControl display="flex" alignItems="center" flexWrap="wrap" mb={3}>
                <FormLabel htmlFor="bot-activo" mb={0} fontWeight="semibold">
                  Bot activo
                </FormLabel>
                <Switch
                  id="bot-activo"
                  colorScheme="teal"
                  isChecked={botActivo}
                  isDisabled={interruptorGuardando !== null}
                  onChange={(e) => cambiarInterruptor("botActivo", e.target.checked)}
                />
                <FormHelperText w="100%" mt={1}>
                  Interruptor general: si está apagado, el bot no responde en ningún canal.
                </FormHelperText>
              </FormControl>
              <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3} opacity={botActivo ? 1 : 0.6}>
                {CANALES.map((c) => (
                  <FormControl key={c.key} display="flex" alignItems="center">
                    <FormLabel htmlFor={`bot-${c.key}`} mb={0}>
                      {c.label}
                    </FormLabel>
                    <Switch
                      id={`bot-${c.key}`}
                      colorScheme="teal"
                      isChecked={canales[c.key]}
                      isDisabled={interruptorGuardando !== null}
                      onChange={(e) => cambiarInterruptor(c.key, e.target.checked)}
                    />
                  </FormControl>
                ))}
              </SimpleGrid>
              {!botActivo && (
                <Text fontSize="xs" color={muted} mt={2}>
                  Apagado por el interruptor general.
                </Text>
              )}
            </Box>

            <Divider />

            <Box>
              <Heading size="sm" mb={3}>Información para los clientes</Heading>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                {SECCIONES.map((s) => (
                  <FormControl key={s.key}>
                    <FormLabel mb={1}>{s.label}</FormLabel>
                    <Textarea
                      value={info[s.key]}
                      onChange={(e) => cambiarSeccion(s.key, e.target.value)}
                      placeholder={s.ejemplo}
                      maxLength={MAX_SECCION}
                      minH="90px"
                    />
                    <Flex justify="space-between">
                      <FormHelperText mt={1}>{s.ayuda}</FormHelperText>
                      <FormHelperText mt={1}>
                        {info[s.key].length}/{MAX_SECCION}
                      </FormHelperText>
                    </Flex>
                  </FormControl>
                ))}
              </SimpleGrid>
            </Box>

            <Box>
              <Flex justify="space-between" align="center" mb={3} gap={2} wrap="wrap">
                <Heading size="sm">
                  Preguntas frecuentes ({info.faq.length}/{MAX_FAQ})
                </Heading>
                <Button
                  size="sm"
                  leftIcon={<FiPlus />}
                  variant="outline"
                  colorScheme="teal"
                  onClick={agregarFaq}
                  isDisabled={info.faq.length >= MAX_FAQ}
                >
                  Agregar pregunta
                </Button>
              </Flex>
              {info.faq.length === 0 ? (
                <Text fontSize="sm" color={muted}>
                  Todavía no hay preguntas. Agregá las que más te hacen los clientes.
                </Text>
              ) : (
                <Stack spacing={3}>
                  {info.faq.map((f, i) => (
                    <Box key={i} p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={faqBg}>
                      <Flex gap={2} align="flex-start">
                        <Stack spacing={2} flex="1">
                          <Input
                            aria-label={`Pregunta ${i + 1}`}
                            placeholder="Pregunta (ej: ¿Hacen envíos al interior?)"
                            value={f.pregunta}
                            onChange={(e) => cambiarFaq(i, "pregunta", e.target.value)}
                            maxLength={MAX_PREGUNTA}
                          />
                          <Textarea
                            aria-label={`Respuesta ${i + 1}`}
                            placeholder="Respuesta"
                            value={f.respuesta}
                            onChange={(e) => cambiarFaq(i, "respuesta", e.target.value)}
                            maxLength={MAX_RESPUESTA}
                            minH="70px"
                          />
                        </Stack>
                        <Tooltip label="Quitar pregunta">
                          <IconButton
                            aria-label={`Quitar pregunta ${i + 1}`}
                            icon={<FiTrash2 />}
                            size="sm"
                            variant="ghost"
                            colorScheme="red"
                            onClick={() => quitarFaq(i)}
                          />
                        </Tooltip>
                      </Flex>
                    </Box>
                  ))}
                </Stack>
              )}
              {faqIncompletas > 0 && (
                <Text fontSize="xs" color="orange.400" mt={2}>
                  Hay {faqIncompletas === 1 ? "una pregunta incompleta" : `${faqIncompletas} preguntas incompletas`}: sin
                  pregunta o sin respuesta no se guardan.
                </Text>
              )}
            </Box>

            <Flex justify="flex-end" align="center" gap={3}>
              {hayCambios && (
                <Text fontSize="sm" color={muted}>
                  Hay cambios sin guardar
                </Text>
              )}
              <Button colorScheme="teal" onClick={guardarInfo} isLoading={guardando} isDisabled={!hayCambios}>
                Guardar información
              </Button>
            </Flex>
          </Stack>
        )}
      </CardBody>
    </Card>
  );
};
