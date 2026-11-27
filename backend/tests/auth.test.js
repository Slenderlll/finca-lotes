'use strict';

const jwt = require('jsonwebtoken');
const {
  app, request, Usuario, PASSWORD, conectar, desconectar, reiniciarDatos, conToken,
} = require('./helpers/api');

let sesion;

beforeAll(conectar);
afterAll(desconectar);
beforeEach(async () => {
  sesion = await reiniciarDatos();
});

describe('Registro', () => {
  test('crea un operador aunque el cliente pida rol admin, y no devuelve el hash', async () => {
    const res = await request(app).post('/api/auth/registro')
      .send({ nombre: 'Nueva', correo: 'NUEVA@test.mx', password: PASSWORD, rol: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ rol: 'operador', correo: 'nueva@test.mx' });
    expect(res.body.usuario.password).toBeUndefined();

    const guardado = await Usuario.findOne({ correo: 'nueva@test.mx' }).select('+password');
    expect(guardado.password).not.toBe(PASSWORD);
    expect(guardado.password).toMatch(/^\$2[aby]\$/);
  });

  test('con correo repetido responde 409', async () => {
    const res = await request(app).post('/api/auth/registro')
      .send({ nombre: 'Otra', correo: 'op@test.mx', password: PASSWORD });
    expect(res.status).toBe(409);
  });

  test('con datos inválidos responde 400 con el detalle por campo', async () => {
    const res = await request(app).post('/api/auth/registro').send({ nombre: 'A', correo: 'no-correo', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.detalles.map((d) => d.campo).sort()).toEqual(['correo', 'nombre', 'password']);
  });
});

describe('Inicio de sesión', () => {
  test('devuelve un JWT firmado con el rol y el id del usuario', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: 'admin@test.mx', password: PASSWORD });
    expect(res.status).toBe(200);
    const datos = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(datos).toMatchObject({ rol: 'admin', sub: sesion.admin.id });
  });

  test('con contraseña o correo incorrectos responde 401 con el mismo mensaje', async () => {
    const mala = await request(app).post('/api/auth/login').send({ correo: 'op@test.mx', password: 'incorrecta' });
    const nadie = await request(app).post('/api/auth/login').send({ correo: 'nadie@test.mx', password: 'incorrecta' });
    expect(mala.status).toBe(401);
    expect(nadie.status).toBe(401);
    expect(mala.body.error).toBe(nadie.body.error);
  });

  test('rechaza inyección NoSQL en el correo y la contraseña', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });
});

describe('Tokens', () => {
  test('el perfil exige token y lo acepta cuando es válido', async () => {
    expect((await request(app).get('/api/auth/perfil')).status).toBe(401);
    const res = await conToken(request(app).get('/api/auth/perfil'), sesion.tokenAdmin);
    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe('admin');
  });

  test('rechaza tokens expirados, alterados y firmados con otra clave o alg none', async () => {
    const { id } = sesion.admin;
    const expirado = jwt.sign({}, process.env.JWT_SECRET, { subject: id, expiresIn: -10 });
    const otraClave = jwt.sign({}, 'otra-clave-que-no-es-la-del-servidor-000000', { subject: id });
    const sinFirma = jwt.sign({}, '', { subject: id, algorithm: 'none' });

    const resExpirado = await conToken(request(app).get('/api/auth/perfil'), expirado);
    expect(resExpirado.status).toBe(401);
    expect(resExpirado.body.error).toMatch(/expiró/);

    for (const token of [otraClave, sinFirma, `${sesion.tokenAdmin}x`]) {
      expect((await conToken(request(app).get('/api/auth/perfil'), token)).status).toBe(401);
    }
  });

  test('un token deja de servir si la cuenta se elimina', async () => {
    await Usuario.deleteOne({ correo: 'op@test.mx' });
    expect((await conToken(request(app).get('/api/auth/perfil'), sesion.tokenOperador)).status).toBe(401);
  });

  test('un cambio de rol aplica de inmediato, sin esperar a que el token expire', async () => {
    await Usuario.updateOne({ correo: 'op@test.mx' }, { rol: 'admin' });
    const res = await conToken(request(app).get('/api/auth/perfil'), sesion.tokenOperador);
    expect(res.body.usuario.rol).toBe('admin');
  });
});
