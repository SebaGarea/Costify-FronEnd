import {
  Box,
  Button,
  FormControl,
  FormLabel,
  FormHelperText,
  HStack,
  IconButton,
  Input,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiPlus, FiTrash2 } from "react-icons/fi";

// Editor de variantes con stock propio (por ejemplo "Estructura negra", "Estructura blanca").
// - En un producto nuevo se carga el stock inicial de cada variante.
// - Editando, las variantes que ya existen muestran su stock pero no se cambia acá:
//   se ajusta desde Ver detalle con + y −. Las nuevas sí llevan stock inicial.
export const VariantesEditor = ({ variantes, onChange, esEdicion = false, stockSinVariantes = 0 }) => {
  const muted = useColorModeValue("gray.600", "gray.400");
  const fila = useColorModeValue("gray.50", "whiteAlpha.50");

  const actualizar = (idx, cambios) =>
    onChange(variantes.map((v, i) => (i === idx ? { ...v, ...cambios } : v)));
  const agregar = () => onChange([...variantes, { nombre: "", stock: "" }]);
  const quitar = (idx) => onChange(variantes.filter((_, i) => i !== idx));

  const total = variantes.reduce((t, v) => t + (Number(v.stock) > 0 ? Math.trunc(Number(v.stock)) : 0), 0);
  const sinRepartir = esEdicion && !variantes.some((v) => v._id) ? Math.max(0, Number(stockSinVariantes || 0) - total) : 0;

  return (
    <FormControl>
      <FormLabel mb={1}>Variantes con stock propio</FormLabel>
      <Text fontSize="sm" color={muted} mb={3}>
        Para productos que se venden en distintas opciones, como el color de la estructura o de las barras.
        Si las cargás, el stock del producto pasa a ser la suma de las variantes.
      </Text>

      <VStack align="stretch" spacing={2}>
        {variantes.map((v, idx) => {
          const existente = Boolean(v._id);
          return (
            <HStack key={v._id || `nueva-${idx}`} spacing={2} bg={fila} p={2} borderRadius="md">
              <Input
                size="sm"
                placeholder="Ej: Estructura negra"
                value={v.nombre}
                maxLength={60}
                onChange={(e) => actualizar(idx, { nombre: e.target.value })}
                aria-label={`Nombre de la variante ${idx + 1}`}
              />
              {existente ? (
                <Box minW="110px" textAlign="right" fontSize="sm" color={muted} className="tnum">
                  {Number(v.stock || 0)} en stock
                </Box>
              ) : (
                <Input
                  size="sm"
                  type="number"
                  min={0}
                  step={1}
                  w="110px"
                  placeholder="Stock"
                  value={v.stock}
                  onChange={(e) => actualizar(idx, { stock: e.target.value })}
                  aria-label={`Stock inicial de la variante ${idx + 1}`}
                />
              )}
              <IconButton
                size="sm"
                variant="ghost"
                colorScheme="red"
                icon={<FiTrash2 />}
                aria-label="Quitar variante"
                onClick={() => quitar(idx)}
                isDisabled={existente && Number(v.stock) > 0}
                title={existente && Number(v.stock) > 0 ? "Pasá el stock a 0 desde Ver detalle para poder quitarla" : "Quitar variante"}
              />
            </HStack>
          );
        })}
      </VStack>

      <Button size="sm" mt={3} leftIcon={<FiPlus />} variant="outline" onClick={agregar}>
        Agregar variante
      </Button>
      {variantes.length > 0 && (
        <FormHelperText>
          {esEdicion
            ? "El stock de las variantes que ya existen se ajusta desde Ver detalle."
            : `Stock total: ${total}.`}
          {sinRepartir > 0 && ` Las ${sinRepartir} unidades que no repartas quedan en "Sin especificar".`}
        </FormHelperText>
      )}
    </FormControl>
  );
};
