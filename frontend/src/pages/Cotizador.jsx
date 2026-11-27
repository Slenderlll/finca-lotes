import { useEffect, useState } from 'react';
import { lotesApi } from '../api/servicios.js';
import useTipoCambio from '../hooks/useTipoCambio.js';
import useTitulo from '../hooks/useTitulo.js';
import Campo from '../components/Campo.jsx';
import AvisoTipoCambio from '../components/AvisoTipoCambio.jsx';
import { MONEDAS } from '../utils/catalogos.js';
import * as formato from '../utils/formato.js';

// Cotizador de exportación: se elige un lote disponible, los kilos y la moneda del
// comprador, y se calcula el precio con el tipo de cambio del día (API externa).
export default function Cotizador() {
  useTitulo('Cotizador de exportación');
  const tipoCambio = useTipoCambio();
  const [lotes, setLotes] = useState({ lista: [], cargando: true, error: '' });
  const [seleccion, setSeleccion] = useState({ loteId: '', kilos: '', moneda: 'USD' });

  useEffect(() => {
    // Solo se cotiza lo que se puede vender: en bodega o en secado
    lotesApi.listar({ limite: 100, orden: 'precio' })
      .then(({ lotes: todos }) => setLotes({ lista: todos.filter((l) => l.estado !== 'Vendido'), cargando: false, error: '' }))
      .catch((err) => setLotes({ lista: [], cargando: false, error: err.message }));
  }, []);

  const lote = lotes.lista.find(({ _id }) => _id === seleccion.loteId);
  const kilos = Number(seleccion.kilos);
  let errorKilos = '';
  if (lote && seleccion.kilos !== '') {
    if (!(kilos > 0)) errorKilos = 'Escribe una cantidad mayor a 0.';
    else if (kilos > lote.kilos) errorKilos = `El lote solo tiene ${formato.kilos(lote.kilos)} disponibles.`;
  }

  const tasa = tipoCambio.datos?.tasas[seleccion.moneda];
  const puedeCalcular = lote && kilos > 0 && !errorKilos && tasa;
  const totalPesos = puedeCalcular ? kilos * lote.precioKg : 0;
  const { mercado } = MONEDAS.find(({ codigo }) => codigo === seleccion.moneda);

  const cambiar = ({ target }) => {
    setSeleccion((previa) => {
      const nueva = { ...previa, [target.name]: target.value };
      // Al elegir lote se propone cotizarlo completo
      if (target.name === 'loteId') {
        const elegido = lotes.lista.find(({ _id }) => _id === target.value);
        nueva.kilos = elegido ? String(elegido.kilos) : '';
      }
      return nueva;
    });
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Cotizador de exportación</h1>
          <p className="encabezado-texto">
            Calcula cuánto cobrar a un comprador extranjero con el tipo de cambio del día.
          </p>
        </div>
      </div>

      <div className="detalle">
        <section className="tarjeta" aria-labelledby="titulo-cotizacion">
          <h2 id="titulo-cotizacion">Datos de la cotización</h2>
          {lotes.error && <div className="aviso aviso-error" role="alert">{lotes.error}</div>}

          <form className="formulario-cotizador" onSubmit={(evento) => evento.preventDefault()} noValidate>
            <Campo nombre="loteId" etiqueta="Lote">
              <select value={seleccion.loteId} onChange={cambiar} disabled={lotes.cargando}>
                <option value="">{lotes.cargando ? 'Cargando lotes…' : 'Elige un lote disponible'}</option>
                {lotes.lista.map((opcion) => (
                  <option key={opcion._id} value={opcion._id}>
                    {opcion.codigo} · {opcion.variedad} {opcion.proceso} · {formato.dinero(opcion.precioKg, 'MXN', { redondo: true })}/kg
                  </option>
                ))}
              </select>
            </Campo>
            <Campo nombre="kilos" etiqueta="Kilos a vender" error={errorKilos}>
              <input type="number" min="0" step="any" inputMode="decimal" value={seleccion.kilos} onChange={cambiar} disabled={!lote} />
            </Campo>
            <Campo nombre="moneda" etiqueta="Moneda del comprador">
              <select value={seleccion.moneda} onChange={cambiar}>
                {MONEDAS.map(({ codigo, nombre }) => <option key={codigo} value={codigo}>{nombre} ({codigo})</option>)}
              </select>
            </Campo>
          </form>
        </section>

        <section className="tarjeta" aria-labelledby="titulo-resultado" aria-live="polite">
          <h2 id="titulo-resultado">Precio para {mercado}</h2>
          <AvisoTipoCambio tipoCambio={tipoCambio} />

          {puedeCalcular ? (
            <dl className="cotizacion">
              <div><dt>Precio por kilo</dt><dd>{formato.dinero(formato.convertir(lote.precioKg, tasa), seleccion.moneda)}</dd></div>
              <div><dt>Total en pesos</dt><dd>{formato.dinero(totalPesos)}</dd></div>
              <div className="cotizacion-total">
                <dt>Total en {seleccion.moneda}</dt>
                <dd>{formato.dinero(formato.convertir(totalPesos, tasa), seleccion.moneda)}</dd>
              </div>
              <div>
                <dt>Tipo de cambio</dt>
                <dd>1 {seleccion.moneda} = {formato.dinero(1 / tasa)}</dd>
              </div>
            </dl>
          ) : (
            !tipoCambio.error && <p className="encabezado-texto">Elige un lote y los kilos para ver la cotización.</p>
          )}
        </section>
      </div>

      {tipoCambio.datos && (
        <section className="tarjeta tasas" aria-labelledby="titulo-tasas">
          <h2 id="titulo-tasas">Tipo de cambio de hoy</h2>
          <table className="tabla">
            <thead>
              <tr><th scope="col">Moneda</th><th scope="col">Mercado</th><th scope="col">1 MXN equivale a</th><th scope="col">1 unidad cuesta</th></tr>
            </thead>
            <tbody>
              {MONEDAS.map(({ codigo, nombre, mercado: pais }) => (
                <tr key={codigo}>
                  <th scope="row">{nombre}</th>
                  <td>{pais}</td>
                  <td>{formato.tasa(tipoCambio.datos.tasas[codigo])} {codigo}</td>
                  <td>{formato.dinero(1 / tipoCambio.datos.tasas[codigo])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
