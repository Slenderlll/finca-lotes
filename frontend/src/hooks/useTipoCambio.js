import { useCallback, useEffect, useState } from 'react';
import { tipoCambioApi } from '../api/servicios.js';

// Una sola consulta compartida por todas las pantallas mientras la página esté abierta.
// Si falla, se olvida para que "Reintentar" vuelva a preguntar.
let consultaCompartida = null;
const consultarUnaVez = () => {
  consultaCompartida ??= tipoCambioApi.consultar().catch((err) => {
    consultaCompartida = null;
    throw err;
  });
  return consultaCompartida;
};

export const olvidarTipoCambio = () => {
  consultaCompartida = null;
};

// Estado de la API externa de tipo de cambio: { datos, error, cargando, reintentar }
export default function useTipoCambio() {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true });

  const cargar = useCallback(() => {
    let vigente = true;
    setEstado((previo) => ({ ...previo, cargando: true, error: null }));
    consultarUnaVez()
      .then((datos) => vigente && setEstado({ datos, error: null, cargando: false }))
      .catch((error) => vigente && setEstado({ datos: null, error, cargando: false }));
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(cargar, [cargar]);

  return { ...estado, reintentar: cargar };
}
