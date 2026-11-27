'use strict';

// Pruebas unitarias: cada middleware por separado, sin servidor ni base de datos
const { permitirRoles } = require('../src/middleware/auth');
const { ErrorHttp, manejadorErrores, rutaNoEncontrada } = require('../src/middleware/errores');

const respuestaFalsa = () => {
  const res = { headersSent: false };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe('permitirRoles', () => {
  test('deja pasar al rol permitido', () => {
    const next = jest.fn();
    permitirRoles('admin')({ usuario: { rol: 'admin' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('lanza 403 con otro rol', () => {
    const intento = () => permitirRoles('admin')({ usuario: { rol: 'operador' } }, {}, jest.fn());
    expect(intento).toThrow(ErrorHttp);
    expect(intento).toThrow(expect.objectContaining({ status: 403 }));
  });

  test('acepta varios roles', () => {
    const next = jest.fn();
    permitirRoles('admin', 'operador')({ usuario: { rol: 'operador' } }, {}, next);
    expect(next).toHaveBeenCalled();
  });
});

describe('manejadorErrores', () => {
  test('responde con el status y el detalle de un ErrorHttp', () => {
    const res = respuestaFalsa();
    manejadorErrores(new ErrorHttp(400, 'Datos malos', [{ campo: 'x', mensaje: 'y' }]), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Datos malos', detalles: [{ campo: 'x', mensaje: 'y' }] });
  });

  test('traduce el error de duplicado de MongoDB a 409', () => {
    const res = respuestaFalsa();
    manejadorErrores({ code: 11000, keyPattern: { codigo: 1 } }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].error).toMatch(/codigo/);
  });

  test('un error inesperado responde 500 sin filtrar detalles internos', () => {
    const res = respuestaFalsa();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    manejadorErrores(new Error('contraseña de la base: 1234'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/1234/);
  });

  test('si la respuesta ya empezó, delega en Express', () => {
    const res = { ...respuestaFalsa(), headersSent: true };
    const next = jest.fn();
    const error = new Error('tarde');
    manejadorErrores(error, {}, res, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});

describe('rutaNoEncontrada', () => {
  test('pasa un 404 con el método y la ruta', () => {
    const next = jest.fn();
    rutaNoEncontrada({ method: 'GET', originalUrl: '/api/x' }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 404, message: 'No existe la ruta GET /api/x' });
  });
});
