import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lotesApi } from '../api/servicios.js';
import { useSesion } from '../context/SesionContext.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import useTipoCambio from '../hooks/useTipoCambio.js';
import useTitulo from '../hooks/useTitulo.js';
import DialogoLote from '../components/DialogoLote.jsx';
import DialogoConfirmar from '../components/DialogoConfirmar.jsx';
import EstadoVacio from '../components/EstadoVacio.jsx';
import { claseEstado } from '../components/TarjetaLote.jsx';
import AvisoTipoCambio from '../components/AvisoTipoCambio.jsx';
import { MONEDAS } from '../utils/catalogos.js';
import * as formato from '../utils/formato.js';

export default function DetalleLote() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { usuario, esAdmin } = useSesion();
  const { avisar } = useAvisos();
  const tipoCambio = useTipoCambio();

  const [estado, setEstado] = useState({ lote: null, cargando: true, error: null });
  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [version, setVersion] = useState(0);

  const { lote } = estado;
  useTitulo(lote ? `Lote ${lote.codigo}` : 'Detalle del lote');

  useEffect(() => {
    let vigente = true;
    lotesApi.obtener(id)
      .then(({ lote: encontrado }) => vigente && setEstado({ lote: encontrado, cargando: false, error: null }))
      .catch((error) => vigente && setEstado({ lote: null, cargando: false, error }));
    return () => {
      vigente = false;
    };
  }, [id, version]);

  if (estado.cargando) return <p className="cargando-pagina" role="status">Cargando el lote…</p>;

  if (estado.error) {
    const noExiste = [400, 404].includes(estado.error.status);
    return (
      <div className="estado-pagina">
        <EstadoVacio
          titulo={noExiste ? 'No encontramos ese lote' : 'No se pudo cargar el lote'}
          texto={noExiste ? 'Puede que se haya eliminado o que el enlace esté mal escrito.' : estado.error.message}
          accion={noExiste ? undefined : 'Reintentar'}
          alAccionar={() => setVersion((v) => v + 1)}
        />
        <p className="volver"><Link to="/">← Volver al inventario</Link></p>
      </div>
    );
  }

  const valorPesos = lote.kilos * lote.precioKg;
  const eliminar = async () => {
    try {
      await lotesApi.eliminar(lote._id);
      avisar(`Lote ${lote.codigo} eliminado.`);
      navegar('/', { replace: true });
    } catch (err) {
      avisar(err.message, { error: true });
      setEliminando(false);
    }
  };

  return (
    <>
      <p className="volver"><Link to="/">← Volver al inventario</Link></p>

      <div className="encabezado">
        <div>
          <p className="lote-codigo">{lote.codigo}</p>
          <h1>Parcela {lote.parcela}</h1>
          <p className="encabezado-texto">
            {lote.variedad} · {lote.proceso} · Cosecha {formato.fecha(lote.fechaCosecha)}
          </p>
        </div>
        <span className={claseEstado(lote.estado)}>{lote.estado}</span>
      </div>

      <div className="detalle">
        <section className="tarjeta detalle-datos" aria-labelledby="titulo-datos">
          <h2 id="titulo-datos">Datos del lote</h2>
          <dl>
            <div><dt>Kilos</dt><dd>{formato.kilos(lote.kilos)}</dd></div>
            <div><dt>Precio por kilo</dt><dd>{formato.dinero(lote.precioKg)}</dd></div>
            <div><dt>Puntaje de catación</dt><dd>{formato.puntaje(lote.puntaje)}</dd></div>
            <div><dt>Valor del lote</dt><dd>{formato.dinero(valorPesos)}</dd></div>
            <div><dt>Registrado por</dt><dd>{lote.creadoPor?.nombre ?? 'Sin dato'}</dd></div>
            <div><dt>Última modificación</dt><dd>{formato.fecha(lote.updatedAt)}</dd></div>
          </dl>
          {lote.notas && <p className="detalle-notas">{lote.notas}</p>}

          {usuario && (
            <div className="lote-acciones">
              <button className="boton boton-secundario" type="button" onClick={() => setEditando(true)}>Editar</button>
              {esAdmin && (
                <button className="boton boton-secundario boton-eliminar" type="button" onClick={() => setEliminando(true)}>Eliminar</button>
              )}
            </div>
          )}
        </section>

        <section className="tarjeta" aria-labelledby="titulo-monedas">
          <h2 id="titulo-monedas">Valor en mercados de exportación</h2>
          <AvisoTipoCambio tipoCambio={tipoCambio} />
          {tipoCambio.datos && (
            <table className="tabla tabla-compacta">
              <thead>
                <tr><th scope="col">Moneda</th><th scope="col">Por kilo</th><th scope="col">Lote completo</th></tr>
              </thead>
              <tbody>
                {MONEDAS.map(({ codigo, nombre }) => (
                  <tr key={codigo}>
                    <th scope="row">{nombre}</th>
                    <td>{formato.dinero(formato.convertir(lote.precioKg, tipoCambio.datos.tasas[codigo]), codigo)}</td>
                    <td>{formato.dinero(formato.convertir(valorPesos, tipoCambio.datos.tasas[codigo]), codigo, { redondo: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <DialogoLote
        abierto={editando}
        lote={lote}
        alCerrar={() => setEditando(false)}
        alGuardar={(guardado) => {
          setEditando(false);
          avisar(`Lote ${guardado.codigo} actualizado.`);
          setVersion((v) => v + 1);
        }}
      />
      <DialogoConfirmar
        abierto={eliminando}
        titulo="¿Eliminar este lote?"
        texto={`El lote ${lote.codigo} de la parcela ${lote.parcela} se borrará de forma definitiva.`}
        accion="Eliminar lote"
        alConfirmar={eliminar}
        alCerrar={() => setEliminando(false)}
      />
    </>
  );
}
