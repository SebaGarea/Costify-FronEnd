import {
  Box,
  Center,
  useColorModeValue,
  Heading,
  Text,
  Stack,
  Image,
  SimpleGrid,
  HStack,
  Button,
  MenuButton,
  MenuList,
  MenuItem,
  Menu,
  Spacer,
  Badge,
  VStack,
  Divider,
  Input,
  InputGroup,
  InputLeftElement,
} from "@chakra-ui/react";
import { FiChevronDown, FiPlus, FiSearch } from "react-icons/fi";
import { RiArrowRightLine } from "react-icons/ri";
import { useEffect } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { claveTexto, formatoPrecio, tituloPalabras } from "../../utils/formatoProductos.js";
import { recordarListadoProductos, tomarScrollARestaurar } from "../../utils/volverAProductos.js";
const BASE_URL = import.meta.env.VITE_API_URL;
const resolveImageUrl = (imagenes) => {
  if (!imagenes) return "";
  const first = Array.isArray(imagenes) ? imagenes[0] : imagenes;
  if (!first) return "";
  return first.startsWith("http") ? first : `${BASE_URL}${first}`;
};

const ITEMS_PER_PAGE = 10;

// Búsqueda sin acentos ni mayúsculas: "kiri" encuentra "Kiri-Khan", "porton" encuentra "Portón".
const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const coincideBusqueda = (p, busqueda) => {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;
  const texto = normalizar(
    [p.nombre, p.modelo, p.catalogo, p.variante, ...(p.variantes || []).map((v) => v.nombre)].join(" ")
  );
  return palabras.every((w) => texto.includes(w));
};

