import { cloneElement } from 'react';

// Etiqueta, control y mensaje de error de un campo. El control recibe id, name,
// aria-invalid y aria-describedby para que el lector de pantalla lea el error.
export default function Campo({ nombre, etiqueta, error, opcional = false, ancho = false, children }) {
  const idError = `${nombre}-error`;
  return (
    <div className={`campo${ancho ? ' campo-ancho' : ''}`}>
      <label htmlFor={nombre}>
        {etiqueta}
        {opcional && <span className="opcional"> opcional</span>}
      </label>
      {cloneElement(children, {
        id: nombre,
        name: nombre,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': error ? idError : undefined,
      })}
      <p className="campo-error" id={idError}>{error}</p>
    </div>
  );
}
