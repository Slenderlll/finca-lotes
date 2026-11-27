import * as formato from '../utils/formato.js';

// Estado de la API externa de tipo de cambio: cargando, error con reintento,
// datos de respaldo (desactualizados) o la fecha y fuente de las tasas del día
export default function AvisoTipoCambio({ tipoCambio }) {
  const { datos, error, cargando, reintentar } = tipoCambio;

  if (cargando) return <p className="nota-fuente" role="status">Consultando el tipo de cambio…</p>;

  if (error) {
    return (
      <div className="aviso aviso-error aviso-con-accion" role="alert">
        <span>{error.message}</span>
        <button className="boton boton-secundario" type="button" onClick={reintentar}>Reintentar</button>
      </div>
    );
  }

  return (
    <>
      {datos.desactualizado && (
        <p className="aviso aviso-advertencia" role="status">
          El servicio de tipo de cambio no responde; se muestran las últimas tasas conocidas.
        </p>
      )}
      <p className="nota-fuente">
        Tasas del {formato.fecha(datos.fecha)} · Fuente: {datos.fuente}
      </p>
    </>
  );
}
