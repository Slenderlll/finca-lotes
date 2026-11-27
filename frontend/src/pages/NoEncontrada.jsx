import { Link } from 'react-router';
import useTitulo from '../hooks/useTitulo.js';

export default function NoEncontrada() {
  useTitulo('Página no encontrada');
  return (
    <div className="estado-vacio estado-pagina">
      <h1>Esta página no existe</h1>
      <p>Revisa la dirección o vuelve al inventario.</p>
      <Link className="boton boton-primario" to="/">Ir al inventario</Link>
    </div>
  );
}
