import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Image,
  Input,
  Link,
  Stack,
  Switch,
  Text,
  Textarea,
  Wrap,
  WrapItem,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiExternalLink } from "react-icons/fi";
import { disponibilidadBot, formatoPrecio, ETIQUETAS_FALTANTES, AYUDA_FALTANTES } from "./disponibilidadBot.js";

const MAX_DESCRIPCION = 1000;
const MAX_VARIANTE = 50;

const formDesde = (p) => ({
  visibleEnBot: p?.visibleEnBot ?? true,
  descripcionBot: p?.descripcionBot ?? "",
  variante: p?.variante ?? "",
  diasEntregaConStock: p?.diasEntregaConStock ?? 2,
  diasFabricacion: p?.diasFabricacion ?? "",
});

const mismoForm = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Panel lateral para completar los datos del bot de un producto.
 * Precio, foto y stock no se editan acá: se cambian en "Modificar producto".
 */
export const EditarProductoBotDrawer = ({ producto, isOpen, onClose, onGuardar, haySiguiente, guardando }) => {
  const [form, setForm] = useState(formDesde(producto));
  const [error, setError] = useState("");

  const previewBg = useColorModeValue("teal.50", "gray.900");
  const previewBorder = useColorModeValue("teal.200", "teal.600");
  const muted = useColorModeValue("gray.600", "gray.400");

  useEffect(() => {
    setForm(formDesde(producto));
    setError("");
  }, [producto]);

  if (!producto) return null;

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  const validar = () => {
    for (const [campo, nombre] of [["diasEntregaConStock", "Los días de entrega"], ["diasFabricacion", "Los días de fabricación"]]) {
      const v = form[campo];
      if (v === "" || v === null) {
        if (campo === "diasEntregaConStock") return `${nombre} no pueden quedar vacíos.`;
        continue;
      }
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 365) return `${nombre} tienen que ser un número entero entre 0 y 365.`;
    }
    return "";
  };

  const guardar = async (siguiente) => {
    const problema = validar();
    if (problema) {
      setError(problema);
      return;
    }
    setError("");
    await onGuardar(
      {
        visibleEnBot: form.visibleEnBot,
        descripcionBot: form.descripcionBot.trim(),
        variante: form.variante.trim(),
        diasEntregaConStock: Number(form.diasEntregaConStock),
        diasFabricacion: form.diasFabricacion === "" ? "" : Number(form.diasFabricacion),
      },
      { siguiente, sinCambios: mismoForm(form, formDesde(producto)) }
    );
  };

  const descripcionVista = form.descripcionBot.trim() || producto.descripcion;
  const varianteVista = form.variante.trim();
  const disponibilidad = disponibilidadBot({ stock: producto.stock, ...form });
  // Lo que se arregla acá cambia en vivo; precio y foto vienen del producto.
  const faltantesFuera = producto.faltantes.filter((f) => f === "precio" || f === "foto");

  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="right" size="md">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px" pr={12}>
          <Text noOfLines={2}>{producto.nombre}</Text>
          <Text fontSize="sm" fontWeight="normal" color={muted}>
            {[producto.catalogo, producto.modelo].filter(Boolean).join(" · ")} · Stock: {producto.stock}
          </Text>
        </DrawerHeader>

        <DrawerBody>
          <Stack spacing={5} py={2}>
            <FormControl display="flex" alignItems="center" flexWrap="wrap">
              <FormLabel htmlFor="bot-visible" mb={0}>
                Visible en el bot
              </FormLabel>
              <Switch id="bot-visible" colorScheme="teal" isChecked={form.visibleEnBot} onChange={cambiar("visibleEnBot")} />
              <FormHelperText w="100%">Si lo apagás, el bot no lo ofrece (sigue activo en Costify).</FormHelperText>
            </FormControl>

            <FormControl>
              <FormLabel>Descripción para clientes</FormLabel>
              <Textarea
                value={form.descripcionBot}
                onChange={cambiar("descripcionBot")}
                maxLength={MAX_DESCRIPCION}
                rows={5}
                placeholder={
                  producto.descripcion
                    ? `Si queda vacío se usa: "${producto.descripcion.slice(0, 120)}"`
                    : "Ej: Mesa ratona de caño 40x40 y tapa de madera maciza de 3 cm. Mide 90 x 50 x 45 cm."
                }
              />
              <Flex justify="space-between" gap={2}>
                <FormHelperText mt={1}>Medidas, materiales, terminación y para qué sirve. Sin precios ni plazos: esos salen solos.</FormHelperText>
                <FormHelperText mt={1} flexShrink={0}>
                  {form.descripcionBot.length}/{MAX_DESCRIPCION}
                </FormHelperText>
              </Flex>
            </FormControl>

            <FormControl>
              <FormLabel>Variante</FormLabel>
              <Input value={form.variante} onChange={cambiar("variante")} maxLength={MAX_VARIANTE} placeholder="Ej: paraíso" />
              <FormHelperText>Madera o terminación. Importa cuando hay varios productos del mismo modelo.</FormHelperText>
            </FormControl>

            <Stack direction={{ base: "column", sm: "row" }} spacing={4}>
              <FormControl>
                <FormLabel>Días para despachar con stock</FormLabel>
                <Input type="number" min={0} max={365} step={1} value={form.diasEntregaConStock} onChange={cambiar("diasEntregaConStock")} />
                <FormHelperText>0 o 1 = inmediato.</FormHelperText>
              </FormControl>
              <FormControl>
                <FormLabel>Días de fabricación</FormLabel>
                <Input type="number" min={0} max={365} step={1} value={form.diasFabricacion} onChange={cambiar("diasFabricacion")} placeholder="Sin informar" />
                <FormHelperText>Si no hay stock.</FormHelperText>
              </FormControl>
            </Stack>

            <Box borderWidth="1px" borderColor={previewBorder} bg={previewBg} rounded="md" p={4}>
              <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wide" color={muted} mb={3}>
                Así lo ve el cliente
              </Text>
              {!form.visibleEnBot ? (
                <Text fontSize="sm" color={muted}>
                  Oculto: el bot no ofrece este producto.
                </Text>
              ) : (
                <Flex gap={3}>
                  {producto.vistaPrevia?.foto ? (
                    <Image src={producto.vistaPrevia.foto} alt="" boxSize="64px" objectFit="cover" rounded="md" flexShrink={0} />
                  ) : (
                    <Flex boxSize="64px" rounded="md" borderWidth="1px" borderStyle="dashed" align="center" justify="center" flexShrink={0}>
                      <Text fontSize="xs" color={muted}>
                        Sin foto
                      </Text>
                    </Flex>
                  )}
                  <Box minW={0}>
                    <Text fontWeight="semibold">
                      {producto.nombre}
                      {varianteVista ? ` (${varianteVista})` : ""}
                    </Text>
                    <Text fontSize="sm">{formatoPrecio(producto.vistaPrevia?.precio)}</Text>
                    <Text fontSize="sm">{disponibilidad}</Text>
                    <Text fontSize="sm" color={muted} mt={1} noOfLines={4}>
                      {descripcionVista || "Sin descripción."}
                    </Text>
                  </Box>
                </Flex>
              )}
            </Box>

            {faltantesFuera.length > 0 && (
              <Box>
                <Wrap mb={2}>
                  {faltantesFuera.map((f) => (
                    <WrapItem key={f}>
                      <Badge colorScheme="orange">{ETIQUETAS_FALTANTES[f]}</Badge>
                    </WrapItem>
                  ))}
                </Wrap>
                <Text fontSize="sm" color={muted}>
                  {faltantesFuera.map((f) => AYUDA_FALTANTES[f]).join(" ")} Se carga desde{" "}
                  <Link as={RouterLink} to={`/productos/update/${producto._id}`} color="teal.500" fontWeight="medium">
                    Modificar producto <FiExternalLink style={{ display: "inline", verticalAlign: "middle" }} />
                  </Link>
                  .
                </Text>
              </Box>
            )}

            {error && (
              <Text color="red.500" fontSize="sm" role="alert">
                {error}
              </Text>
            )}
          </Stack>
        </DrawerBody>

        <DrawerFooter borderTopWidth="1px" gap={2} flexWrap="wrap">
          <Button variant="ghost" onClick={onClose} isDisabled={guardando}>
            Cancelar
          </Button>
          <Button colorScheme="teal" variant="outline" onClick={() => guardar(false)} isLoading={guardando}>
            Guardar
          </Button>
          {haySiguiente && (
            <Button colorScheme="teal" onClick={() => guardar(true)} isLoading={guardando}>
              Guardar y siguiente
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
