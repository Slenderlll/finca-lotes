import { useEffect, useRef } from 'react';

// Envoltura del <dialog> nativo: atrapa el foco, cierra con Esc y oscurece el fondo
// sin código extra. React decide si está abierto y el navegador hace el resto.
export default function Dialogo({ abierto, alCerrar, idTitulo, chico = false, children }) {
  const referencia = useRef(null);

  useEffect(() => {
    const dialogo = referencia.current;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={referencia}
      className={`dialogo${chico ? ' dialogo-chico' : ''}`}
      aria-labelledby={idTitulo}
      onClose={alCerrar}
    >
      {abierto && children}
    </dialog>
  );
}
