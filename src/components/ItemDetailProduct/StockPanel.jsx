import { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Stack,
  Text,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { FiMinus, FiPlus, FiEdit2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import { ajustarStockProducto } from "../../services/products.service.js";
import { invalidateProductsCache } from "../../hooks/productos/useItems.js";

const mensajeDeError = (err) =>
  err?.response?.data?.mensaje ||
  err?.response?.data?.errores?.map((e) => e.msg).join(". ") ||
  "No se pudo ajustar el stock. Probá de nuevo.";

const unidades = (n) => (n === 1 ? "1 unidad" : `${n} unidades`);

// "Fijar" el número exacto (por ejemplo después de contar el depósito).
const FijarStock = ({ actual, onFijar, isDisabled, etiqueta }) => {
  const [valor, setValor] = useState("");
  return (
    <Popover placement="bottom-end" onOpen={() => setValor(String(actual))}>
      {({ onClose }) => (
        <>
          <PopoverTrigger>
            <IconButton size="sm" variant="ghost" icon={<FiEdit2 />} aria-label={`Fijar stock de ${etiqueta}`} isDisabled={isDisabled} />
          </PopoverTrigger>
          <PopoverContent w="220px">
            <PopoverArrow />
            <PopoverBody>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const n = Number(valor);
                  if (!Number.isInteger(n) || n < 0) return;
                  const ok = await onFijar(n);
                  if (ok) onClose();
                }}
              >
                <Text fontSize="sm" mb={2}>Stock de {etiqueta}</Text>
                <HStack>
                  <Input size="sm" type="number" min={0} step={1} value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
                  <Button size="sm" colorScheme="teal" type="submit">Fijar</Button>
                </HStack>
              </form>
            </PopoverBody>
          </PopoverContent>
        </>
      )}
    </Popover>
  );
};

// Una fila: nombre, número y los botones − / + / fijar.
const FilaStock = ({ etiqueta, stock, ocupado, onAjustar, grande = false }) => {
  const numeroColor = stock > 0 ? undefined : "red.400";
  return (
    <Flex align="center" justify="space-between" gap={3} py={grande ? 1 : 2}>
      <Text fontWeight={grande ? 600 : 500} noOfLines={1} title={etiqueta}>
        {etiqueta}
      </Text>
      <HStack spacing={1} flexShrink={0}>
        <IconButton
          size="sm"
          variant="outline"
          icon={<FiMinus />}
          aria-label={`Restar 1 a ${etiqueta}`}
          onClick={() => onAjustar({ delta: -1 })}
          isDisabled={ocupado || stock <= 0}
        />
        <Text
          minW="3ch"
          textAlign="center"
          fontSize={grande ? "2xl" : "lg"}
          fontWeight={700}
          className="tnum"
          color={numeroColor}
          aria-live="polite"
        >
          {stock}
        </Text>
        <IconButton
          size="sm"
          variant="outline"
          icon={<FiPlus />}
          aria-label={`Sumar 1 a ${etiqueta}`}
          onClick={() => onAjustar({ delta: 1 })}
          isDisabled={ocupado}
        />
        <FijarStock actual={stock} etiqueta={etiqueta} isDisabled={ocupado} onFijar={(valor) => onAjustar({ valor })} />
      </HStack>
    </Flex>
  );
};

/**
 * Stock del producto en Ver detalle, con ajuste rápido.
 * Sin variantes: un número. Con variantes: el total y una fila por variante.
 */
export const StockPanel = ({ producto, onProductoActualizado }) => {
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const bg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const divisor = useColorModeValue("gray.100", "gray.700");

  const variantes = Array.isArray(producto?.variantes) ? producto.variantes : [];
  const total = Number(producto?.stock || 0);

  const ajustar = async (cambio, varianteId) => {
    setOcupado(true);
    try {
      const res = await ajustarStockProducto(producto._id, { ...cambio, varianteId });
      invalidateProductsCache();
      onProductoActualizado?.(res.data);
      return true;
    } catch (err) {
      toast({ title: "No se pudo ajustar el stock", description: mensajeDeError(err), status: "error", duration: 5000, isClosable: true });
      return false;
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Box bg={bg} borderWidth="1px" borderColor={border} borderRadius="xl" p={5}>
      <Flex justify="space-between" align="center" mb={variantes.length ? 3 : 1}>
        <HStack spacing={3}>
          <Text fontWeight={700} fontSize="lg">Stock</Text>
          <Badge colorScheme={total > 0 ? "green" : "red"} fontSize="0.8em" textTransform="none">
            {total > 0 ? `${unidades(total)} en total` : "Sin stock"}
          </Badge>
        </HStack>
        <Button as={Link} to={`/productos/update/${producto._id}`} size="xs" variant="ghost" color={muted}>
          {variantes.length ? "Editar variantes" : "Agregar variantes"}
        </Button>
      </Flex>

      {variantes.length === 0 ? (
        <FilaStock etiqueta="Unidades" stock={total} ocupado={ocupado} onAjustar={(c) => ajustar(c)} grande />
      ) : (
        <Stack spacing={0} divider={<Box borderTopWidth="1px" borderColor={divisor} />}>
          {variantes.map((v) => (
            <FilaStock
              key={v._id}
              etiqueta={v.nombre}
              stock={Number(v.stock || 0)}
              ocupado={ocupado}
              onAjustar={(c) => ajustar(c, v._id)}
            />
          ))}
        </Stack>
      )}
    </Box>
  );
};
