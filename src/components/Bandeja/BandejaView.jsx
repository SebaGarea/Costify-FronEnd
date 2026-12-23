import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertIcon,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Stack,
  Tab,
  TabList,
  Tabs,
  Text,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { FiInbox, FiRefreshCw, FiSearch, FiTrash2 } from "react-icons/fi";
import {
  devolverConversacionAlBot,
  eliminarConversacion,
  getConversacion,
  getConversaciones,
  pasarConversacionAHumano,
} from "../../services/bot.service.js";
import {
  ESTADOS,
  ROLES_MENSAJE,
  canalTexto,
  contarPorEstado,
  filtrarConversaciones,
  mensajeDeError,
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

const FILTROS = [
  { key: "humano", label: "Esperan a una persona" },
  { key: "bot", label: "Con el bot" },
  { key: "todas", label: "Todas" },
];
const REFRESCO_MS = 30 * 1000;

/** Pantalla "Bandeja del bot": conversaciones con clientes y botón para devolverlas al bot. */
export const BandejaView = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { id: idAbierto } = useParams();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const burbujaCliente = useColorModeValue("gray.100", "gray.700");
  const burbujaEquipo = useColorModeValue("teal.50", "teal.900");

  const [conversaciones, setConversaciones] = useState(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("humano");
  const [busqueda, setBusqueda] = useState("");
  const [trabajando, setTrabajando] = useState(null); // id de la conversación en acción
  const [detalle, setDetalle] = useState(null); // { conversacion, mensajes }
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [ahora, setAhora] = useState(Date.now());
  const [porEliminar, setPorEliminar] = useState(null); // conversación pendiente de confirmar
  const [eliminando, setEliminando] = useState(false);
  const cancelarRef = useRef(null);

  const cargar = useCallback(async () => {
    try {
      const { data } = await getConversaciones({ limite: 100 });
      setConversaciones(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo cargar la bandeja."));
      setConversaciones((previas) => previas ?? []);
    }
    setAhora(Date.now());
  }, []);

  useEffect(() => {
    cargar();
    const timer = setInterval(cargar, REFRESCO_MS);
    return () => clearInterval(timer);
  }, [cargar]);

  const cargarDetalle = useCallback(async (id) => {
    setCargandoDetalle(true);
    setErrorDetalle("");
    try {
      const { data } = await getConversacion(id);
      setDetalle(data);
    } catch (err) {
      setDetalle(null);
      setErrorDetalle(err?.response?.status === 404 ? "No encontramos esa conversación." : mensajeDeError(err, "No se pudo cargar la conversación."));
    } finally {
      setCargandoDetalle(false);
    }
  }, []);

  // El detalle sigue a la URL: /bot/conversaciones/:id (también es el link del mail de aviso).
  useEffect(() => {
    if (idAbierto) cargarDetalle(idAbierto);
    else {
      setDetalle(null);
      setErrorDetalle("");
    }
  }, [idAbierto, cargarDetalle]);

  const conteo = useMemo(() => contarPorEstado(conversaciones ?? []), [conversaciones]);
  const visibles = useMemo(
    () => ordenarBandeja(filtrarConversaciones(conversaciones ?? [], { estado: filtro, busqueda })),
    [conversaciones, filtro, busqueda]
  );

  const cambiarEstado = async (conversacion, accion) => {
    setTrabajando(conversacion._id);
    try {
      if (accion === "devolver") await devolverConversacionAlBot(conversacion._id);
      else await pasarConversacionAHumano(conversacion._id);
      toast({
        title: accion === "devolver" ? "Devuelta al bot" : "Pasada a una persona",
        description: accion === "devolver" ? `El bot vuelve a responderle a ${conversacion.nombre || (conversacion.usuario ? `@${conversacion.usuario}` : "este cliente")}.` : undefined,
        status: "success",
        duration: 2500,
      });
      await cargar();
      if (idAbierto === conversacion._id) await cargarDetalle(conversacion._id);
    } catch (err) {
      toast({ title: "No se pudo cambiar", description: mensajeDeError(err, "Probá de nuevo."), status: "error", duration: 5000, isClosable: true });
    } finally {
      setTrabajando(null);
    }
  };

  const confirmarEliminar = async () => {
    const c = porEliminar;
    if (!c) return;
    setEliminando(true);
    try {
      await eliminarConversacion(c._id);
      setConversaciones((previas) => quitarConversacion(previas ?? [], c._id));
      if (idAbierto === c._id) navigate("/bot/conversaciones");
      setPorEliminar(null);
      toast({ title: "Conversación eliminada", description: "Se borró de Costify. En Instagram no se tocó nada.", status: "success", duration: 3000 });
    } catch (err) {
      if (err?.response?.status === 404) {
        // Ya no existía (por ejemplo, otra pestaña la borró): la sacamos de la lista igual.
        setConversaciones((previas) => quitarConversacion(previas ?? [], c._id));
        if (idAbierto === c._id) navigate("/bot/conversaciones");
        setPorEliminar(null);
        toast({ title: "Esa conversación ya no existía", status: "info", duration: 3000 });
      } else {
        toast({ title: "No se pudo eliminar", description: mensajeDeError(err, "Probá de nuevo."), status: "error", duration: 5000, isClosable: true });
      }
    } finally {
      setEliminando(false);
    }
  };

  const botones = (c) =>
    c.estado === "humano" ? (
      <Button size="sm" colorScheme="teal" isLoading={trabajando === c._id} onClick={() => cambiarEstado(c, "devolver")}>
        Devolver al bot
      </Button>
    ) : (
      <Button size="sm" variant="outline" isLoading={trabajando === c._id} onClick={() => cambiarEstado(c, "humano")}>
        Pasar a una persona
      </Button>
    );

  if (!conversaciones && !error) {
    return (
      <Flex justify="center" py={16}>
        <Spinner size="lg" color="teal.500" />
      </Flex>
    );
  }

  const abierta = detalle?.conversacion;

  return (
    <Box maxW="1100px" mx="auto" px={{ base: 0, md: 2 }} py={2}>
      <Flex justify="space-between" align={{ base: "start", md: "center" }} gap={3} mb={4} direction={{ base: "column", md: "row" }}>
        <Box>
          <Heading size="lg">Bandeja del bot</Heading>
          <Text color={muted} fontSize="sm">
            Conversaciones con clientes. Las que esperan a una persona vuelven solas al bot si nadie responde en 24 horas.
          </Text>
        </Box>
        <Button leftIcon={<FiRefreshCw />} variant="outline" size="sm" onClick={cargar} flexShrink={0}>
          Actualizar
        </Button>
      </Flex>

      {error && (
        <Alert status="error" borderRadius="md" mb={4}>
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Flex gap={3} mb={4} direction={{ base: "column", md: "row" }} align={{ base: "stretch", md: "center" }} justify="space-between">
        <Tabs
          variant="soft-rounded"
          colorScheme="teal"
          size="sm"
          index={FILTROS.findIndex((f) => f.key === filtro)}
          onChange={(i) => setFiltro(FILTROS[i].key)}
        >
          <TabList flexWrap="wrap" gap={1}>
            {FILTROS.map((f) => (
              <Tab key={f.key}>
                {f.label} ({conteo[f.key]})
              </Tab>
            ))}
          </TabList>
        </Tabs>
        <InputGroup maxW={{ base: "100%", md: "280px" }} size="sm">
          <InputLeftElement pointerEvents="none">
            <FiSearch />
          </InputLeftElement>
          <Input placeholder="Buscar cliente o motivo" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </InputGroup>
      </Flex>

      {visibles.length === 0 ? (
        <Flex direction="column" align="center" py={14} color={muted} gap={2}>
          <FiInbox size={32} />
          <Text>{filtro === "humano" ? "No hay conversaciones esperando a una persona." : "No hay conversaciones para mostrar."}</Text>
        </Flex>
      ) : (
        <Stack spacing={3}>
          {visibles.map((c) => {
            const estado = ESTADOS[c.estado] || ESTADOS.bot;
            const vuelta = textoVueltaAlBot(c, ahora);
            return (
              <Card key={c._id} bg={cardBg} borderWidth="1px" borderColor={borderColor} variant="outline">
                <CardBody>
                  <Flex justify="space-between" gap={3} direction={{ base: "column", md: "row" }} align={{ base: "stretch", md: "center" }}>
                    <Box
                      minW={0}
                      cursor="pointer"
                      onClick={() => navigate(`/bot/conversaciones/${c._id}`)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && navigate(`/bot/conversaciones/${c._id}`)}
                    >
                      <Flex gap={2} align="center" wrap="wrap">
                        <Text fontWeight="semibold" noOfLines={1}>
                          {nombreCuenta(c)}
                        </Text>
                        <Badge colorScheme={estado.color}>{estado.label}</Badge>
                        <Badge variant="outline">{canalTexto(c.canal)}</Badge>
                      </Flex>
                      {c.estado === "humano" && c.motivoDerivacion && (
                        <Text fontSize="sm" mt={1}>
                          {motivoTexto(c.motivoDerivacion)}
                          {c.resumen ? ` · ${c.resumen}` : ""}
                        </Text>
                      )}
                      <Text fontSize="xs" color={muted} mt={1}>
                        Último mensaje {tiempoRelativo(c.ultimaActividad, ahora)}
                        {vuelta ? ` · ${vuelta}` : ""}
                      </Text>
                    </Box>
                    <Flex gap={2} flexShrink={0}>
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/bot/conversaciones/${c._id}`)}>
                        Ver charla
                      </Button>
                      {botones(c)}
                      <IconButton
                        size="sm"
                        variant="ghost"
                        colorScheme="red"
                        icon={<FiTrash2 />}
                        aria-label={`Eliminar la conversación con ${nombreCuenta(c)}`}
                        onClick={() => setPorEliminar(c)}
                      />
                    </Flex>
                  </Flex>
                </CardBody>
              </Card>
            );
          })}
        </Stack>
      )}

      <Drawer isOpen={Boolean(idAbierto)} placement="right" size="md" onClose={() => navigate("/bot/conversaciones")}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton />
          <DrawerHeader borderBottomWidth="1px">
            {abierta ? nombreCuenta(abierta) : "Conversación"}
            {abierta && (
              <Flex gap={2} mt={1} wrap="wrap">
                <Badge colorScheme={(ESTADOS[abierta.estado] || ESTADOS.bot).color}>{(ESTADOS[abierta.estado] || ESTADOS.bot).label}</Badge>
                <Badge variant="outline">{canalTexto(abierta.canal)}</Badge>
                {linkPerfil(abierta) && (
                  <Button as="a" href={linkPerfil(abierta)} target="_blank" rel="noopener noreferrer" size="xs" variant="link" colorScheme="teal">
                    Ver perfil
                  </Button>
                )}
              </Flex>
            )}
          </DrawerHeader>
          <DrawerBody>
            {cargandoDetalle && !detalle && (
              <Flex justify="center" py={10}>
                <Spinner color="teal.500" />
              </Flex>
            )}
            {errorDetalle && (
              <Alert status="error" borderRadius="md">
                <AlertIcon />
                <AlertDescription>{errorDetalle}</AlertDescription>
              </Alert>
            )}
            {abierta && (
              <>
                {abierta.preguntasPendientes?.length > 0 && (
                  <Box mb={3} fontSize="sm" borderWidth="1px" borderColor="yellow.400" rounded="md" p={3}>
                    <Text fontWeight="semibold" mb={1}>Dudas que el bot no pudo resolver con lo cargado</Text>
                    {abierta.preguntasPendientes.map((q, i) => (
                      <Text key={i} color={muted}>• {q}</Text>
                    ))}
                  </Box>
                )}
                {abierta.estado === "humano" && (
                  <Box mb={3} fontSize="sm">
                    <Text fontWeight="semibold">{motivoTexto(abierta.motivoDerivacion) || "Necesita una persona"}</Text>
                    {abierta.resumen && <Text color={muted}>{abierta.resumen}</Text>}
                    <Text color={muted} fontSize="xs" mt={1}>
                      {textoVueltaAlBot(abierta, ahora)}
                    </Text>
                  </Box>
                )}
                <Stack spacing={2} pb={4}>
                  {(detalle.mensajes ?? []).map((m) => {
                    const rol = ROLES_MENSAJE[m.rol] || ROLES_MENSAJE.cliente;
                    const delCliente = rol.lado === "izquierda";
                    return (
                      <Flex key={m._id} justify={delCliente ? "flex-start" : "flex-end"}>
                        <Box maxW="85%" bg={delCliente ? burbujaCliente : burbujaEquipo} borderRadius="lg" px={3} py={2}>
                          <Text fontSize="xs" color={muted}>
                            {rol.label} · {tiempoRelativo(m.fecha, ahora)}
                          </Text>
                          <Text fontSize="sm" whiteSpace="pre-wrap">
                            {textoMensaje(m)}
                          </Text>
                        </Box>
                      </Flex>
                    );
                  })}
                  {(detalle.mensajes ?? []).length === 0 && <Text color={muted}>Todavía no hay mensajes.</Text>}
                </Stack>
                <Box position="sticky" bottom={0} bg={cardBg} py={3} borderTopWidth="1px" borderColor={borderColor}>
                  <Flex gap={2} justify="space-between" wrap="wrap">
                    {botones(abierta)}
                    <Button size="sm" variant="ghost" colorScheme="red" leftIcon={<FiTrash2 />} onClick={() => setPorEliminar(abierta)}>
                      Eliminar
                    </Button>
                  </Flex>
                </Box>
              </>
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <AlertDialog isOpen={Boolean(porEliminar)} leastDestructiveRef={cancelarRef} onClose={() => !eliminando && setPorEliminar(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent mx={4}>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              ¿Eliminar la conversación?
            </AlertDialogHeader>
            <AlertDialogBody>{textoConfirmarEliminar(porEliminar)}</AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelarRef} onClick={() => setPorEliminar(null)} isDisabled={eliminando}>
                Cancelar
              </Button>
              <Button colorScheme="red" onClick={confirmarEliminar} isLoading={eliminando}>
                Eliminar
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};
