'use strict';

// Integración con la API externa. fetch se simula para no depender de internet y para
// poder provocar cada falla: caída, lentitud, error HTTP y datos con otra forma.
const { app, request } = require('./helpers/api');
const { limpiarCache } = require('../src/services/tipoCambio');

const RESPUESTA_OK = {
  amount: 1, base: 'MXN', date: '2026-11-27', rates: { USD: 0.051251, EUR: 0.046775, JPY: 8.1767 },
};

const respuestaJson = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

let fetchSimulado;

beforeEach(() => {
  limpiarCache();
  fetchSimulado = jest.spyOn(globalThis, 'fetch');
});

describe('GET /api/tipo-cambio', () => {
  test('devuelve las tasas de MXN a USD, EUR y JPY con su fecha y fuente', async () => {
    fetchSimulado.mockResolvedValue(respuestaJson(RESPUESTA_OK));

    const res = await request(app).get('/api/tipo-cambio');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      base: 'MXN',
      fecha: '2026-11-27',
      tasas: { USD: 0.051251, EUR: 0.046775, JPY: 8.1767 },
      fuente: expect.stringContaining('Frankfurter'),
      desactualizado: false,
    });
    const urlConsultada = new URL(fetchSimulado.mock.calls[0][0]);
    expect(urlConsultada.origin).toBe('https://tipo-cambio.test');
    expect(urlConsultada.searchParams.get('base')).toBe('MXN');
  });

  test('pide solo las monedas indicadas', async () => {
    fetchSimulado.mockResolvedValue(respuestaJson({ ...RESPUESTA_OK, rates: { USD: 0.05 } }));
    const res = await request(app).get('/api/tipo-cambio?monedas=usd');
    expect(res.status).toBe(200);
    expect(res.body.tasas).toEqual({ USD: 0.05 });
    expect(new URL(fetchSimulado.mock.calls[0][0]).searchParams.get('symbols')).toBe('USD');
  });

  test('rechaza monedas no soportadas sin llamar a la API externa', async () => {
    const res = await request(app).get('/api/tipo-cambio?monedas=USD,BTC');
    expect(res.status).toBe(400);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  test('guarda la respuesta en caché y no vuelve a consultar en cada petición', async () => {
    fetchSimulado.mockResolvedValue(respuestaJson(RESPUESTA_OK));
    await request(app).get('/api/tipo-cambio');
    await request(app).get('/api/tipo-cambio');
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  test('sin conexión con la API externa responde 502 con un mensaje claro', async () => {
    fetchSimulado.mockRejectedValue(new TypeError('fetch failed'));
    const res = await request(app).get('/api/tipo-cambio');
    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/No se pudo consultar/);
  });

  test('si la API externa tarda demasiado responde 504', async () => {
    fetchSimulado.mockRejectedValue(new DOMException('Tiempo agotado', 'TimeoutError'));
    const res = await request(app).get('/api/tipo-cambio');
    expect(res.status).toBe(504);
  });

  test('si la API externa responde con error HTTP responde 502', async () => {
    fetchSimulado.mockResolvedValue(respuestaJson({ message: 'not found' }, 404));
    const res = await request(app).get('/api/tipo-cambio');
    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/404/);
  });

  test.each([
    ['otra moneda base', { ...RESPUESTA_OK, base: 'EUR' }],
    ['una tasa que no es número', { ...RESPUESTA_OK, rates: { ...RESPUESTA_OK.rates, USD: 'mucho' } }],
    ['una tasa negativa', { ...RESPUESTA_OK, rates: { ...RESPUESTA_OK.rates, EUR: -1 } }],
    ['falta una moneda', { ...RESPUESTA_OK, rates: { USD: 0.05 } }],
    ['sin fecha', { ...RESPUESTA_OK, date: undefined }],
  ])('si la respuesta trae %s responde 502 en lugar de mostrar datos malos', async (_caso, cuerpo) => {
    fetchSimulado.mockResolvedValue(respuestaJson(cuerpo));
    expect((await request(app).get('/api/tipo-cambio')).status).toBe(502);
  });

  test('si la respuesta no es JSON responde 502', async () => {
    fetchSimulado.mockResolvedValue(new Response('<html>caído</html>', { status: 200 }));
    expect((await request(app).get('/api/tipo-cambio')).status).toBe(502);
  });

  test('si la API externa falla después, usa la última respuesta y la marca como desactualizada', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    try {
      fetchSimulado.mockResolvedValueOnce(respuestaJson(RESPUESTA_OK));
      await request(app).get('/api/tipo-cambio');

      jest.advanceTimersByTime(2 * 60 * 60 * 1000); // la caché venció
      fetchSimulado.mockRejectedValueOnce(new TypeError('fetch failed'));
      const res = await request(app).get('/api/tipo-cambio');

      expect(res.status).toBe(200);
      expect(res.body.desactualizado).toBe(true);
      expect(res.body.tasas.USD).toBe(0.051251);
    } finally {
      jest.useRealTimers();
    }
  });
});
