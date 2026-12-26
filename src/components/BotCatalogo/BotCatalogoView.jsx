import { useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  Progress,
  Select,
  Spinner,
  Stack,
  Switch,
  Tab,
  TabList,
  Tabs,
  Text,
  Tooltip,
  Wrap,
  WrapItem,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { FiSearch, FiEdit2, FiSettings } from "react-icons/fi";
import { getCatalogoBot, updateProductoBot } from "../../services/products.service.js";
import { StockEditor } from "./StockEditor.jsx";
import { OrigenesBot } from "./OrigenesBot.jsx";
import { EditarProductoBotDrawer } from "./EditarProductoBotDrawer.jsx";
import {
  formatoPrecio,
  ETIQUETAS_FALTANTES,
  ETIQUETAS_AVISOS,
  AYUDA_FALTANTES,
} from "./disponibilidadBot.js";

const FILTROS = [
  { key: "incompleto", label: "Incompletos" },
  { key: "listo", label: "Listos" },
  { key: "oculto", label: "Ocultos" },
  { key: "todos", label: "Todos" },
];

const sinTildes = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const mensajeDeError = (err, porDefecto) =>
  err?.response?.data?.errores?.[0]?.msg || err?.response?.data?.mensaje || err?.response?.data?.error || porDefecto;

/** Pantalla "Catálogo del bot": qué le falta a cada producto para que el bot lo ofrezca bien. */
export const BotCatalogoView = () => {
  const toast = useToast();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const filaHover = useColorModeValue("gray.50", "gray.700");

  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("incompleto");
  const [busqueda, setBusqueda] = useState("");
  const [catalogo, setCatalogo] = useState("");
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [cambiandoVisible, setCambiandoVisible] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const { data } = await getCatalogoBot();
      setDatos(data);
      setError("");
      return data;
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo cargar el catálogo del bot."));
      return null;
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const productos = useMemo(() => datos?.productos ?? [], [datos]);
  const catalogos = useMemo(() => [...new Set(productos.map((p) => p.catalogo).filter(Boolean))].sort(), [productos]);
  const conteo = useMemo(() => {
    const c = { incompleto: 0, listo: 0, oculto: 0, todos: productos.length };
    productos.forEach((p) => (c[p.estado] += 1));
    return c;
  }, [productos]);

  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    return productos.filter(
      (p) =>
        (filtro === "todos" || p.estado === filtro) &&
        (!catalogo || p.catalogo === catalogo) &&
        (!q || sinTildes(`${p.nombre} ${p.variante} ${p.modelo}`).includes(q))
    );
  }, [productos, filtro, catalogo, busqueda]);

  const editando = productos.find((p) => p._id === editandoId) || null;

  // Próximo incompleto después del que se está editando (en el orden de la lista).
  const siguienteIncompleto = (desdeId, lista = productos) => {
    const incompletos = lista.filter((p) => p.estado === "incompleto");
    const i = incompletos.findIndex((p) => p._id === desdeId);
    return incompletos.slice(i + 1).find((p) => p._id !== desdeId) || incompletos.find((p) => p._id !== desdeId) || null;
  };

  const guardar = async (cambios, { siguiente, sinCambios }) => {
    const id = editandoId;
    if (!sinCambios) {
      setGuardando(true);
      try {
        await updateProductoBot(id, cambios);
        toast({ title: "Guardado", status: "success", duration: 1500 });
      } catch (err) {
        toast({ title: "No se pudo guardar", description: mensajeDeError(err, "Probá de nuevo."), status: "error", duration: 5000, isClosable: true });
        setGuardando(false);
        return;
      }
      setGuardando(false);
    }
    const actualizados = (await cargar()) || datos;
    if (siguiente) {
      const prox = siguienteIncompleto(id, actualizados?.productos ?? productos);
      setEditandoId(prox?._id ?? null);
      if (!prox) toast({ title: "¡No quedan productos incompletos!", status: "success", duration: 3000 });
    } else {
      setEditandoId(null);
    }
  };

  const cambiarVisible = async (producto, visible) => {
    setCambiandoVisible(producto._id);
    try {
      await updateProductoBot(producto._id, { visibleEnBot: visible });
      await cargar();
    } catch (err) {
      toast({ title: "No se pudo cambiar", description: mensajeDeError(err, "Probá de nuevo."), status: "error", duration: 5000, isClosable: true });
    } finally {
      setCambiandoVisible(null);
    }
  };

  if (!datos && !error) {
    return (
      <Flex justify="center" py={16}>
        <Spinner size="lg" color="teal.500" />
      </Flex>
    );
  }

  const { resumen } = datos ?? { resumen: { total: 0, listos: 0 } };
  const porcentaje = resumen.total ? Math.round((resumen.listos / resumen.total) * 100) : 0;

  return (
    <Box maxW="1100px" mx="auto" px={{ base: 0, md: 2 }} py={2}>
      <Flex justify="space-between" align={{ base: "start", md: "center" }} gap={3} mb={4} direction={{ base: "column", md: "row" }}>
        <Box>
          <Heading size="lg">Catálogo del bot</Heading>
          <Text color={muted} fontSize="sm">
            Lo que el bot de ventas sabe de cada producto. Completá lo que falta para que pueda responder bien.
          </Text>
        </Box>
        <Button as={RouterLink} to="/configuracion" leftIcon={<FiSettings />} variant="outline" size="sm" flexShrink={0}>
          Info del negocio
        </Button>
      </Flex>

      {error && (
        <Alert status="error" mb={4} rounded="md">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
          <Button ml="auto" size="sm" onClick={cargar}>
            Reintentar
          </Button>
        </Alert>
      )}

      {datos && (
        <>
          <OrigenesBot productos={datos.productos} />

          <Card bg={cardBg} borderWidth="1px" borderColor={borderColor} shadow="sm" mb={4}>
            <CardBody>
              <Flex justify="space-between" align="baseline" mb={2} gap={2} flexWrap="wrap">
                <Text fontWeight="semibold">
                  {resumen.listos} de {resumen.total} productos listos para el bot
                </Text>
                <Text fontSize="sm" color={muted}>
                  {resumen.ocultos === 1 ? "1 oculto no cuenta" : resumen.ocultos ? `${resumen.ocultos} ocultos no cuentan` : ""}
                </Text>
              </Flex>
              <Progress value={porcentaje} colorScheme="teal" rounded="full" size="sm" aria-label={`${porcentaje}% listos`} />
            </CardBody>
          </Card>

          <Stack direction={{ base: "column", md: "row" }} spacing={3} mb={4} align={{ md: "center" }}>
            <Tabs
              variant="soft-rounded"
              colorScheme="teal"
              size="sm"
              index={FILTROS.findIndex((f) => f.key === filtro)}
              onChange={(i) => setFiltro(FILTROS[i].key)}
              overflowX="auto"
              flexShrink={0}
            >
              <TabList>
                {FILTROS.map((f) => (
                  <Tab key={f.key} whiteSpace="nowrap">
                    {f.label} ({conteo[f.key]})
                  </Tab>
                ))}
              </TabList>
            </Tabs>
            <InputGroup size="sm" maxW={{ md: "260px" }}>
              <InputLeftElement pointerEvents="none">
                <FiSearch />
              </InputLeftElement>
              <Input placeholder="Buscar producto" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} rounded="md" />
            </InputGroup>
            {catalogos.length > 1 && (
              <Select size="sm" maxW={{ md: "200px" }} value={catalogo} onChange={(e) => setCatalogo(e.target.value)} rounded="md" aria-label="Catálogo">
                <option value="">Todos los catálogos</option>
                {catalogos.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            )}
          </Stack>

          <Card bg={cardBg} borderWidth="1px" borderColor={borderColor} shadow="sm" overflow="hidden">
            {visibles.length === 0 ? (
              <CardBody>
                <Text color={muted} textAlign="center" py={6}>
                  {filtro === "incompleto" && !busqueda && !catalogo
                    ? "¡No quedan productos incompletos! El bot ya tiene lo que necesita."
                    : "No hay productos con ese filtro."}
                </Text>
              </CardBody>
            ) : (
              visibles.map((p, i) => (
                <Flex
                  key={p._id}
                  px={{ base: 3, md: 4 }}
                  py={3}
                  gap={3}
                  align="center"
                  borderTopWidth={i === 0 ? 0 : "1px"}
                  borderColor={borderColor}
                  _hover={{ bg: filaHover }}
                  wrap={{ base: "wrap", md: "nowrap" }}
                >
                  {p.vistaPrevia?.foto ? (
                    <Image src={p.vistaPrevia.foto} alt="" boxSize="48px" objectFit="cover" rounded="md" flexShrink={0} />
                  ) : (
                    <Flex boxSize="48px" rounded="md" borderWidth="1px" borderStyle="dashed" borderColor={borderColor} align="center" justify="center" flexShrink={0}>
                      <Text fontSize="2xs" color={muted}>
                        Sin foto
                      </Text>
                    </Flex>
                  )}

                  <Box flex="1" minW={{ base: "calc(100% - 64px)", md: 0 }}>
                    <Text fontWeight="medium" noOfLines={1}>
                      {p.nombre}
                      {p.variante && (
                        <Text as="span" color={muted} fontWeight="normal">
                          {" "}· {p.variante}
                        </Text>
                      )}
                    </Text>
                    <Text fontSize="sm" color={muted}>
                      {formatoPrecio(p.vistaPrevia?.precio)} · {p.stock > 0 ? `Stock total: ${p.stock}` : "Sin stock"}
                    </Text>
                    {(p.faltantes.length > 0 || p.avisos.length > 0 || p.estado === "oculto") && (
                      <Wrap mt={1} spacing={1}>
                        {p.estado === "oculto" && (
                          <WrapItem>
                            <Badge colorScheme="gray">{p.activo ? "Oculto en el bot" : "Producto inactivo"}</Badge>
                          </WrapItem>
                        )}
                        {p.faltantes.map((f) => (
                          <WrapItem key={f}>
                            <Tooltip label={AYUDA_FALTANTES[f]} hasArrow>
                              <Badge colorScheme={p.estado === "oculto" ? "gray" : "orange"}>{ETIQUETAS_FALTANTES[f]}</Badge>
                            </Tooltip>
                          </WrapItem>
                        ))}
                        {p.avisos.map((a) => (
                          <WrapItem key={a}>
                            <Tooltip label={AYUDA_FALTANTES[a]} hasArrow>
                              <Badge colorScheme="yellow" variant="outline">
                                {ETIQUETAS_AVISOS[a]}
                              </Badge>
                            </Tooltip>
                          </WrapItem>
                        ))}
                      </Wrap>
                    )}
                  </Box>

                  <Box ml={{ base: "60px", md: 0 }} flexShrink={0}>
                    <StockEditor producto={p} onCambio={cargar} />
                  </Box>

                  <Flex align="center" gap={3} ml={{ base: "60px", md: 0 }} flexShrink={0}>
                    <Tooltip label={p.activo ? "Visible en el bot" : "El producto está inactivo en Costify"} hasArrow>
                      <Box>
                        <Switch
                          colorScheme="teal"
                          isChecked={p.visibleEnBot}
                          isDisabled={!p.activo || cambiandoVisible === p._id}
                          onChange={(e) => cambiarVisible(p, e.target.checked)}
                          aria-label={`Visible en el bot: ${p.nombre}`}
                        />
                      </Box>
                    </Tooltip>
                    <Button size="sm" leftIcon={<FiEdit2 />} colorScheme="teal" variant={p.estado === "incompleto" ? "solid" : "outline"} onClick={() => setEditandoId(p._id)}>
                      {p.estado === "incompleto" ? "Completar" : "Editar"}
                    </Button>
                  </Flex>
                </Flex>
              ))
            )}
          </Card>
        </>
      )}

      <EditarProductoBotDrawer
        producto={editando}
        isOpen={Boolean(editando)}
        onClose={() => setEditandoId(null)}
        onGuardar={guardar}
        haySiguiente={Boolean(editando && siguienteIncompleto(editando._id))}
        guardando={guardando}
      />
    </Box>
  );
};
