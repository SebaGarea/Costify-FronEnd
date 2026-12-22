import api from "./auth.service";

export async function getAllProducts() {
  return await api.get("/api/productos");
}

export async function getProductById(id) {
  return await api.get(`/api/productos/${id}`);
}

export async function getProductsByCatalogo(catalogo) {
  return await api.get(`/api/productos/catalogo/${catalogo}`);
}

export async function getProductsByModelo(modelo) {
  return await api.get(`/api/productos/modelo/${modelo}`);
}

export async function createProduct(productData, isFormData = false) {
  return await api.post(
    "/api/productos",
    productData,
    isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined
  );
}

export async function updateProduct(id, productData, isFormData = false) {
  return await api.put(
    `/api/productos/${id}`,
    productData,
    isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined
  );
}

export async function deleteProduct(id) {
  return await api.delete(`/api/productos/${id}`);
}
// Catálogo del bot de ventas: cada producto con lo que le falta y cómo lo ve el cliente.
export async function getCatalogoBot() {
  return await api.get("/api/productos/bot/catalogo");
}

// Guarda solo los campos del bot (JSON, sin tocar imágenes ni el resto del producto).
export async function updateProductoBot(id, camposBot) {
  return await api.put(`/api/productos/${id}`, camposBot);
}

// Ajuste rápido de stock: { delta } suma o resta, { valor } fija el número.
// varianteId es obligatorio si el producto tiene variantes.
export async function ajustarStockProducto(id, { delta, valor, varianteId } = {}) {
  return await api.patch(`/api/productos/${id}/stock`, {
    ...(delta !== undefined ? { delta } : {}),
    ...(valor !== undefined ? { valor } : {}),
    ...(varianteId ? { varianteId } : {}),
  });
}
