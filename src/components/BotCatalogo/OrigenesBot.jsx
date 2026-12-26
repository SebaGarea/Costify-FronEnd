import { useEffect, useState } from "react";
import {
  Badge,
  Box,
  Card,
  CardBody,
  Flex,
  Heading,
  IconButton,
  Image,
  Select,
  Stack,
  Tag,
  TagCloseButton,
  TagLabel,
  Text,
  Wrap,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { FiTrash2 } from "react-icons/fi";
import { getOrigenes, asignarProductosOrigen, eliminarOrigen } from "../../services/bot.service.js";

const MAX_PRODUCTOS = 4; // igual que el backend

const nombreProducto = (p) => [p.nombre, p.variante].filter(Boolean).join(" · ");
const esVideo = (url) => /\/video\/upload\/|\.mp4($|\?)/i.test(url);
const fecha = (f) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(f));

/** Anuncios e historias de Instagram desde los que escribieron: acá se le dice al bot qué producto es cada uno. */
export const OrigenesBot = ({ productos }) => {
  const toast = useToast();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const fotoBg = useColorModeValue("gray.100", "gray.900");
  const [origenes, setOrigenes] = useState([]);
  const [error, setError] = useState(false);
  const [guardando, setGuardando] = useState(null);

  useEffect(() => {
    getOrigenes()
      .then(({ data }) => setOrigenes(data))
      // 403: no es admin; la sección no se muestra.
      .catch((err) => setError(err?.response?.status !== 403));
  }, []);

  const fallo = (titulo) => toast({ status: "error", title: titulo, duration: 4000, isClosable: true });

  const guardar = async (origen, ids) => {
    setGuardando(origen._id);
    try {
      const { data } = await asignarProductosOrigen(origen._id, ids);
      setOrigenes((prev) => prev.map((o) => (o._id === data._id ? data : o)));
    } catch {
      fallo("No se pudo guardar el producto");
    } finally {
      setGuardando(null);
    }
  };

  const quitar = async (origen) => {
    if (!window.confirm("¿Quitar este anuncio o historia de la lista?")) return;
    try {
      await eliminarOrigen(origen._id);
      setOrigenes((prev) => prev.filter((o) => o._id !== origen._id));
    } catch {
      fallo("No se pudo quitar");
    }
  };

  if (error) {
    return (
      <Text fontSize="sm" color="red.400" mb={4}>
        No se pudieron cargar los anuncios e historias.
      </Text>
    );
  }
  if (!origenes.length) return null;

  const sinProducto = origenes.filter((o) => !o.productos?.length).length;

  return (
    <Card bg={cardBg} borderWidth="1px" borderColor={borderColor} shadow="sm" mb={4}>
      <CardBody>
        <Flex align="center" gap={2} mb={1} flexWrap="wrap">
          <Heading size="md">Anuncios e historias</Heading>
          {sinProducto > 0 && <Badge colorScheme="orange">{sinProducto} sin producto</Badge>}
        </Flex>
        <Text color={muted} fontSize="sm" mb={3}>
          Elegí de qué producto es cada uno: cuando alguien escriba desde ahí, el bot le contesta directo con las fotos y el
          precio.
        </Text>
        <Stack spacing={3} maxH="420px" overflowY="auto">
          {origenes.map((o) => {
            const elegidos = o.productos ?? [];
            const ids = elegidos.map((p) => p._id);
            return (
              <Flex key={o._id} gap={3} p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md">
                <Box w="64px" h="96px" flexShrink={0} borderRadius="md" overflow="hidden" bg={fotoBg}>
                  {o.imagenUrl &&
                    (esVideo(o.imagenUrl) ? (
                      <Box as="video" src={o.imagenUrl} muted preload="metadata" w="100%" h="100%" objectFit="cover" />
                    ) : (
                      <Image src={o.imagenUrl} alt="" w="100%" h="100%" objectFit="cover" />
                    ))}
                </Box>
                <Box flex="1" minW={0}>
                  <Text fontWeight="semibold" fontSize="sm">
                    {o.titulo || (o.tipo === "anuncio" ? "Anuncio" : "Historia")}
                  </Text>
                  <Text fontSize="xs" color={muted} mb={2}>
                    {o.consultas === 1 ? "1 consulta" : `${o.consultas} consultas`} · última {fecha(o.ultimaConsulta)}
                  </Text>
                  <Wrap mb={elegidos.length ? 2 : 0}>
                    {elegidos.map((p) => (
                      <Tag key={p._id} colorScheme="teal">
                        <TagLabel>{nombreProducto(p)}</TagLabel>
                        <TagCloseButton
                          aria-label={`Quitar ${nombreProducto(p)}`}
                          isDisabled={guardando === o._id}
                          onClick={() => guardar(o, ids.filter((id) => id !== p._id))}
                        />
                      </Tag>
                    ))}
                  </Wrap>
                  {elegidos.length < MAX_PRODUCTOS && (
                    <Select
                      size="sm"
                      value=""
                      aria-label="Agregar producto"
                      isDisabled={guardando === o._id}
                      onChange={(e) => e.target.value && guardar(o, [...ids, e.target.value])}
                    >
                      <option value="">{elegidos.length ? "Agregar otra variante…" : "Elegir producto…"}</option>
                      {productos
                        .filter((p) => p.estado !== "oculto" && !ids.includes(p._id))
                        .map((p) => (
                          <option key={p._id} value={p._id}>
                            {nombreProducto(p)}
                          </option>
                        ))}
                    </Select>
                  )}
                </Box>
                <IconButton aria-label="Quitar de la lista" icon={<FiTrash2 />} size="sm" variant="ghost" onClick={() => quitar(o)} />
              </Flex>
            );
          })}
        </Stack>
      </CardBody>
    </Card>
  );
};
