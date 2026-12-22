import {
  FormControl,
  FormLabel,
  FormHelperText,
  Input,
  Switch,
  Stack,
  Button,
  Textarea,
  Flex,
  useToast,
  Select,
  Box,
  Heading,
  Text,
  Badge,
  VStack,
  HStack,
  Divider,
  useColorModeValue,
} from "@chakra-ui/react";
import { useEffect, useState, useRef } from "react";
import {
  getProductById,
  createProduct,
  updateProduct,
} from "../../services/products.service.js";
import { useItems, invalidateProductsCache } from "../../hooks/productos/useItems.js";
import { useGetAllPlantillas } from "../../hooks/index.js";
import { useNavigate } from "react-router-dom";
import { formatoPrecio, redondearPrecio } from "../../utils/formatoProductos.js";
import { volverAListadoProductos } from "../../utils/volverAProductos.js";
import { VariantesEditor } from "./VariantesEditor.jsx";

// Variantes como viajan al backend (JSON dentro del FormData).
const variantesParaEnviar = (lista) =>
  lista.map((v) => ({
    ...(v._id ? { _id: v._id } : {}),
    nombre: String(v.nombre || "").trim(),
    ...(v._id ? {} : { stock: Number(v.stock) > 0 ? Math.trunc(Number(v.stock)) : 0 }),
  }));

const BASE_URL = import.meta.env.VITE_API_URL;
const resolveImageUrl = (imgPath) => {
  if (!imgPath) return "";
  return imgPath.startsWith("http") ? imgPath : `${BASE_URL}${imgPath}`;
};

// Formulario vacío, con los defaults del bot de ventas (iguales a los del backend).
const FORM_VACIO = {
  nombre: "",
  catalogo: "",
  modelo: "",
  precio: "",
  stock: "",
  descripcion: "",
  planillaCosto: "", // Relación con plantilla
  descripcionBot: "",
  variante: "",
  diasEntregaConStock: "2",
  diasFabricacion: "",
  visibleEnBot: true,
};

// Un borrador solo es válido si algún campo difiere del formulario vacío. Así evitamos
// que un borrador vacío (ej: el que queda tras guardar) pise los datos cargados.
const draftTieneContenido = (f) =>
  !!f &&
  Object.entries(f).some(
    ([k, v]) => String(v ?? "").trim() !== String(FORM_VACIO[k] ?? "").trim()
  );

// Dos formularios con los mismos valores (comparados como texto, como viajan en el FormData).
const mismoForm = (a, b) =>
  !!a && !!b &&
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    (k) => String(a[k] ?? "").trim() === String(b[k] ?? "").trim()
  );

// Mensaje del backend: { mensaje } (errores generales) o { errores: [{ msg }] } (validación).
const mensajeDeError = (err) =>
  err?.response?.data?.mensaje ||
  err?.response?.data?.errores?.map((e) => e.msg).join(". ") ||
  "No se pudo guardar el producto. Probá de nuevo.";

