import { Route, Routes } from 'react-router';
import { ProveedorSesion } from './context/SesionContext.jsx';
import { ProveedorAvisos } from './context/AvisosContext.jsx';
import Layout from './components/Layout.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';
import Inventario from './pages/Inventario.jsx';
import DetalleLote from './pages/DetalleLote.jsx';
import Cotizador from './pages/Cotizador.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Login from './pages/Login.jsx';
import NoEncontrada from './pages/NoEncontrada.jsx';

// Mapa de pantallas:
//   /             Inventario (público; editar pide sesión y eliminar pide admin)
//   /lotes/:id    Detalle de un lote con su valor en otras monedas (público)
//   /cotizador    Cotización de exportación con el tipo de cambio del día (operador o admin)
//   /usuarios     Administración de cuentas (solo admin)
//   /login        Inicio de sesión y registro
export default function App() {
  return (
    <ProveedorAvisos>
      <ProveedorSesion>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Inventario />} />
            <Route path="lotes/:id" element={<DetalleLote />} />
            <Route element={<RutaProtegida />}>
              <Route path="cotizador" element={<Cotizador />} />
            </Route>
            <Route element={<RutaProtegida roles={['admin']} />}>
              <Route path="usuarios" element={<Usuarios />} />
            </Route>
            <Route path="*" element={<NoEncontrada />} />
          </Route>
        </Routes>
      </ProveedorSesion>
    </ProveedorAvisos>
  );
}
