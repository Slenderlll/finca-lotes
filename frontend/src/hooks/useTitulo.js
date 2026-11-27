import { useEffect } from 'react';

// Título de la pestaña para cada pantalla
export default function useTitulo(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | Finca Monte Nublado` : 'Finca Monte Nublado';
  }, [titulo]);
}
