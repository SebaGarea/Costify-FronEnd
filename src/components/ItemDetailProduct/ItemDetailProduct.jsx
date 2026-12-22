import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Container,
  Stack,
  Text,
  Image,
  Flex,
  Button,
  Heading,
  SimpleGrid,
  useColorModeValue,
  HStack,
  Badge,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useToast,
  Wrap,
  WrapItem,
  Collapse,
  IconButton,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Tooltip,
} from "@chakra-ui/react";
import { GoArrowLeft } from "react-icons/go";
import { FiChevronLeft, FiChevronRight, FiEdit2, FiFileText, FiTrash2 } from "react-icons/fi";
import { useDeleteProduct } from "../../hooks/index.js";
import { Link, useNavigate } from "react-router-dom";
import { marcarRestaurarScroll, rutaListadoProductos } from "../../utils/volverAProductos.js";
import {
  getMercadoLibrePrices,
  getNubePrices,
} from "../../constants/platformPricing.js";
import { useConfiguracion } from "../../hooks/configuracion/useConfiguracion.js";
import { StockPanel } from "./StockPanel.jsx";

const formatPrice = (value) => {
  const amount = Number(value) || 0;
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
};

// Descripción plegable: muestra unas líneas y "Ver más" si es larga.
const Descripcion = ({ texto, color }) => {
  const [abierta, setAbierta] = useState(false);
  if (!texto) return null;
  const larga = texto.length > 220 || texto.split("\n").length > 3;
  return (
    <Box>
      <Collapse startingHeight={larga ? 72 : undefined} in={abierta || !larga} animateOpacity>
        <Text color={color} fontSize="md" lineHeight="1.6" whiteSpace="pre-line">
          {texto}
        </Text>
      </Collapse>
      {larga && (
        <Button size="sm" variant="link" colorScheme="teal" mt={2} onClick={() => setAbierta((v) => !v)}>
          {abierta ? "Ver menos" : "Ver más"}
        </Button>
      )}
    </Box>
  );
};

