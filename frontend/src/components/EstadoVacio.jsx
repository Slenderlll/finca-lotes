// Mensaje en lugar de la lista: sin resultados, sin datos o error con reintento
export default function EstadoVacio({ titulo, texto, accion, alAccionar }) {
  return (
    <div className="estado-vacio">
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {accion && (
        <button className="boton boton-secundario" type="button" onClick={alAccionar}>{accion}</button>
      )}
    </div>
  );
}
