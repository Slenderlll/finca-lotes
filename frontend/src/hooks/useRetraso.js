import { useEffect, useState } from 'react';

// Devuelve el valor solo cuando deja de cambiar durante "espera" ms.
// Se usa en la búsqueda para no consultar al servidor con cada tecla.
export default function useRetraso(valor, espera = 300) {
  const [retrasado, setRetrasado] = useState(valor);
  useEffect(() => {
    const temporizador = setTimeout(() => setRetrasado(valor), espera);
    return () => clearTimeout(temporizador);
  }, [valor, espera]);
  return retrasado;
}
