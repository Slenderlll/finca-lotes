import { ESTADOS, ORDENES, VARIEDADES } from '../utils/catalogos.js';

// Búsqueda, variedad, orden y estado. Los valores viven en la URL (?estado=Vendido),
// así un filtro se puede compartir o recuperar con el botón Atrás del navegador.
export default function Filtros({ texto, alEscribir, variedad, estado, orden, alCambiar }) {
  return (
    <form className="filtros" role="search" onSubmit={(evento) => evento.preventDefault()}>
      <div className="filtro-buscar">
        <label htmlFor="buscar">Buscar</label>
        <input
          id="buscar"
          type="search"
          placeholder="Código, parcela o notas"
          autoComplete="off"
          value={texto}
          onChange={(evento) => alEscribir(evento.target.value)}
        />
      </div>
      <div>
        <label htmlFor="filtro-variedad">Variedad</label>
        <select id="filtro-variedad" value={variedad} onChange={(evento) => alCambiar('variedad', evento.target.value)}>
          <option value="">Todas</option>
          {VARIEDADES.map((opcion) => <option key={opcion}>{opcion}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="filtro-orden">Ordenar por</label>
        <select id="filtro-orden" value={orden} onChange={(evento) => alCambiar('orden', evento.target.value)}>
          {ORDENES.map(({ valor, texto: etiqueta }) => <option key={valor} value={valor}>{etiqueta}</option>)}
        </select>
      </div>
      <fieldset className="chips">
        <legend>Estado</legend>
        {['', ...ESTADOS].map((opcion) => (
          <button
            key={opcion || 'todos'}
            className="chip"
            type="button"
            aria-pressed={estado === opcion}
            onClick={() => alCambiar('estado', opcion)}
          >
            {opcion || 'Todos'}
          </button>
        ))}
      </fieldset>
    </form>
  );
}
