'use strict';

const os = require('node:os');

// Utilidades compartidas por las pruebas de integración: un MongoDB real en memoria,
// dos cuentas (operador y admin) y atajos para mandar peticiones con token.
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');

const app = require('../../src/app');
const Usuario = require('../../src/models/Usuario');
const Lote = require('../../src/models/Lote');

const PASSWORD = 'contrasena-de-prueba';
const LOTE = {
  codigo: 'MN-2026-100',
  parcela: 'La Neblina',
  variedad: 'Geisha',
  proceso: 'Lavado',
  estado: 'En bodega',
  kilos: 100,
  precioKg: 500,
  puntaje: 88,
  fechaCosecha: '2026-02-01',
  notas: 'Prueba',
};

let mongo;

const conectar = async () => {
  mongo = await MongoMemoryServer.create();
  // runtimeAdapters: ver backend/src/config/db.js
  await mongoose.connect(mongo.getUri(), { runtimeAdapters: { os } });
  await Promise.all([Usuario.init(), Lote.init()]);
};

const desconectar = async () => {
  await mongoose.disconnect();
  await mongo?.stop();
};

const entrar = async (correo) => {
  const res = await request(app).post('/api/auth/login').send({ correo, password: PASSWORD });
  return res.body.token;
};

// Deja la base con un operador y un admin, y devuelve sus tokens
const reiniciarDatos = async () => {
  await Promise.all([Usuario.deleteMany(), Lote.deleteMany()]);
  const operador = await Usuario.create({ nombre: 'Operador', correo: 'op@test.mx', password: PASSWORD });
  const admin = await Usuario.create({ nombre: 'Admin', correo: 'admin@test.mx', password: PASSWORD, rol: 'admin' });
  return {
    operador,
    admin,
    tokenOperador: await entrar('op@test.mx'),
    tokenAdmin: await entrar('admin@test.mx'),
  };
};

const conToken = (peticion, token) => peticion.set('Authorization', `Bearer ${token}`);

module.exports = {
  app, request, Usuario, Lote, PASSWORD, LOTE, conectar, desconectar, reiniciarDatos, conToken,
};
