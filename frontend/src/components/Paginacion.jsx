// Anterior / Página N de M / Siguiente. No se muestra si todo cabe en una página.
export default function Paginacion({ pagina, paginas, alCambiar }) {
  if (paginas <= 1) return null;
  return (
    <nav className="paginacion" aria-label="Paginación">
      <button className="boton boton-secundario" type="button" disabled={pagina <= 1} onClick={() => alCambiar(pagina - 1)}>
        Anterior
      </button>
      <span aria-current="page">Página {pagina} de {paginas}</span>
      <button className="boton boton-secundario" type="button" disabled={pagina >= paginas} onClick={() => alCambiar(pagina + 1)}>
        Siguiente
      </button>
    </nav>
  );
}
