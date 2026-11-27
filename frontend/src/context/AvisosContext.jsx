import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const DURACION_MS = 3500;
const AvisosContext = createContext(null);

// Avisos flotantes ("Lote registrado.") que desaparecen solos
export function ProveedorAvisos({ children }) {
  const [avisos, setAvisos] = useState([]);
  const siguienteId = useRef(0);

  const avisar = useCallback((mensaje, { error = false } = {}) => {
    siguienteId.current += 1;
    const id = siguienteId.current;
    setAvisos((actuales) => [...actuales, { id, mensaje, error }]);
    setTimeout(() => setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id)), DURACION_MS);
  }, []);

  const valor = useMemo(() => ({ avisar }), [avisar]);

  return (
    <AvisosContext.Provider value={valor}>
      {children}
      <div className="avisos-flotantes" role="status" aria-live="polite">
        {avisos.map(({ id, mensaje, error }) => (
          <div key={id} className={`aviso-flotante${error ? ' aviso-flotante-error' : ''}`}>{mensaje}</div>
        ))}
      </div>
    </AvisosContext.Provider>
  );
}

export const useAvisos = () => useContext(AvisosContext);
