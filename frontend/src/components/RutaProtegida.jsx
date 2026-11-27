import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useSesion } from '../context/SesionContext.jsx';

// Protege pantallas: sin sesión manda al login (y regresa después a donde iba);
// con una sesión de otro rol muestra "sin permiso". El backend aplica las mismas
// reglas, así que esto es para la experiencia, no la única barrera.
export default function RutaProtegida({ roles }) {
  const { usuario, verificando, motivoSalida } = useSesion();
  const ubicacion = useLocation();

  if (verificando) {
    return <p className="cargando-pagina" role="status">Verificando tu sesión…</p>;
  }

  if (!usuario) {
    // Quien pulsó Salir no debe dejarle su página a la siguiente persona que entre;
    // si la sesión venció, sí se recuerda la página y se explica el motivo
    if (motivoSalida === 'usuario') return <Navigate to="/login" replace />;
    const destino = motivoSalida === 'expirada' ? '/login?motivo=expirada' : '/login';
    return <Navigate to={destino} replace state={{ desde: ubicacion.pathname }} />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return (
      <div className="estado-vacio estado-pagina">
        <h1>No tienes permiso para ver esta sección</h1>
        <p>Solo administración puede entrar aquí. Si lo necesitas, pide que cambien tu rol.</p>
        <Link className="boton boton-secundario" to="/">Volver al inventario</Link>
      </div>
    );
  }

  return <Outlet />;
}