export const ItemListContainer = ({ products }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const selectedCatalogo = searchParams.get("catalogo") || null;
  const selectedModelo = searchParams.get("modelo") || null;
  const paginaUrl = parseInt(searchParams.get("pagina") || "1", 10);
  const orden = searchParams.get("orden") || "recientes";
  const busqueda = searchParams.get("q") || "";

  const updateParams = (updates) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      return next;
    }, { replace: true });
  };

  // Al volver de editar un producto: mismo scroll que antes de entrar.
  useEffect(() => {
    const y = tomarScrollARestaurar(location.search);
    if (y == null) return;
    const id = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const salirDelListado = () => recordarListadoProductos(location.search);

  const colorBg = useColorModeValue("white", "gray.800");
  const colorBgBox = useColorModeValue("gray.100", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const accentPrice = useColorModeValue("teal.600", "teal.300");
  const hoverBorder = useColorModeValue("teal.500", "teal.300");

  // Valores únicos sin repetir por mayúsculas, acentos o espacios ("porton" y "Portón" son uno).
  const unicos = (valores) => {
    const porClave = new Map();
    valores.filter(Boolean).forEach((v) => {
      const k = claveTexto(v);
      if (k && !porClave.has(k)) porClave.set(k, v);
    });
    return [...porClave.values()].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  };
  const mismoTexto = (a, b) => claveTexto(a) === claveTexto(b);

  const catalogosUnicos = unicos(products.map((p) => p.catalogo));

  // Modelos únicos según catálogo seleccionado
  const modelosUnicos = selectedCatalogo
    ? unicos(products.filter((p) => mismoTexto(p.catalogo, selectedCatalogo)).map((p) => p.modelo))
    : [];

  const filteredProducts = products.filter((p) => {
    if (!coincideBusqueda(p, busqueda)) return false;
    if (selectedCatalogo && !mismoTexto(p.catalogo, selectedCatalogo)) return false;
    if (selectedCatalogo && selectedModelo && !mismoTexto(p.modelo, selectedModelo)) return false;
    return true;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    // Stock 0 siempre al final
    const asinStock = (a.stock ?? 0) === 0;
    const bsinStock = (b.stock ?? 0) === 0;
    if (asinStock !== bsinStock) return asinStock ? 1 : -1;

    switch (orden) {
      case "nombre-az":
        return (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" });
      case "precio-asc": {
        const pa = Number(a.planillaCosto?.precioFinal ?? a.precioActual ?? a.precio ?? 0);
        const pb = Number(b.planillaCosto?.precioFinal ?? b.precioActual ?? b.precio ?? 0);
        return pa - pb;
      }
      case "precio-desc": {
        const pa = Number(a.planillaCosto?.precioFinal ?? a.precioActual ?? a.precio ?? 0);
        const pb = Number(b.planillaCosto?.precioFinal ?? b.precioActual ?? b.precio ?? 0);
        return pb - pa;
      }
      case "stock-desc":
        return (b.stock ?? 0) - (a.stock ?? 0);
      case "recientes":
      default:
        return b._id > a._id ? 1 : -1;
    }
  });

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / ITEMS_PER_PAGE));
  // Si al volver la página ya no existe (p. ej. el producto cambió de catálogo), mostrar la última.
  const currentPage = Math.min(Math.max(1, paginaUrl || 1), totalPages);
  const paginatedProducts = sortedProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <>
      <Box mb={2} p={2} bg={colorBgBox} borderRadius="xl" borderWidth="1px" borderColor={border}>
        <Stack direction={{ base: "column", md: "row" }} spacing={{ base: 2, md: 4 }} align={{ base: "stretch", md: "center" }}>
          <InputGroup size={{ base: "sm", md: "md" }} maxW={{ md: "260px" }}>
            <InputLeftElement pointerEvents="none">
              <FiSearch />
            </InputLeftElement>
            <Input
              placeholder="Buscar producto"
              value={busqueda}
              onChange={(e) => updateParams({ q: e.target.value || null, pagina: null })}
              aria-label="Buscar producto por nombre, modelo o variante"
            />
          </InputGroup>
          {/* Dropdown Catálogo */}
          <Menu>
            <MenuButton
              as={Button}
              rightIcon={<FiChevronDown />}
              size={{ base: "sm", md: "md" }}
            >
              {selectedCatalogo ? tituloPalabras(selectedCatalogo) : "Catálogo"}
            </MenuButton>
            <MenuList>
              {catalogosUnicos.map((cat) => (
                <MenuItem
                  key={cat}
                  onClick={() => {
                    updateParams({ catalogo: cat, modelo: null, pagina: null });
                  }}
                  justifyContent="center"
                >
                  {tituloPalabras(cat)}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>

          {/* Dropdown Modelo (dependiente de catálogo) */}
          <Menu isDisabled={!selectedCatalogo}>
            <MenuButton
              as={Button}
              rightIcon={<FiChevronDown />}
              size={{ base: "sm", md: "md" }}
            >
              {selectedModelo ? tituloPalabras(selectedModelo) : "Modelo"}
            </MenuButton>
            <MenuList>
              {modelosUnicos.length === 0 ? (
                <MenuItem disabled>Sin modelos</MenuItem>
              ) : (
                modelosUnicos.map((modelo) => (
                  <MenuItem
                    key={modelo}
                    onClick={() => { updateParams({ modelo, pagina: null }); }}
                    justifyContent="center"
                  >
                    {tituloPalabras(modelo)}
                  </MenuItem>
                ))
              )}
            </MenuList>
          </Menu>

          {(selectedCatalogo || selectedModelo || busqueda) && (
            <Button
              colorScheme="red"
              variant="outline"
              onClick={() => {
                updateParams({ catalogo: null, modelo: null, q: null, pagina: null });
              }}
              size={{ base: "sm", md: "md" }}
            >
              Borrar Filtros
            </Button>
          )}

          <Spacer display={{ base: "none", md: "block" }} />

          {/* Dropdown Ordenar por */}
          <Menu>
            <MenuButton
              as={Button}
              rightIcon={<FiChevronDown />}
              size={{ base: "sm", md: "md" }}
              variant="outline"
            >
              {{
                "recientes": "Más recientes",
                "nombre-az": "Nombre A-Z",
                "precio-asc": "Precio ↑",
                "precio-desc": "Precio ↓",
                "stock-desc": "Mayor stock",
              }[orden]}
            </MenuButton>
            <MenuList>
              {[
                { value: "recientes", label: "Más recientes" },
                { value: "nombre-az", label: "Nombre A-Z" },
                { value: "precio-asc", label: "Precio: menor a mayor" },
                { value: "precio-desc", label: "Precio: mayor a menor" },
                { value: "stock-desc", label: "Mayor stock primero" },
              ].map((op) => (
                <MenuItem
                  key={op.value}
                  onClick={() => updateParams({ orden: op.value === "recientes" ? null : op.value, pagina: null })}
                  fontWeight={orden === op.value ? "bold" : "normal"}
                >
                  {op.label}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>

          <Button
            as={Link}
            to={"/productos/itemAdd"}
            onClick={salirDelListado}
            colorScheme="teal"
            leftIcon={<FiPlus />}
            size={{ base: "sm", md: "md" }}
            width={{ base: "100%", md: "auto" }}
          >
            Agregar producto
          </Button>
        </Stack>
      </Box>

      <Center py={12}>
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing={8}>
          {paginatedProducts.map((product) => {
            const planilla = product?.planillaCosto ?? null;
            const costoPlanilla = Number(planilla?.costoTotal ?? 0);
            const precioPlanilla = Number(planilla?.precioFinal ?? 0);
            const gananciaPlanilla = precioPlanilla - costoPlanilla;
            const displayedPrice = Number(
              planilla?.precioFinal ?? product?.precioActual ?? product?.precio ?? 0
            );

            return (
            <Box
              key={product._id}
              role={"group"}
              p={4}
              maxW={"330px"}
              w={"full"}
              bg={colorBg}
              borderWidth="1px"
              borderColor={border}
              rounded={"xl"}
              pos={"relative"}
              zIndex={1}
              transition="border-color 0.15s ease, transform 0.15s ease"
              _hover={{ borderColor: hoverBorder, transform: "translateY(-2px)" }}
            >
              <Box
                rounded={"lg"}
                mt={0}
                pos={"relative"}
                height={"160px"}
                overflow={"hidden"}
              >
                <Image
                  rounded={"lg"}
                  height="160px"
                  width="100%"
                  objectFit={"cover"}
                  src={resolveImageUrl(product.imagenes)}
                  alt={product.nombre}
                />
              </Box>
              <Stack pt={4} align={"center"} spacing={2}>
                <Text
                  fontSize={"md"}
                  fontWeight={600}
                  textAlign="center"
                >
                  {product.nombre}
                </Text>

                {/* Información de la plantilla asociada */}
                {planilla ? (
                  <VStack spacing={2} w="full">
                    <Badge colorScheme="teal" fontSize="xs" px={2} py={1} textTransform="none">
                      Plantilla: {planilla.nombre}
                    </Badge>

                    {planilla.tipoProyecto && (
                      <Badge colorScheme="gray" fontSize="xs" px={2} py={1} textTransform="none">
                        {planilla.tipoProyecto}
                      </Badge>
                    )}

                    <VStack spacing={1} w="full">
                      <HStack justify="space-between" w="full">
                        <Text fontSize="xs" color={muted}>Costo Total:</Text>
                        <Text fontSize="xs" fontWeight="bold" color={muted} className="tnum">
                          ${formatoPrecio(costoPlanilla)}
                        </Text>
                      </HStack>

                      <HStack justify="space-between" w="full">
                        <Text fontSize="xs" color={muted}>Precio Plantilla:</Text>
                        <Text fontSize="xs" fontWeight="bold" color={muted} className="tnum">
                          ${formatoPrecio(precioPlanilla)}
                        </Text>
                      </HStack>

                      <HStack justify="space-between" w="full">
                        <Text fontSize="xs" color={muted}>Ganancia Plantilla:</Text>
                        <Text fontSize="xs" fontWeight="bold" color="orange.500" className="tnum">
                          ${formatoPrecio(gananciaPlanilla)}
                        </Text>
                      </HStack>
                    </VStack>

                    <Divider />
                  </VStack>
                ) : (
                  <Badge colorScheme="gray" fontSize="xs" px={2} py={1} textTransform="none">
                    Sin plantilla asociada
                  </Badge>
                )}
                
                <Text fontSize={"sm"} color={muted} textAlign="center" noOfLines={2}>
                  {product.descripcion}
                </Text>

                <Stack direction={"row"} align={"center"}>
                  <Text fontWeight={800} fontSize={"xl"} color={accentPrice} fontFamily="heading" className="tnum">
                    ${formatoPrecio(displayedPrice)}
                  </Text>
                  <Badge ml={2} colorScheme={Number(product.stock) > 0 ? "green" : "red"} textTransform="none">
                    {Number(product.stock) > 0 ? `Stock: ${product.stock}` : "Sin stock"}
                  </Badge>
                </Stack>
                {Array.isArray(product.variantes) && product.variantes.length > 0 && (
                  <Text fontSize="xs" color={muted} textAlign="center" noOfLines={2} className="tnum">
                    {product.variantes.map((v) => `${v.nombre} ${Number(v.stock || 0)}`).join(" · ")}
                  </Text>
                )}
                <Button
                  as={Link}
                  to={`/productos/${product._id}`}
                  onClick={salirDelListado}
                  colorScheme="teal"
                  variant="outline"
                  size="sm"
                  w="full"
                  rightIcon={<RiArrowRightLine />}
                >
                  Ver detalle
                </Button>
                <Text color={muted} fontSize="xs">
                  Id: …{product._id.slice(-8)}
                </Text>
              </Stack>
            </Box>
            );
          })}
        </SimpleGrid>
      </Center>

      {totalPages > 1 && (
        <HStack justify="center" spacing={4} pb={8}>
          <Button
            onClick={() => updateParams({ pagina: currentPage - 1 })}
            isDisabled={currentPage === 1}
            size="sm"
          >
            Anterior
          </Button>
          <Text fontSize="sm">
            Página {currentPage} de {totalPages}
          </Text>
          <Button
            onClick={() => updateParams({ pagina: currentPage + 1 })}
            isDisabled={currentPage === totalPages}
            size="sm"
          >
            Siguiente
          </Button>
        </HStack>
      )}
    </>
  );
};
