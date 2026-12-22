import {
  Box, Heading, VStack, HStack, FormControl, FormLabel, Input,
  Textarea, Button, InputGroup, InputLeftAddon, useToast,
  useColorModeValue, Text,
  Select, Checkbox
} from "@chakra-ui/react";
import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useItems, useGetAllPlantillas } from "../../hooks/index.js";
import { useAddVenta } from "../../hooks/ventas/useAddVenta.js";
import { useUpdateVentas } from "../../hooks/ventas/useUpdateVentas.js";
import api from "../../services/auth.service.js";

const mediosVenta = [
  { value: "mercado_libre", label: "Mercado Libre" },
  { value: "instagram", label: "Instagram" },
  { value: "nube", label: "Nube" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "otro", label: "Otro" },
];

const getProductoPrecioCatalogo = (producto) => {
  if (!producto) return 0;
  const raw = producto.precioActual ?? producto.precio ?? 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const ItemAddVenta = () => {
  const { productsData = [] } = useItems();
  const { plantillasData = [], loading: plantillasLoading } = useGetAllPlantillas();
  const { addVenta, loading } = useAddVenta();
  const { updateVenta } = useUpdateVentas();
  const navigate = useNavigate();
  const toast = useToast();
  const { id: ventaId } = useParams();
  const loadedRef = useRef(false);
  const isDraftLoaded = useRef(!ventaId);
  const draftKey = `venta_draft_${ventaId || "new"}`;

  const card = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const suggestionHover = useColorModeValue("gray.100", "gray.700");

  const [form, setForm] = useState({
    fecha: new Date().toISOString().split("T")[0],
    cliente: "",
    medio: mediosVenta[0].value,
    productoNombre: "",
    productoId: "",
    varianteId: "", // si el producto tiene variantes con stock propio
    plantillaId: "",
    plantillaNombre: "",
    cantidad: 1,
    descontarStock: true, // descuenta lo que haya en stock; lo que falta se fabrica
    precioManual: "",
    precioUnitario: "",
    descripcion: "",
    valorEnvio: "",
    seña: "",
    fechaLimite: "",
  });

  // Sugerencias de producto
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchProducto, setSearchProducto] = useState("");
  // Sugerencias de plantillas
  const [showPlantillaSuggestions, setShowPlantillaSuggestions] = useState(false);
  const [searchPlantilla, setSearchPlantilla] = useState("");

  // Restaurar borrador al montar (solo para ventas nuevas)
  useEffect(() => {
    if (ventaId) return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.form) setForm(draft.form);
      if (draft.searchProducto) setSearchProducto(draft.searchProducto);
      if (draft.searchPlantilla) setSearchPlantilla(draft.searchPlantilla);
    } catch { /* borrador corrupto, ignorar */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Guardar borrador en sessionStorage (seguridad ante recargas)
  useEffect(() => {
    if (!isDraftLoaded.current) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(draftKey, JSON.stringify({ form, searchProducto, searchPlantilla }));
      } catch { /* sessionStorage lleno o deshabilitado */ }
    }, 800);
    return () => clearTimeout(timer);
  }, [form, searchProducto, searchPlantilla, draftKey]);

  const priceFormatter = useMemo(
    () =>
      new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    []
  );
  const formatCurrency = (value) => priceFormatter.format(Number(value || 0));

  const productOptions = Array.isArray(productsData) ? productsData : [];
  const selectedProduct = productOptions.find((p) => p._id === form.productoId);
  // Stock: en una venta ya guardada, lo que ella misma descontó vuelve a estar
  // disponible para ella (si sigue siendo el mismo producto).
  const [stockOriginal, setStockOriginal] = useState({ productoId: "", varianteId: "", unidades: 0 });
  const variantesProducto = Array.isArray(selectedProduct?.variantes) ? selectedProduct.variantes : [];
  const tieneVariantes = variantesProducto.length > 0;
  const selectedVariante = variantesProducto.find((v) => v._id === form.varianteId) || null;
  const stockBase = tieneVariantes ? Number(selectedVariante?.stock || 0) : Number(selectedProduct?.stock || 0);
  const mismoOriginal =
    selectedProduct &&
    stockOriginal.productoId === selectedProduct._id &&
    String(stockOriginal.varianteId || "") === String(form.varianteId || "");
  const stockDisponible = selectedProduct ? stockBase + (mismoOriginal ? stockOriginal.unidades : 0) : 0;
  const cantidadNum = Number(form.cantidad || 0);
  const descontarStock = selectedProduct ? form.descontarStock !== false : false;
  const stockNoAlcanza = descontarStock && cantidadNum > stockDisponible;
  const aFabricar = stockNoAlcanza ? cantidadNum - stockDisponible : 0;

  const plantillasOptions = Array.isArray(plantillasData) ? plantillasData : [];
  const selectedPlantilla = plantillasOptions.find((p) => p._id === form.plantillaId);
  const plantillaCostoBase = selectedPlantilla
    ? Number(selectedPlantilla.precioFinal ?? selectedPlantilla.costoTotal ?? 0)
    : null;
  const precioCatalogoActual = selectedProduct
    ? getProductoPrecioCatalogo(selectedProduct)
    : null;
  const precioUnit = Number(form.precioUnitario || 0);
  const subtotal = Number(form.cantidad || 0) * precioUnit;
  const valorTotal = subtotal + Number(form.valorEnvio || 0);
  // Lo ya cobrado aparte de la seña (por ejemplo, si se marcó pagada) se
  // respeta al editar, igual que en el backend.
  const [pagadoAparteDeSeña, setPagadoAparteDeSeña] = useState(0);
  const restanPreview = Math.max(0, valorTotal - Number(form.seña || 0) - pagadoAparteDeSeña);

  // Handlers
  const onChange = (key, number = false) => (e) => {
    const rawValue = e.target.value;
    const value = number ? (rawValue === "" ? "" : Number(rawValue)) : rawValue;
    setForm(prev => ({ ...prev, [key]: value }));
  };

  // Handler para producto (buscador + sugerencias)
  const onChangeProducto = (e) => {
    const texto = e.target.value;
    setSearchProducto(texto);
    setForm(prev => ({
      ...prev,
      productoNombre: texto,
      productoId: "", // resetea el id si escribe manualmente
      varianteId: "",
      precioManual: prev.productoId ? prev.precioUnitario : prev.precioManual,
    }));
    setShowSuggestions(true);
  };

  const onBlurProducto = () => {
    setTimeout(() => setShowSuggestions(false), 150);
    // Si coincide con un producto, setea el id
    const productoCoincide = productOptions.find(
      (p) => `${p.nombre ?? ""} ${p.modelo ?? ""}`.trim().toLowerCase() === form.productoNombre.trim().toLowerCase()
    );
    setForm(prev => {
      const productoId = productoCoincide ? productoCoincide._id : "";
      const next = {
        ...prev,
        varianteId: productoId === prev.productoId ? prev.varianteId : "",
        productoId,
        precioManual: productoCoincide ? "" : prev.precioManual,
      };
      if (productoCoincide && productoId !== prev.productoId) {
        next.precioUnitario = getProductoPrecioCatalogo(productoCoincide);
      }
      return next;
    });
  };

  const onSelectSuggestion = (producto) => {
    const nombreModelo = `${producto.nombre ?? ""} ${producto.modelo ?? ""}`.trim();
    setForm(prev => ({
      ...prev,
      productoNombre: nombreModelo,
      productoId: producto._id,
      varianteId: prev.productoId === producto._id ? prev.varianteId : "",
      descontarStock: prev.productoId === producto._id ? prev.descontarStock : true,
      precioManual: "",
      precioUnitario:
        prev.productoId === producto._id
          ? prev.precioUnitario
          : getProductoPrecioCatalogo(producto),
    }));
    setShowSuggestions(false);
  };

  const applyPlantillaSelection = (plantilla) => {
    setForm((prev) => {
      if (!plantilla) {
        return { ...prev, plantillaId: "", plantillaNombre: prev.plantillaNombre };
      }

      const next = {
        ...prev,
        plantillaId: plantilla._id ?? "",
        plantillaNombre: plantilla.nombre ?? prev.plantillaNombre,
      };

      if (!prev.productoId) {
        const precioSugerido = Number(plantilla.precioFinal ?? plantilla.costoTotal ?? 0);
        if (Number.isFinite(precioSugerido) && precioSugerido > 0) {
          next.precioManual = precioSugerido;
          next.precioUnitario = precioSugerido;
        }
      }

      return next;
    });
  };

  const onChangePlantilla = (e) => {
    const texto = e.target.value;
    setSearchPlantilla(texto);
    setForm((prev) => ({
      ...prev,
      plantillaNombre: texto,
      plantillaId: "",
    }));
    setShowPlantillaSuggestions(true);
  };

  const onBlurPlantilla = () => {
    setTimeout(() => setShowPlantillaSuggestions(false), 150);
    const plantillaCoincide = plantillasOptions.find(
      (p) => (p.nombre ?? "").trim().toLowerCase() === form.plantillaNombre.trim().toLowerCase()
    );
    if (plantillaCoincide) {
      applyPlantillaSelection(plantillaCoincide);
      setSearchPlantilla(plantillaCoincide.nombre ?? "");
    }
  };

  const onSelectPlantillaSuggestion = (plantilla) => {
    applyPlantillaSelection(plantilla);
    setSearchPlantilla(plantilla.nombre ?? "");
    setShowPlantillaSuggestions(false);
  };

  const handlePrecioUnitarioChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue === "" ? "" : Number(rawValue);
    setForm((prev) => {
      const next = { ...prev, precioUnitario: numericValue };
      if (!prev.productoId) {
        next.precioManual = numericValue;
      }
      return next;
    });
  };

  const onSubmit = async () => {
    if (!form.cliente.trim()) {
      toast({ status: "warning", title: "Falta cliente" });
      return;
    }
    if (!form.productoNombre.trim()) {
      toast({ status: "warning", title: "Falta producto" });
      return;
    }
    if (!selectedProduct && Number(form.precioUnitario) <= 0) {
      toast({ status: "warning", title: "Falta precio unitario" });
      return;
    }
    if (Number(form.cantidad) <= 0) {
      toast({ status: "warning", title: "La cantidad debe ser mayor a 0" });
      return;
    }
    if (Number(form.seña) > valorTotal) {
      toast({ status: "warning", title: "La seña no puede superar el total" });
      return;
    }

    const isManualProduct = !selectedProduct;
    if (!isManualProduct && tieneVariantes && !form.varianteId) {
      toast({ status: "warning", title: "Elegí la variante", description: "Este producto tiene stock por variante." });
      return;
    }

    const payload = {
      fecha: new Date(form.fecha),
      cliente: form.cliente.trim(),
      medio: form.medio,
      productoId: isManualProduct ? undefined : form.productoId,
      varianteId: isManualProduct || !tieneVariantes ? null : form.varianteId,
      productoNombre: form.productoNombre.trim(),
      cantidad: Number(form.cantidad || 0),
      descontarStock: isManualProduct ? false : descontarStock,
      descripcion: form.descripcion.trim(),
      valorEnvio: Number(form.valorEnvio || 0),
      seña: Number(form.seña || 0),
      valorTotal: Number(valorTotal),
      precioManual: isManualProduct ? Number(form.precioUnitario || 0) : null,
      fechaLimite: form.fechaLimite ? form.fechaLimite : null,
    };

    if (form.plantillaId) {
      payload.plantillaId = form.plantillaId;
    }

    try {
      if (ventaId) {
        await updateVenta(ventaId, payload);
        toast({ status: "success", title: "Venta actualizada" });
      } else {
        await addVenta(payload);
        toast({
          status: "success",
          title: "Venta creada",
          description: aFabricar > 0
            ? stockDisponible > 0
              ? `Se descontaron ${stockDisponible} del stock y hay que fabricar ${aFabricar}.`
              : `No había stock: hay que fabricar ${aFabricar}.`
            : undefined,
        });
      }
      sessionStorage.removeItem(draftKey);
      navigate("/ventas");
    } catch (err) {
      toast({
        status: "error",
        title: "No se pudo guardar la venta",
        description: err.response?.data?.mensaje || err.response?.data?.error || err.message,
      });
    }
  };

  useEffect(() => {
    if (!ventaId) return;
    if (loadedRef.current) return;
    const load = async () => {
      try {
        const res = await api.get(`/api/ventas/${ventaId}`);
        const v = res.data;
        const fmt = (d) => (d ? new Date(d).toISOString().split("T")[0] : "");
        const cantidadVenta = Number(v.cantidad || 0) || 1;
        const netoVenta = Number(v.valorTotal ?? 0) - Number(v.valorEnvio ?? 0);
        const precioUnitarioVenta = Number.isFinite(netoVenta / cantidadVenta)
          ? netoVenta / cantidadVenta
          : 0;
        setPagadoAparteDeSeña(
          Math.max(0, Number(v.valorTotal || 0) - Number(v.restan || 0) - Number(v.seña || 0))
        );
        setForm((prev) => ({
          ...prev,
          fecha: fmt(v.fecha),
          cliente: v.cliente || "",
          medio: v.medio || mediosVenta[0].value,
          productoId: v.producto?._id || v.producto || "",
          varianteId: v.variante || "",
          productoNombre: v.productoNombre || (v.producto ? `${v.producto.nombre ?? ""} ${v.producto.modelo ?? ""}`.trim() : ""),
          plantillaId: v.plantilla?._id || v.plantilla || "",
          plantillaNombre: v.plantilla?.nombre || prev.plantillaNombre,
          cantidad: v.cantidad || 1,
          descontarStock: Boolean(v.descuentaStock),
          descripcion: v.descripcion || v.descripcionVenta || "",
          valorEnvio: v.valorEnvio ?? "",
          seña: v.seña ?? "",
          precioManual:
            v.producto?._id || v.producto ? "" : precioUnitarioVenta,
          precioUnitario: precioUnitarioVenta,
          fechaLimite: fmt(v.fechaLimite),
        }));
        setStockOriginal({
          productoId: v.producto?._id || v.producto || "",
          varianteId: v.variante || "",
          unidades: Number(v.stockDescontado || 0),
        });
        if (v.plantilla?.nombre) {
          setSearchPlantilla(v.plantilla.nombre);
        }
        isDraftLoaded.current = true;
        loadedRef.current = true;
        try {
          const raw = sessionStorage.getItem(draftKey);
          if (raw) {
            const draft = JSON.parse(raw);
            if (draft.form) setForm(draft.form);
            if (draft.searchProducto) setSearchProducto(draft.searchProducto);
            if (draft.searchPlantilla) setSearchPlantilla(draft.searchPlantilla);
          }
        } catch { /* borrador corrupto, ignorar */ }
      } catch (err) {
        console.error("Error cargando venta:", err);
      }
    };
    load();
  }, [ventaId]);

  return (
    <Box p={{ base: 3, md: 5 }} maxW="1200px" mx="auto">
      <Heading size="md" mb={3}>{ventaId ? "Editar venta" : "Agregar venta"}</Heading>
      <VStack
        bg={card}
        borderWidth="1px"
        borderColor={border}
        borderRadius="xl"
        p={{ base: 3, md: 5 }}
        spacing={{ base: 3, md: 4 }}
        align="stretch"
      >
        <HStack spacing={{ base: 3, md: 4 }} align="flex-end" flexWrap={{ base: "wrap", "2xl": "nowrap" }}>
          <FormControl minW="200px" flex="1">
            <FormLabel>Fecha</FormLabel>
            <Input type="date" value={form.fecha} onChange={onChange("fecha")} />
          </FormControl>
          <FormControl minW="220px" flex="1">
            <FormLabel>Cliente</FormLabel>
            <Input value={form.cliente} onChange={onChange("cliente")} />
          </FormControl>
          <FormControl minW="200px" flex="1">
            <FormLabel>Medio</FormLabel>
            <Select value={form.medio} onChange={onChange("medio")}>
              {mediosVenta.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </FormControl>
        </HStack>
        <HStack spacing={{ base: 3, md: 4 }} align="stretch" flexWrap={{ base: "wrap", "2xl": "nowrap" }}>
          <FormControl position="relative" flex="2" minW={{ base: "100%", md: "320px" }}>
            <FormLabel>Producto</FormLabel>
            <Textarea
              value={form.productoNombre}
              onChange={onChangeProducto}
              onFocus={() => setShowSuggestions(true)}
              onBlur={onBlurProducto}
              placeholder="Buscar o escribir producto"
              autoComplete="off"
              minH="40px"
            />
            {showSuggestions && (
              <Box
                position="absolute"
                top="100%"
                left={0}
                width="250px"
                bg={card}
                borderWidth="1px"
                borderStyle="solid"
                borderColor={border}
                borderRadius="md"
                boxShadow="xl"
                zIndex={10}
                maxH="200px"
                overflowY="auto"
                mt={1}
                p={1}
              >
                {productOptions
                  .filter((producto) =>
                    `${producto.nombre ?? ""} ${producto.modelo ?? ""}`
                      .toLowerCase()
                      .includes(searchProducto.toLowerCase())
                  )
                  .map((producto) => (
                    <Box
                      key={producto._id}
                      onClick={() => onSelectSuggestion(producto)}
                      cursor="pointer"
                      px={2}
                      py={1}
                      _hover={{ bg: suggestionHover }}
                    >
                      {producto.nombre} {producto.modelo}
                    </Box>
                  ))}
                {productOptions.filter((producto) =>
                  `${producto.nombre ?? ""} ${producto.modelo ?? ""}`
                    .toLowerCase()
                    .includes(searchProducto.toLowerCase())
                ).length === 0 && (
                  <Text px={2} py={1} color={muted}>
                    No hay coincidencias. Se agregará como producto nuevo.
                  </Text>
                )}
              </Box>
            )}
            {selectedProduct && (
              <Text fontSize="sm" color={muted} mt={2}>
                Precio catálogo actualizado: {formatCurrency(precioCatalogoActual ?? 0)} · Precio fijado para esta venta: {formatCurrency(precioUnit)}
                {selectedProduct.planillaCosto ? " · Tiene planilla asociada" : ""}
              </Text>
            )}
            {selectedProduct && tieneVariantes && (
              <FormControl mt={3} isRequired>
                <FormLabel fontSize="sm" mb={1}>Variante</FormLabel>
                <Select
                  size="sm"
                  placeholder="Elegí la variante"
                  value={form.varianteId}
                  onChange={(e) => setForm((prev) => ({ ...prev, varianteId: e.target.value }))}
                >
                  {variantesProducto.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.nombre} ({Number(v.stock || 0)} en stock)
                    </option>
                  ))}
                </Select>
              </FormControl>
            )}
            {selectedProduct && (!tieneVariantes || form.varianteId) && (
              <Box mt={2}>
                <Checkbox
                  isChecked={descontarStock}
                  onChange={(e) => setForm((prev) => ({ ...prev, descontarStock: e.target.checked }))}
                  colorScheme="teal"
                >
                  <Text as="span" fontSize="sm">
                    Descontar del stock{" "}
                    <Text as="span" color={muted}>
                      (hay {stockDisponible} {stockDisponible === 1 ? "unidad" : "unidades"})
                    </Text>
                  </Text>
                </Checkbox>
                {stockNoAlcanza ? (
                  <Text fontSize="xs" color="orange.400" mt={1} fontWeight="medium">
                    {stockDisponible > 0
                      ? `⚠️ Stock insuficiente: se descuentan ${stockDisponible} y hay que fabricar ${aFabricar}.`
                      : `⚠️ No hay stock: se va a fabricar (${aFabricar} ${aFabricar === 1 ? "unidad" : "unidades"}).`}
                  </Text>
                ) : !descontarStock ? (
                  <Text fontSize="xs" color={muted} mt={1}>
                    No toca el stock.
                  </Text>
                ) : null}
              </Box>
            )}
          </FormControl>
          <FormControl flex="1" minW={{ base: "100%", md: "260px" }} position="relative">
            <FormLabel>Plantilla guardada</FormLabel>
            <Textarea
              value={form.plantillaNombre}
              onChange={onChangePlantilla}
              onFocus={() => setShowPlantillaSuggestions(true)}
              onBlur={onBlurPlantilla}
              placeholder={plantillasLoading ? "Cargando plantillas..." : "Buscar o escribir plantilla"}
              isDisabled={plantillasLoading}
              autoComplete="off"
              minH="40px"
            />
            {showPlantillaSuggestions && !plantillasLoading && (
              <Box
                position="absolute"
                top="100%"
                left={0}
                width="250px"
                bg={card}
                borderWidth="1px"
                borderStyle="solid"
                borderColor={border}
                borderRadius="md"
                boxShadow="xl"
                zIndex={10}
                maxH="200px"
                overflowY="auto"
                mt={1}
                p={1}
              >
                {plantillasOptions
                  .filter((plantilla) =>
                    (plantilla.nombre ?? "")
                      .toLowerCase()
                      .includes(searchPlantilla.toLowerCase())
                  )
                  .map((plantilla) => (
                    <Box
                      key={plantilla._id}
                      onClick={() => onSelectPlantillaSuggestion(plantilla)}
                      cursor="pointer"
                      px={2}
                      py={1}
                      _hover={{ bg: suggestionHover }}
                    >
                      {plantilla.nombre}
                      {plantilla.tipoProyecto ? ` · ${plantilla.tipoProyecto}` : ""}
                    </Box>
                  ))}
                {plantillasOptions.filter((plantilla) =>
                  (plantilla.nombre ?? "")
                    .toLowerCase()
                    .includes(searchPlantilla.toLowerCase())
                ).length === 0 && (
                  <Text px={2} py={1} color={muted}>
                    No hay plantillas coincidentes.
                  </Text>
                )}
              </Box>
            )}
            {selectedPlantilla && (
              <Text fontSize="sm" color={muted} mt={2}>
                {selectedPlantilla.tipoProyecto || "Proyecto general"}
                {selectedPlantilla.categoria ? ` · ${selectedPlantilla.categoria}` : ""}
                {Number.isFinite(plantillaCostoBase) && plantillaCostoBase > 0
                  ? ` · Costo base: $${plantillaCostoBase.toLocaleString("es-AR")}`
                  : ""}
              </Text>
            )}
          </FormControl>
          <FormControl
            minW={{ base: "48%", md: "110px" }}
            flex={{ base: "1 1 45%", xl: "0 0 110px" }}
            maxW="120px"
          >
            <FormLabel>Cantidad</FormLabel>
            <Input type="number" value={form.cantidad} onChange={onChange("cantidad", true)}  />
          </FormControl>
          <FormControl minW={{ base: "48%", md: "180px" }} flex="1">
            <FormLabel>Precio unitario</FormLabel>
            <Input
              type="number"
              value={form.precioUnitario}
              onChange={handlePrecioUnitarioChange}
              isDisabled={Boolean(selectedProduct)}
              placeholder={selectedProduct ? "Precio del catálogo" : "Ingresá el precio"}
            />
          </FormControl>
          <FormControl
            minW={{ base: "48%", md: "180px" }}
            flex={{ base: "1 1 45%", xl: "0 0 180px" }}
            maxW="230px"
          >
            <FormLabel>Fecha Limite</FormLabel>
            <Input
              type="date"
              value={form.fechaLimite}
              onChange={onChange("fechaLimite")}
            />
          </FormControl>
        </HStack>
        <FormControl>
          <FormLabel>Descripción</FormLabel>
          <Textarea value={form.descripcion} onChange={onChange("descripcion")} />
        </FormControl>
        <HStack spacing={{ base: 3, md: 4 }} flexWrap={{ base: "wrap", "2xl": "nowrap" }}>
          <FormControl minW={{ base: "48%", md: "200px" }} flex="1">
            <FormLabel>Envío</FormLabel>
            <InputGroup size="sm">
              <InputLeftAddon children="$" />
              <Input type="number" value={form.valorEnvio} onChange={onChange("valorEnvio", true)} />
            </InputGroup>
          </FormControl>
          <FormControl minW={{ base: "48%", md: "200px" }} flex="1">
            <FormLabel>Seña</FormLabel>
            <InputGroup size="sm">
              <InputLeftAddon children="$" />
              <Input type="number" value={form.seña} onChange={onChange("seña", true)} />
            </InputGroup>
          </FormControl>
          <FormControl minW={{ base: "48%", md: "200px" }} flex="1" isReadOnly>
            <FormLabel>Total</FormLabel>
            <InputGroup size="sm">
              <InputLeftAddon children="$" />
              <Input value={valorTotal} readOnly className="tnum" fontWeight="semibold" />
            </InputGroup>
          </FormControl>
          <FormControl minW={{ base: "48%", md: "200px" }} flex="1" isReadOnly>
            <FormLabel>Restan</FormLabel>
            <InputGroup size="sm">
              <InputLeftAddon children="$" />
              <Input value={restanPreview} readOnly className="tnum" fontWeight="semibold" />
            </InputGroup>
          </FormControl>
        </HStack>
        <HStack justify="flex-end" flexWrap="wrap" spacing={2}>
          <Button variant="ghost" onClick={() => navigate("/ventas")} w={{ base: "100%", sm: "auto" }}>
            Cancelar
          </Button>
          <Button colorScheme="teal" onClick={onSubmit} isLoading={loading} w={{ base: "100%", sm: "auto" }}>
            Guardar
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
};