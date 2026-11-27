'use strict';

// Pruebas de la función de Vercel (api/index.js): la base de datos se apaga y se prende
// para comprobar que la función responde bien en ambos casos
const net = require('node:net');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');

let mongo;
let funcion;

const puertoLibre = () => new Promise((resolver, rechazar) => {
  const servidor = net.createServer();
  servidor.once('error', rechazar);
  servidor.listen(0, '127.0.0.1', () => {
    const { port } = servidor.address();
    servidor.close(() => resolver(port));
  });
});

let puerto;

beforeAll(async () => {
  puerto = await puertoLibre();
  process.env.MONGODB_URI = `mongodb://127.0.0.1:${puerto}/finca_vercel`;
  jest.spyOn(console, 'error').mockImplementation(() => {});
  funcion = require('../../api/index');
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

// Las pruebas corren en orden: la primera todavía no tiene base de datos
test('sin base de datos responde 503 en JSON y no se queda colgada', async () => {
  const res = await request(funcion).get('/api/lotes');
  expect(res.status).toBe(503);
  expect(res.body.error).toMatch(/Base de datos/);
}, 20000);

test('se recupera sola cuando la base de datos vuelve', async () => {
  mongo = await MongoMemoryServer.create({ instance: { port: puerto } });
  const res = await request(funcion).get('/api/salud');
  expect(res.status).toBe(200);
  expect(res.body.estado).toBe('ok');
});

test('la API funciona a través de la función', async () => {
  expect((await request(funcion).get('/api/lotes')).status).toBe(200);

  const login = await request(funcion)
    .post('/api/auth/login')
    .send({ correo: 'nadie@test.mx', password: 'contrasena-de-prueba' });
  expect(login.status).toBe(401);
});
