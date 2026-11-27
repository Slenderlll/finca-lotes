import * as formato from '../utils/formato.js';

// Totales del inventario. El valor también se muestra en dólares con el tipo de
// cambio del día (API externa); si no está disponible, la tarjeta lo dice.
export default function TarjetasResumen({ resumen, tipoCambio }) {
  const tasaUsd = tipoCambio.datos?.tasas.USD;
  let notaValor = 'kilos × precio por kilo';
  if (resumen && tasaUsd) {
    notaValor = `≈ ${formato.dinero(formato.convertir(resumen.valorDisponible, tasaUsd), 'USD', { redondo: true })} al tipo de cambio de hoy`;
  } else if (tipoCambio.error) {
    notaValor = 'Equivalente en USD no disponible por ahora';
  }

  const tarjetas = [
    ['Café disponible', resumen ? formato.kilos(resumen.kilosDisponibles) : '—', 'sin contar lo vendido'],
    ['Valor disponible', resumen ? formato.dinero(resumen.valorDisponible, 'MXN', { redondo: true }) : '—', notaValor],
    ['Puntaje promedio', resumen?.puntajePromedio ? formato.puntaje(resumen.puntajePromedio) : '—', 'de los lotes con catación'],
    ['Lotes registrados', resumen ? resumen.lotes : '—', 'en todos los estados'],
  ];

  return (
    <section className="tarjetas" aria-label="Resumen del inventario">
      {tarjetas.map(([titulo, valor, nota]) => (
        <article className="tarjeta" key={titulo}>
          <h2>{titulo}</h2>
          <p className="tarjeta-valor">{valor}</p>
          <p className="tarjeta-nota">{nota}</p>
        </article>
      ))}
    </section>
  );
}
