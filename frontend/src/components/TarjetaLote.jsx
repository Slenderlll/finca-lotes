import { Link } from 'react-router';
import * as formato from '../utils/formato.js';

export const claseEstado = (estado) => `etiqueta etiqueta-${estado.toLowerCase().replace(' ', '-')}`;

// React escapa el texto automáticamente, así que unas notas con HTML se muestran
// como texto y nunca se ejecutan
export default function TarjetaLote({ lote, puedeEditar, puedeEliminar, alEditar, alEliminar }) {
  return (
    <article className="lote">
      <div className="lote-encabezado">
        <div>
          <p className="lote-codigo">{lote.codigo}</p>
          <h2 className="lote-titulo">
            <Link className="lote-enlace" to={`/lotes/${lote._id}`}>{lote.parcela}</Link>
          </h2>
        </div>
        <span className={claseEstado(lote.estado)}>{lote.estado}</span>
      </div>

      <p className="lote-detalle">
        {lote.variedad} · {lote.proceso} · Cosecha {formato.fecha(lote.fechaCosecha)}
      </p>

      <dl className="lote-datos">
        <div><dt>Kilos</dt><dd>{formato.numero(lote.kilos)}</dd></div>
        <div><dt>Precio/kg</dt><dd>{formato.dinero(lote.precioKg, 'MXN', { redondo: true })}</dd></div>
        <div><dt>Puntaje</dt><dd>{formato.puntaje(lote.puntaje)}</dd></div>
      </dl>

      <p className="lote-notas">{lote.notas}</p>

      {puedeEditar && (
        <div className="lote-acciones">
          <button className="boton boton-secundario" type="button" onClick={() => alEditar(lote)} aria-label={`Editar lote ${lote.codigo}`}>
            Editar
          </button>
          {puedeEliminar && (
            <button className="boton boton-secundario boton-eliminar" type="button" onClick={() => alEliminar(lote)} aria-label={`Eliminar lote ${lote.codigo}`}>
              Eliminar
            </button>
          )}
        </div>
      )}
    </article>
  );
}
