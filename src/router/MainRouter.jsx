import { Routes, Route, Navigate } from "react-router-dom";
import {
  DetailProduct,
  Home,
  Products,
  AddProduct,
  RawMaterials,
  CategoriesRawMaterials,
  UpdateProduct,
  AddRawMaterial,
  DetailRawMaterials,
  UpdateRawMaterial,
  Plantillas,
  AddPlantilla,
  Ventas,
  AddVenta,
  ImportRawMaterials,
  ListaDeCompras,
  Configuracion,
  Perfil,
  Tareas,
  Caja,
  Asistente,
  BotCatalogo,
  Bandeja,
} from "../pages";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import Privacidad from "../pages/public/Privacidad.jsx";
import BorradoDatos from "../pages/public/BorradoDatos.jsx";
import { useAuth } from "../hooks/auth/useAuth.jsx";

const PrivateRoute = ({ children }) => {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  return user ? children : <Navigate to="/login" replace />;
};

export const MainRouter = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/privacidad" element={<Privacidad />} />
      <Route path="/borrado-de-datos" element={<BorradoDatos />} />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/productos" element={<Products />} />
              <Route path="/productos/:id" element={<DetailProduct />} />
              <Route path="/productos/itemAdd" element={<AddProduct />} />
              <Route path="/productos/update/:id" element={<UpdateProduct />} />
              <Route path="/materias-primas" element={<RawMaterials />} />
              <Route path="/materias-primas/categoria/:nombre" element={<CategoriesRawMaterials />} />
              <Route path="/materias-primas/itemAdd" element={<AddRawMaterial />} />
              <Route path="/materias-primas/import" element={<ImportRawMaterials />} />
              <Route path="/materias-primas/:id" element={<DetailRawMaterials />} />
              <Route path="/materias-primas/update/:id" element={<UpdateRawMaterial />} />
              <Route path="/plantillas" element={<Plantillas />} />
              <Route path="/plantillas/plantillaAdd" element={<AddPlantilla />} />
              <Route path="/plantillas/plantillaAdd/:id" element={<AddPlantilla />} />
              <Route path="/ventas" element={<Ventas />} />
              <Route path="/ventas/itemAdd" element={<AddVenta />} />
              <Route path="/ventas/itemAdd/:id" element={<AddVenta />} />
              <Route path="/lista-compras" element={<ListaDeCompras />} />
              <Route path="/tareas" element={<Tareas />} />
              <Route path="/caja" element={<Caja />} />
              <Route path="/asistente" element={<Asistente />} />
              <Route path="/bot/catalogo" element={<BotCatalogo />} />
              <Route path="/bot/conversaciones/:id?" element={<Bandeja />} />
              <Route path="/configuracion" element={<Configuracion />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PrivateRoute>
        }
      />
    </Routes>
  );
};
