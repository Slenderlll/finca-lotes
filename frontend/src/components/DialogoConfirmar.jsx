import { useState } from 'react';
import Dialogo from './Dialogo.jsx';

// Confirmación antes de una acción que no se puede deshacer (eliminar un lote o una cuenta)
export default function DialogoConfirmar({ abierto, titulo, texto, accion, alConfirmar, alCerrar }) {
  const [procesando, setProcesando] = useState(false);

  const confirmar = async () => {
    setProcesando(true);
    try {
      await alConfirmar();
    } finally {
      setProcesando(false);
    }
  };

  return (
    <Dialogo abierto={abierto} alCerrar={alCerrar} idTitulo="titulo-confirmar" chico>
      <h2 id="titulo-confirmar">{titulo}</h2>
      <p>{texto}</p>
      <footer className="dialogo-pie">
        <button className="boton boton-secundario" type="button" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-peligro" type="button" onClick={confirmar} disabled={procesando}>
          {procesando ? 'Eliminando…' : accion}
        </button>
      </footer>
    </Dialogo>
  );
}