export const ItemDetailProduct = ({ products: productoInicial }) => {
  // Copia local: el ajuste de stock la actualiza sin recargar la página.
  const [products, setProducts] = useState(productoInicial);
  useEffect(() => setProducts(productoInicial), [productoInicial]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const imagenes =
    products.imagenes && Array.isArray(products.imagenes)
      ? products.imagenes
      : products.imagenes
      ? [products.imagenes]
      : [];

  const BASE_URL = import.meta.env.VITE_API_URL;
  const resolveImageUrl = (imgPath) => {
    if (!imgPath) return "";
    return imgPath.startsWith("http") ? imgPath : `${BASE_URL}${imgPath}`;
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? imagenes.length - 1 : prev - 1));
  };
  const handleNext = () => {
    setCurrentIndex((prev) => (prev === imagenes.length - 1 ? 0 : prev + 1));
  };
  const handleSelect = (idx) => {
    setCurrentIndex(idx);
  };

  const toast = useToast();

  const navigate = useNavigate();
  const { deleteProduct, loading } = useDeleteProduct();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const plantillaId =
    typeof products?.planillaCosto === "string"
      ? products.planillaCosto
      : products?.planillaCosto?._id ?? null;
  const plantillaLink = plantillaId
    ? `/plantillas/plantillaAdd/${plantillaId}`
    : null;

  const { config: configuracionGlobal } = useConfiguracion();
  const plataformasConfig = configuracionGlobal.porcentajesPlataformas;
  const precioCalculado = useMemo(
    () =>
      Number(
        products?.planillaCosto?.precioFinal ??
          products?.precioActual ??
          products?.precio ??
          0
      ),
    [products]
  );
  const montoObjetivo = precioCalculado;
  const mercadoLibrePrices = useMemo(
    () => getMercadoLibrePrices(montoObjetivo, plataformasConfig),
    [montoObjetivo, plataformasConfig]
  );
  const nubePricing = useMemo(
    () => getNubePrices(montoObjetivo, plataformasConfig),
    [montoObjetivo, plataformasConfig]
  );
  const {
    basePercent: nubeBasePercent,
    cuotasExtraPercent: nubeCuotasExtraPercent,
    totalCuotasPercent: nubeCuotasTotalPercent,
    valorBase: valorNube,
    valorCuotas: valorNubeCuotas,
  } = nubePricing;
  const plataformaCardBg = useColorModeValue("gray.50", "gray.800");
  const plataformaCardBorder = useColorModeValue("gray.200", "gray.600");
  const plataformaHeadingColor = useColorModeValue("teal.600", "teal.200");
  const plataformaMutedColor = useColorModeValue("gray.600", "gray.400");
  const plataformaInnerBg = useColorModeValue("white", "gray.900");

  const handleDelete = async () => {
    const ok = await deleteProduct(products._id);
    if (ok) {
      toast({
        title: "Producto Eliminado.",
        description: "El producto fue eliminado correctamente.",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
      setTimeout(() => {
        navigate(rutaListadoProductos());
      }, 1000);
    } else {
      toast({
        title: "El Producto no se pudo ELIMINAR.",
        description: "El producto NO se pudo ELIMINAR..",
        status: "error",
        duration: 2000,
        isClosable: true,
      });
    }
  };

  const cardBg = useColorModeValue("white", "gray.800");
  const cardBorder = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const fotoBg = useColorModeValue("gray.100", "gray.900");
  const precioColor = useColorModeValue("teal.600", "teal.300");
  const totalStock = Number(products?.stock || 0);

  return (
    <Container maxW="6xl" py={{ base: 4, md: 6 }}>
      {/* Barra superior: volver y acciones */}
      <Flex justify="space-between" align="center" gap={3} mb={{ base: 4, md: 6 }} wrap="wrap">
        <Button leftIcon={<GoArrowLeft />} as={Link} to={rutaListadoProductos()} onClick={marcarRestaurarScroll} variant="ghost" size="sm">
          Productos
        </Button>
        <HStack spacing={2}>
          <Tooltip label={plantillaLink ? "Ver plantilla de costos" : "Este producto no tiene una plantilla asociada"}>
            <Button
              as={plantillaLink ? Link : undefined}
              to={plantillaLink ?? undefined}
              size="sm"
              variant="outline"
              colorScheme="teal"
              leftIcon={<FiFileText />}
              isDisabled={!plantillaLink}
            >
              Ver planilla
            </Button>
          </Tooltip>
          <Button as={Link} to={`/productos/update/${products._id}`} size="sm" colorScheme="teal" leftIcon={<FiEdit2 />}>
            Modificar
          </Button>
          <Tooltip label="Eliminar producto">
            <IconButton
              size="sm"
              variant="ghost"
              colorScheme="red"
              icon={<FiTrash2 />}
              aria-label="Eliminar producto"
              isLoading={loading}
              onClick={onOpen}
            />
          </Tooltip>
        </HStack>
      </Flex>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 5, md: 8 }} alignItems="start">
        {/* Fotos */}
        <Box>
          <Box position="relative" bg={fotoBg} borderRadius="xl" overflow="hidden" h={{ base: "260px", md: "360px" }}>
            {imagenes.length > 0 ? (
              <Image src={resolveImageUrl(imagenes[currentIndex])} alt={products.nombre} w="100%" h="100%" objectFit="contain" />
            ) : (
              <Flex h="100%" align="center" justify="center" color={muted} fontSize="sm">
                Sin fotos
              </Flex>
            )}
            {imagenes.length > 1 && (
              <>
                <IconButton
                  icon={<FiChevronLeft />}
                  aria-label="Foto anterior"
                  size="sm"
                  position="absolute"
                  left={2}
                  top="50%"
                  transform="translateY(-50%)"
                  onClick={handlePrev}
                />
                <IconButton
                  icon={<FiChevronRight />}
                  aria-label="Foto siguiente"
                  size="sm"
                  position="absolute"
                  right={2}
                  top="50%"
                  transform="translateY(-50%)"
                  onClick={handleNext}
                />
              </>
            )}
          </Box>
          {imagenes.length > 1 && (
            <HStack spacing={2} mt={3} overflowX="auto">
              {imagenes.map((img, idx) => (
                <Image
                  key={img}
                  src={resolveImageUrl(img)}
                  alt={`Foto ${idx + 1}`}
                  boxSize="48px"
                  objectFit="cover"
                  borderWidth="2px"
                  borderColor={idx === currentIndex ? "teal.400" : "transparent"}
                  borderRadius="md"
                  cursor="pointer"
                  onClick={() => handleSelect(idx)}
                  opacity={idx === currentIndex ? 1 : 0.6}
                  transition="opacity 0.2s"
                />
              ))}
            </HStack>
          )}
        </Box>

        {/* Datos, stock y descripción */}
        <Stack spacing={5}>
          <Box>
            <HStack spacing={2} mb={2} wrap="wrap">
              {products.catalogo && <Badge textTransform="none">{products.catalogo}</Badge>}
              {products.modelo && <Badge textTransform="none" colorScheme="purple">{products.modelo}</Badge>}
              {products.variante && <Badge textTransform="none" colorScheme="orange">{products.variante}</Badge>}
              {products.activo === false && <Badge colorScheme="red">Inactivo</Badge>}
            </HStack>
            <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight={700} lineHeight={1.15}>
              {products.nombre}
            </Heading>
            <HStack spacing={3} mt={3} align="baseline">
              <Text fontSize="3xl" fontWeight={700} color={precioColor} className="tnum">
                {formatPrice(precioCalculado)}
              </Text>
              <Badge colorScheme={totalStock > 0 ? "green" : "red"} textTransform="none">
                {totalStock > 0 ? `${totalStock} en stock` : "Sin stock"}
              </Badge>
            </HStack>
          </Box>

          <StockPanel producto={products} onProductoActualizado={(p) => setProducts((prev) => ({ ...prev, ...p }))} />

          {products.descripcion && (
            <Box bg={cardBg} borderWidth="1px" borderColor={cardBorder} borderRadius="xl" p={5}>
              <Text fontWeight={700} mb={2}>Descripción</Text>
              <Descripcion texto={products.descripcion} color={muted} />
            </Box>
          )}
        </Stack>
      </SimpleGrid>

      {/* Precios por plataforma: plegado para que no ocupe lugar */}
      <Accordion allowToggle mt={{ base: 6, md: 8 }} mb={{ base: 10, md: 16 }}>
        <AccordionItem borderWidth="1px" borderColor={cardBorder} borderRadius="xl" bg={cardBg}>
          <AccordionButton px={5} py={4} borderRadius="xl">
            <Box flex="1" textAlign="left">
              <Text fontWeight={700} color={plataformaHeadingColor}>Precios por plataforma</Text>
              <Text fontSize="sm" color={plataformaMutedColor}>
                Mercado Libre y Tienda Nube, con las comisiones de Configuración
              </Text>
            </Box>
            <AccordionIcon />
          </AccordionButton>
          <AccordionPanel px={5} pb={5}>
        <Stack
          direction={{ base: "column", lg: "row" }}
          spacing={6}
          align="stretch"
        >
          <Box
            flex="1"
            borderWidth="1px"
            borderColor={plataformaCardBorder}
            borderRadius="lg"
            bg={plataformaCardBg}
            p={5}
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Text fontWeight="bold" fontSize="lg">
                Mercado Libre
              </Text>
              <Badge colorScheme="teal" fontSize="0.8em">
                Base {mercadoLibrePrices[0]?.basePercent ?? 0}%
              </Badge>
            </Flex>
            <Wrap spacing={4}>
              {mercadoLibrePrices.map((plan) => (
                <WrapItem key={plan.key}>
                  <Box
                    borderWidth="1px"
                    borderColor={plataformaCardBorder}
                    borderRadius="md"
                    bg={plataformaInnerBg}
                    p={3}
                    minW="220px"
                  >
                    <Text fontWeight="semibold" fontSize="sm">
                      {plan.label}
                    </Text>
                    <Text fontSize="xs" color={plataformaMutedColor} mt={1}>
                      Comisión {plan.comisionTotalPercent}% (Base {plan.basePercent}% + Cuotas {plan.extraPercent}%)
                    </Text>
                    <Badge
                      colorScheme={plan.badgeColor}
                      fontSize="0.85em"
                      px={3}
                      py={1}
                      mt={3}
                      w="fit-content"
                    >
                      {formatPrice(plan.precio)}
                    </Badge>
                  </Box>
                </WrapItem>
              ))}
            </Wrap>
          </Box>
          <Box
            flex="1"
            borderWidth="1px"
            borderColor={plataformaCardBorder}
            borderRadius="lg"
            bg={plataformaCardBg}
            p={5}
          >
            <Text fontWeight="bold" fontSize="lg" mb={4}>
              Tienda Nube
            </Text>
            <Stack direction={{ base: "column", md: "row" }} spacing={4}>
              <Box
                flex="1"
                borderWidth="1px"
                borderColor={plataformaCardBorder}
                borderRadius="md"
                bg={plataformaInnerBg}
                p={3}
              >
                <Text fontWeight="semibold">Venta base</Text>
                <Text fontSize="xs" color={plataformaMutedColor} mt={1}>
                  Comisión {nubeBasePercent}%
                </Text>
                <Badge colorScheme="teal" fontSize="0.85em" px={3} py={1} mt={3}>
                  {formatPrice(valorNube)}
                </Badge>
              </Box>
              <Box
                flex="1"
                borderWidth="1px"
                borderColor={plataformaCardBorder}
                borderRadius="md"
                bg={plataformaInnerBg}
                p={3}
              >
                <Text fontWeight="semibold">Venta con cuotas</Text>
                <Text fontSize="xs" color={plataformaMutedColor} mt={1}>
                  Comisión {nubeCuotasTotalPercent}% (Base {nubeBasePercent}% + Cuotas {nubeCuotasExtraPercent}%)
                </Text>
                <Badge colorScheme="teal" fontSize="0.85em" px={3} py={1} mt={3}>
                  {formatPrice(valorNubeCuotas)}
                </Badge>
              </Box>
            </Stack>
          </Box>
        </Stack>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>

          <Modal isOpen={isOpen} onClose={onClose} isCentered>
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>¿Eliminar producto?</ModalHeader>
              <ModalBody>
                ¿Estás seguro de que quieres eliminar este producto? Esta acción
                no se puede deshacer.
              </ModalBody>
              <ModalFooter>
                <Button
                  colorScheme="red"
                  mr={3}
                  onClick={async () => {
                    await handleDelete();
                    onClose();
                  }}
                >
                  Sí, eliminar
                </Button>
                <Button variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
    </Container>
  );
};
