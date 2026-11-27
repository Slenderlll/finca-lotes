'use strict';

// Consulta la API externa de tipos de cambio (Frankfurter) y guarda la respuesta en caché.
// Frankfurter publica las tasas de referencia del Banco Central Europeo una vez al día,
// así que no tiene caso preguntarle en cada petición.
const { tipoCambioUrl, tipoCambioCacheMin } = require('../config/env');
const { ErrorHttp } = require('../middleware/errores');

const MONEDA_BASE = 'MXN';
// Monedas de los mercados de exportación de la finca: Estados Unidos, Europa y Japón
const MONEDAS = ['USD', 'EUR', 'JPY'];
const ESPERA_MAXIMA_MS = 5000;
const FUENTE = 'Frankfurter (tasas de referencia del Banco Central Europeo)';

const cache = new Map();

const esTasaValida = (valor) => typeof valor === 'number' && Number.isFinite(valor) && valor > 0;

// Revisa que la respuesta tenga la forma esperada antes de confiar en ella
const validarRespuesta = (datos, monedas) => {
  if (!datos || datos.base !== MONEDA_BASE || typeof datos.rates !== 'object' || datos.rates === null) {
    return false;
  }
  if (typeof datos.date !== 'string' || Number.isNaN(Date.parse(datos.date))) return false;
  return monedas.every((moneda) => esTasaValida(datos.rates[moneda]));
};

const consultarApi = async (monedas) => {
  const url = new URL(tipoCambioUrl);
  url.searchParams.set('base', MONEDA_BASE);
  url.searchParams.set('symbols', monedas.join(','));

  let respuesta;
  try {
    respuesta = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new ErrorHttp(504, 'El servicio de tipo de cambio tardó demasiado en responder.');
    }
    throw new ErrorHttp(502, 'No se pudo consultar el tipo de cambio. Intenta más tarde.');
  }

  if (!respuesta.ok) {
    throw new ErrorHttp(502, `El servicio de tipo de cambio respondió con un error (${respuesta.status}).`);
  }

  const datos = await respuesta.json().catch(() => null);
  if (!validarRespuesta(datos, monedas)) {
    throw new ErrorHttp(502, 'El servicio de tipo de cambio respondió con datos no válidos.');
  }

  const tasas = Object.fromEntries(monedas.map((moneda) => [moneda, datos.rates[moneda]]));
  return { base: MONEDA_BASE, fecha: datos.date, tasas, fuente: FUENTE };
};

// Devuelve las tasas de MXN a las monedas pedidas. Si la API externa falla pero hay una
// respuesta anterior guardada, se usa esa y se marca como desactualizada.
const obtenerTipoCambio = async (monedas = MONEDAS) => {
  const clave = [...monedas].sort().join(',');
  const guardada = cache.get(clave);
  if (guardada && guardada.expira > Date.now()) {
    return { ...guardada.datos, desactualizado: false };
  }

  try {
    const datos = await consultarApi(monedas);
    cache.set(clave, { datos, expira: Date.now() + tipoCambioCacheMin * 60 * 1000 });
    return { ...datos, desactualizado: false };
  } catch (err) {
    if (guardada) return { ...guardada.datos, desactualizado: true };
    throw err;
  }
};

const limpiarCache = () => cache.clear();

module.exports = { obtenerTipoCambio, limpiarCache, MONEDAS, MONEDA_BASE };
