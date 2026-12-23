import { useEffect, useState } from "react";
import { Box, Button, Flex, HStack, Input, Text, useColorModeValue, useToast } from "@chakra-ui/react";
import { ajustarStockProducto } from "../../services/products.service.js";
import { invalidateProductsCache } from "../../hooks/productos/useItems.js";
import { parseStock } from "./stockUtils.js";

const mensajeDeError = (err) =>
  err?.response?.data?.mensaje ||
  err?.response?.data?.errores?.map((e) => e.msg).join(". ") ||
  "No se pudo guardar el stock. Probá de nuevo.";

// Un input de stock que guarda el número exacto (mismo campo que Productos) con Enter o el botón.
const InputStock = ({ etiqueta, actual, onGuardar }) => {
  const [valor, setValor] = useState(String(actual));
  const [guardando, setGuardando] = useState(false);
  useEffect(() => setValor(String(actual)), [actual]);

  const nuevo = parseStock(valor);
  const cambio = nuevo !== null && nuevo !== actual;

  const guardar = async (e) => {
    e?.preventDefault();
    if (!cambio) return;
    setGuardando(true);
    const ok = await onGuardar(nuevo);
    setGuardando(false);
    if (!ok) setValor(String(actual));
  };

  return (
    <form onSubmit={guardar}>
      <HStack spacing={1}>
        <Input
          size="sm"
          w="72px"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          isInvalid={nuevo === null}
          aria-label={`Stock de ${etiqueta}`}
        />
        <Button size="sm" type="submit" colorScheme="teal" isDisabled={!cambio} isLoading={guardando}>
          Guardar
        </Button>
      </HStack>
    </form>
  );
};

/**
 * Stock de un producto en el catálogo del bot.
 * Sin variantes: un input. Con variantes: un input por variante (el total es la suma, lo calcula el back).
 */
export const StockEditor = ({ producto, onCambio }) => {
  const toast = useToast();
  const muted = useColorModeValue("gray.600", "gray.400");
  const variantes = producto.variantes ?? [];

  const guardar = (varianteId) => async (valor) => {
    try {
      await ajustarStockProducto(producto._id, { valor, varianteId });
      invalidateProductsCache();
      await onCambio();
      toast({ title: "Stock guardado", status: "success", duration: 1500 });
      return true;
    } catch (err) {
      toast({ title: "No se pudo guardar el stock", description: mensajeDeError(err), status: "error", duration: 5000, isClosable: true });
      return false;
    }
  };

  if (!variantes.length) {
    return (
      <Flex align="center" gap={2}>
        <Text fontSize="sm" color={muted}>Stock</Text>
        <InputStock etiqueta={producto.nombre} actual={producto.stock} onGuardar={guardar(undefined)} />
      </Flex>
    );
  }

  return (
    <Box>
      <Text fontSize="sm" color={muted} mb={1}>
        Stock por variante · total {producto.stock}
      </Text>
      {variantes.map((v) => (
        <Flex key={v._id} align="center" justify="space-between" gap={2} mb={1}>
          <Text fontSize="sm" noOfLines={1} title={v.nombre}>{v.nombre}</Text>
          <InputStock etiqueta={`${producto.nombre} ${v.nombre}`} actual={v.stock} onGuardar={guardar(v._id)} />
        </Flex>
      ))}
    </Box>
  );
};