export const ItemAddProduct = ({ productId }) => {
  const [form, setForm] = useState(FORM_VACIO);
  
  // Hook para obtener todas las plantillas
  const { plantillasData, loading: loadingPlantillas } = useGetAllPlantillas();
  
  // Estado para almacenar la plantilla seleccionada completa
  const [plantillaSeleccionada, setPlantillaSeleccionada] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  // Productos que ya usan cada plantilla (una plantilla pertenece a un solo producto).
  const { productsData } = useItems();
  const duenoDePlantilla = new Map(
    (productsData || [])
      .filter((p) => p.planillaCosto && p._id !== productId)
      .map((p) => [p.planillaCosto?._id ?? p.planillaCosto, p.nombre])
  );
  // Lo que hay guardado en el servidor (en edición): un borrador igual a esto no es un cambio.
  const formServidor = useRef(null);
  const [imagenes, setImagenes] = useState([]);
  // Variantes con stock propio. Van aparte del formulario (no entran en el borrador).
  const [variantes, setVariantes] = useState([]);
  const variantesServidor = useRef("[]");
  const [imagenesActuales, setImagenesActuales] = useState([]);
  const isDraftLoaded = useRef(!productId);
  const draftKey = `product_draft_${productId || "new"}`;

  // Guardar borrador en sessionStorage (seguridad ante recargas)
  useEffect(() => {
    if (!isDraftLoaded.current) return;
    if (!draftTieneContenido(form)) return; // no persistir borradores vacíos
    // En edición, si no hay cambios respecto del servidor no hay borrador que guardar
    // (si no, abrir el formulario dejaba una copia que después pisaba datos más nuevos).
    if (mismoForm(form, formServidor.current)) {
      try { sessionStorage.removeItem(draftKey); } catch { /* sin sessionStorage */ }
      return;
    }
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(draftKey, JSON.stringify({ form }));
      } catch { /* sessionStorage lleno o deshabilitado */ }
    }, 800);
    return () => clearTimeout(timer);
  }, [form, draftKey]);

  // Restaurar borrador al montar (solo para productos nuevos)
  useEffect(() => {
    if (productId) return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draftTieneContenido(draft.form)) setForm({ ...FORM_VACIO, ...draft.form });
    } catch { /* borrador corrupto, ignorar */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Cargar datos si es edición
  useEffect(() => {
    if (productId) {
      getProductById(productId).then((res) => {
        const precioDesdePlanilla = res.data?.planillaCosto?.precioFinal;
        const precioCalculado =
          redondearPrecio(precioDesdePlanilla ?? res.data?.precioActual ?? res.data?.precio ?? "");
        const cargado = {
          nombre: res.data.nombre,
          catalogo: res.data.catalogo,
          modelo: res.data.modelo,
          precio: precioCalculado?.toString() || "",
          stock: res.data.stock,
          descripcion: res.data.descripcion ?? "",
          planillaCosto: res.data.planillaCosto?._id || "", // Cargar ID de plantilla si existe
          // Bot de ventas: los productos viejos no tienen estos campos → defaults.
          descripcionBot: res.data.descripcionBot ?? "",
          variante: res.data.variante ?? "",
          diasEntregaConStock: String(res.data.diasEntregaConStock ?? FORM_VACIO.diasEntregaConStock),
          diasFabricacion: res.data.diasFabricacion == null ? "" : String(res.data.diasFabricacion),
          visibleEnBot: res.data.visibleEnBot ?? true,
        };
        formServidor.current = cargado;
        setForm(cargado);
        const vars = (res.data.variantes || []).map((v) => ({ _id: v._id, nombre: v.nombre, stock: v.stock ?? 0 }));
        setVariantes(vars);
        variantesServidor.current = JSON.stringify(variantesParaEnviar(vars));
        // Emparejar cada imagen con su publicId de Cloudinary (por índice) para
        // poder borrar una sola sin afectar al resto.
        const urls = res.data.imagenes || [];
        const pids = res.data.imagenesPublicIds || [];
        setImagenesActuales(urls.map((url, i) => ({ url, publicId: pids[i] || "" })));
        setImagenes([]);
        
        // Si tiene plantilla asociada, cargarla para mostrar información
        if (res.data.planillaCosto) {
          setPlantillaSeleccionada(res.data.planillaCosto);
        }

        // Restaurar borrador con cambios no guardados (seguridad ante recargas)
        isDraftLoaded.current = true;
        try {
          const raw = sessionStorage.getItem(draftKey);
          if (raw) {
            const draft = JSON.parse(raw);
            const conBorrador = { ...cargado, ...draft.form };
            if (draftTieneContenido(draft.form) && !mismoForm(conBorrador, cargado)) setForm(conBorrador);
            else sessionStorage.removeItem(draftKey);
          }
        } catch { /* borrador corrupto, ignorar */ }
      });
    }
  }, [productId]);

  // Función para manejar el cambio de plantilla
  const handlePlantillaChange = (plantillaId) => {
    setForm(prev => ({ ...prev, planillaCosto: plantillaId }));
    
    // Encontrar la plantilla seleccionada para mostrar información
    const plantilla = plantillasData.find(p => p._id === plantillaId);
    setPlantillaSeleccionada(plantilla || null);
    
    // Opcional: Auto-llenar el precio basado en la plantilla
    if (plantilla && plantilla.precioFinal) {
      setForm(prev => ({ ...prev, precio: String(redondearPrecio(plantilla.precioFinal)) }));
    }
  };

  // Guarda el borrador ya (sin esperar el debounce), o lo borra si no hay cambios.
  const guardarBorrador = (f) => {
    try {
      if (mismoForm(f, formServidor.current) || !draftTieneContenido(f)) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ form: f }));
    } catch { /* sin sessionStorage */ }
  };

  const revertirPlantilla = () => {
    const servidor = formServidor.current;
    const plantillaServidor = servidor?.planillaCosto ?? "";
    if (form.planillaCosto === plantillaServidor) return;
    const rechazada = plantillasData.find((p) => p._id === form.planillaCosto);
    const precioDeLaRechazada = rechazada?.precioFinal != null && form.precio === String(redondearPrecio(rechazada.precioFinal));
    const revertido = {
      ...form,
      planillaCosto: plantillaServidor,
      ...(precioDeLaRechazada ? { precio: servidor?.precio ?? "" } : {}),
    };
    setForm(revertido);
    setPlantillaSeleccionada(plantillasData.find((p) => p._id === plantillaServidor) || null);
    guardarBorrador(revertido);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const listaVariantes = variantesParaEnviar(variantes);
    if (listaVariantes.some((v) => !v.nombre)) {
      toast({ title: "Falta el nombre de una variante", description: "Completalo o quitá esa fila.", status: "warning", duration: 4000, isClosable: true });
      return;
    }
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      // Editando, el stock no viaja: se ajusta desde Ver detalle.
      if (productId && key === "stock") return;
      formData.append(key, value);
    });
    const variantesJson = JSON.stringify(listaVariantes);
    if (productId ? variantesJson !== variantesServidor.current : listaVariantes.length > 0) {
      formData.append("variantes", variantesJson);
    }
    imagenes.forEach((img) => {
      formData.append("imagenes", img);
    });

    // En edición, avisamos qué imágenes actuales se conservan (las que no se
    // borraron). El backend mantiene esas, elimina el resto y agrega las nuevas.
    if (productId) {
      formData.append("keepImagenes", JSON.stringify(imagenesActuales.map((i) => i.url)));
      formData.append("keepPublicIds", JSON.stringify(imagenesActuales.map((i) => i.publicId)));
    }

    let result;
    setLoading(true);
    try {
      const res = productId
        ? await updateProduct(productId, formData, true) // Modo edición
        : await createProduct(formData, true); // Modo creación
      result = res.data;
      invalidateProductsCache();
    } catch (err) {
      // Ej: 409 si la plantilla ya es de otro producto. La plantilla vuelve a la del
      // servidor (y el precio, si lo había completado la plantilla rechazada); el resto
      // de los cambios queda en el borrador.
      revertirPlantilla();
      toast({
        title: "No se pudo guardar",
        description: mensajeDeError(err),
        status: "error",
        duration: 6000,
        isClosable: true,
      });
      return;
    } finally {
      setLoading(false);
    }

    if (result) {
      sessionStorage.removeItem(draftKey);
      // Actualizar las imágenes actuales con las devueltas por el servidor
      const prod = result?.data ?? result;
      if (prod?.imagenes) {
        const pids = prod.imagenesPublicIds || [];
        setImagenesActuales(prod.imagenes.map((url, i) => ({ url, publicId: pids[i] || "" })));
      }
      setImagenes([]);
      
      toast({
        title: productId ? "Producto actualizado." : "Producto agregado.",
        description: productId
          ? "El producto fue actualizado correctamente."
          : "El producto fue cargado correctamente.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      
      // Volver al listado de Productos con los mismos filtros, página y scroll.
      setTimeout(() => {
        volverAListadoProductos(navigate);
      }, 1000);
      
      setForm(FORM_VACIO);
    }
  };

  const handleFileChange = (e) => {
    const nuevas = Array.from(e.target.files);
    // Acumular en vez de reemplazar, para poder ir cargando de a una sin guardar.
    setImagenes((prev) => [...prev, ...nuevas]);
    // Limpiar el input para poder volver a elegir el mismo archivo si hace falta.
    e.target.value = "";
  };

  const handleRemoveImage = (idx) => {
    setImagenes((prev) => prev.filter((_, i) => i !== idx));
  };

  // Quita una imagen ya guardada de la lista (se borrará al guardar el producto).
  const handleRemoveCurrentImage = (idx) => {
    setImagenesActuales((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const surface = useColorModeValue("white", "gray.800");
  const surfaceBorder = useColorModeValue("gray.200", "gray.700");
  const infoBg = useColorModeValue("teal.50", "gray.900");
  const infoBorder = useColorModeValue("teal.200", "teal.600");
  const infoTitle = useColorModeValue("teal.700", "teal.200");
  const infoMuted = useColorModeValue("gray.600", "gray.400");

  return (
    <Flex minH="auto" align="center" justify="center">
      <form onSubmit={handleSubmit}>
        <Stack
          w="100%"
          maxW="2xl"
          minW={{ base: '90vw', md: '700px' }}
          p={8}
          bg={surface}
          borderWidth="1px"
          borderColor={surfaceBorder}
          borderRadius="xl"
          spacing={4}
        >
          <FormControl>
            <FormLabel>Nombre del producto</FormLabel>
            <Input
              type="text"
              name="nombre"
              placeholder="Nombre del producto"
              value={form.nombre}
              onChange={handleChange}
              required
            />
          </FormControl>
          <FormControl>
            <FormLabel>Catalogo</FormLabel>
            <Input
              type="text"
              name="catalogo"
              placeholder="Catalogo del producto"
              value={form.catalogo}
              onChange={handleChange}
              required
            />
          </FormControl>
          <FormControl>
            <FormLabel>Modelo</FormLabel>
            <Input
              type="text"
              name="modelo"
              placeholder="Modelo"
              value={form.modelo}
              onChange={handleChange}
              required
            />
          </FormControl>
          
          {/* Selector de Plantilla */}
          <FormControl>
            <FormLabel>Plantilla de Costos</FormLabel>
            <Select
              name="planillaCosto"
              placeholder="Seleccionar plantilla (opcional)"
              value={form.planillaCosto}
              onChange={(e) => handlePlantillaChange(e.target.value)}
              isLoading={loadingPlantillas}
            >
              {plantillasData.map((plantilla) => {
                const dueno = duenoDePlantilla.get(plantilla._id);
                return (
                  <option key={plantilla._id} value={plantilla._id} disabled={!!dueno}>
                    {plantilla.nombre} - {plantilla.precioFinal || plantilla.costoTotal ? `$${formatoPrecio(plantilla.precioFinal || plantilla.costoTotal)}` : "$N/A"}
                    {dueno ? ` (usada por ${dueno})` : ""}
                  </option>
                );
              })}
            </Select>
            <FormHelperText>
              Cada plantilla se usa en un solo producto. Las que ya tiene otro aparecen deshabilitadas.
            </FormHelperText>
          </FormControl>

          {/* Información de la plantilla seleccionada */}
          {plantillaSeleccionada && (
            <Box p={4} borderWidth="1px" borderColor={infoBorder} borderRadius="xl" bg={infoBg} >
              <VStack align="stretch" spacing={3}  >
                <Heading size="sm" color={infoTitle} textAlign={"center"} >
                  Información de la plantilla: {plantillaSeleccionada.nombre}
                </Heading>

                <HStack justify="space-between">
                  <Text fontSize="sm" color={infoMuted}>Tipo de proyecto:</Text>
                  <Badge colorScheme="gray" textTransform="none">{plantillaSeleccionada.tipoProyecto || 'N/A'}</Badge>
                </HStack>

                <HStack justify="space-between">
                  <Text fontSize="sm" color={infoMuted}>Costo total:</Text>
                  <Badge colorScheme="gray" className="tnum">${formatoPrecio(plantillaSeleccionada.costoTotal)}</Badge>
                </HStack>

                <HStack justify="space-between">
                  <Text fontSize="sm" color={infoMuted}>Precio final:</Text>
                  <Badge colorScheme="teal" className="tnum">${formatoPrecio(plantillaSeleccionada.precioFinal)}</Badge>
                </HStack>

                <HStack justify="space-between">
                  <Text fontSize="sm" color={infoMuted}>Ganancia:</Text>
                  <Badge colorScheme="orange" className="tnum">
                    ${formatoPrecio((plantillaSeleccionada.precioFinal || 0) - (plantillaSeleccionada.costoTotal || 0))}
                  </Badge>
                </HStack>

                <Divider />
                <Text fontSize="xs" color={infoMuted} textAlign={"center"}>
                  Esta plantilla se aplicará automáticamente al producto
                </Text>
              </VStack>
            </Box>
          )}
          
          <FormControl>
            <FormLabel>Precio</FormLabel>
            <Input
              type="number"
              name="precio"
              placeholder="Precio"
              value={form.precio}
              onChange={handleChange}
              required
            />
          </FormControl>
          {variantes.length === 0 && (
            <FormControl>
              <FormLabel>Stock</FormLabel>
              <Input
                type="number"
                name="stock"
                placeholder="Stock"
                value={form.stock}
                onChange={handleChange}
                isReadOnly={Boolean(productId)}
                required={!productId}
                min={0}
              />
              {productId && (
                <FormHelperText>El stock se ajusta desde Ver detalle, con + y −.</FormHelperText>
              )}
            </FormControl>
          )}
          <VariantesEditor
            variantes={variantes}
            onChange={setVariantes}
            esEdicion={Boolean(productId)}
            stockSinVariantes={form.stock}
          />
          <FormControl>
            <FormLabel>Descripción</FormLabel>
            <Textarea
              name="descripcion"
              placeholder="Descripción"
              value={form.descripcion}
              onChange={handleChange}
            />
          </FormControl>

          <Divider />
          <Box>
            <Heading size="sm">Bot de ventas</Heading>
            <Text fontSize="sm" color={infoMuted}>
              Cómo ve este producto el bot que atiende a los clientes por chat.
            </Text>
          </Box>
          <FormControl display="flex" alignItems="center" flexWrap="wrap">
            <FormLabel htmlFor="visibleEnBot" mb={0}>
              Visible en el bot
            </FormLabel>
            <Switch
              id="visibleEnBot"
              colorScheme="teal"
              isChecked={form.visibleEnBot}
              onChange={(e) => setForm((prev) => ({ ...prev, visibleEnBot: e.target.checked }))}
            />
            <FormHelperText w="100%">
              Si lo apagás, el bot no lo ofrece (sigue activo en Costify).
            </FormHelperText>
          </FormControl>
          <FormControl>
            <FormLabel>Descripción para clientes</FormLabel>
            <Textarea
              name="descripcionBot"
              placeholder="Ej: Mesa ratona de hierro y madera maciza, 90 x 50 cm"
              value={form.descripcionBot}
              onChange={handleChange}
              maxLength={1000}
            />
            <FormHelperText>Lo que lee el cliente. Si queda vacío, se usa la descripción.</FormHelperText>
          </FormControl>
          <FormControl>
            <FormLabel>Variante</FormLabel>
            <Input
              type="text"
              name="variante"
              placeholder="Ej: paraíso"
              value={form.variante}
              onChange={handleChange}
              maxLength={50}
            />
            <FormHelperText>Madera o terminación (ej: paraíso, pino).</FormHelperText>
          </FormControl>
          <Stack direction={{ base: "column", md: "row" }} spacing={4}>
            <FormControl>
              <FormLabel>Días para despachar con stock</FormLabel>
              <Input
                type="number"
                name="diasEntregaConStock"
                min={0}
                max={365}
                step={1}
                value={form.diasEntregaConStock}
                onChange={handleChange}
              />
              <FormHelperText>Días para despachar si hay stock (0 o 1 = inmediato).</FormHelperText>
            </FormControl>
            <FormControl>
              <FormLabel>Días de fabricación</FormLabel>
              <Input
                type="number"
                name="diasFabricacion"
                min={0}
                max={365}
                step={1}
                placeholder="Sin informar"
                value={form.diasFabricacion}
                onChange={handleChange}
              />
              <FormHelperText>Días para fabricarlo a pedido si no hay stock.</FormHelperText>
            </FormControl>
          </Stack>
          <Divider />

          <FormControl>
            <FormLabel>Imágenes</FormLabel>
            <input
              id="file-upload"
              type="file"
              name="imagenes"
              accept="image/jpeg,image/png,image/webp"
              multiple
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <Button
              as="label"
              htmlFor="file-upload"
              colorScheme="teal"
              variant="outline"
              mb={1}
              cursor="pointer"
            >
              Elegir imágenes
            </Button>
            {/* Previsualización de imágenes actuales (con opción de borrar) */}
            {imagenesActuales.length > 0 && (
              <Stack direction="row" spacing={2} mt={2} flexWrap="wrap">
                {imagenesActuales.map((img, idx) => (
                  <div
                    key={img.publicId || img.url || idx}
                    style={{ position: "relative", display: "inline-block" }}
                  >
                    <img
                      src={resolveImageUrl(img.url)}
                      alt={`actual-${idx}`}
                      style={{
                        width: 120,
                        height: 120,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid #ccc",
                      }}
                    />
                    <Button
                      size="xs"
                      colorScheme="red"
                      borderRadius="full"
                      onClick={() => handleRemoveCurrentImage(idx)}
                      style={{
                        position: "absolute",
                        top: -8,
                        right: -8,
                        padding: 0,
                        minWidth: 0,
                        width: 20,
                        height: 20,
                      }}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </Stack>
            )}
            {/* Previsualización de imágenes nuevas */}
            {imagenes.length > 0 && (
              <Stack direction="row" spacing={2} mt={2}>
                {imagenes.map((img, idx) => (
                  <div
                    key={idx}
                    style={{ position: "relative", display: "inline-block" }}
                  >
                    <img
                      src={URL.createObjectURL(img)}
                      alt={`preview-${idx}`}
                      style={{
                        width: 120,
                        height: 120,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid #ccc",
                      }}
                    />
                    <Button
                      size="xs"
                      colorScheme="red"
                      position="absolute"
                      top={-2}
                      right={-2}
                      borderRadius="full"
                      onClick={() => handleRemoveImage(idx)}
                      style={{
                        position: "absolute",
                        top: -8,
                        right: -8,
                        padding: 0,
                        minWidth: 0,
                        width: 20,
                        height: 20,
                      }}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </Stack>
            )}
          </FormControl>
          <Button type="submit" colorScheme="teal" isLoading={loading}>
            {productId ? "Actualizar Producto" : "Agregar Producto"}
          </Button>
        </Stack>
      </form>
    </Flex>
  );
};
