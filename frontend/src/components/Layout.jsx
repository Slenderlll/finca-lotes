import { Link, NavLink, Outlet } from 'react-router';
import { useSesion } from '../context/SesionContext.jsx';
import { NOMBRE_ROL } from '../utils/catalogos.js';

// Barra superior con la navegación y la sesión, compartida por las pantallas internas
export default function Layout() {
  const { usuario, esAdmin, salir } = useSesion();

  return (
    <>
      <a className="saltar" href="#contenido">Saltar al contenido</a>

      <header className="barra">
        <div className="contenedor barra-interior">
          <Link className="marca" to="/">
            <img src="/img/logo.svg" alt="" width="40" height="40" />
            <span>Finca Monte Nublado</span>
          </Link>

          <div className="sesion">
            {usuario ? (
              <>
                <div className="sesion-nombre">
                  {usuario.nombre}
                  <span className="sesion-rol">{NOMBRE_ROL[usuario.rol]}</span>
                </div>
                <button className="boton boton-secundario" type="button" onClick={salir}>Salir</button>
              </>
            ) : (
              <Link className="boton boton-primario" to="/login">Iniciar sesión</Link>
            )}
          </div>
        </div>

        <nav className="contenedor navegacion" aria-label="Secciones">
          <NavLink to="/" end>Inventario</NavLink>
          {usuario && <NavLink to="/cotizador">Cotizador</NavLink>}
          {esAdmin && <NavLink to="/usuarios">Usuarios</NavLink>}
        </nav>
      </header>

      <main className="contenedor" id="contenido">
        <Outlet />
      </main>
    </>
  );
}
