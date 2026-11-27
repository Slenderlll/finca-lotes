'use strict';

const os = require('node:os');
const mongoose = require('mongoose');

// runtimeAdapters: el driver 7.x carga "os" con import() dinámico, que Jest no admite;
// pasarlo aquí no cambia nada en producción y permite probar esta misma función
const OPCIONES = { serverSelectionTimeoutMS: 8000, runtimeAdapters: { os } };

const conectarDB = async (uri) => {
  await mongoose.connect(uri, OPCIONES);
  console.log(`MongoDB conectado: ${mongoose.connection.host}/${mongoose.connection.name}`);
};

const desconectarDB = () => mongoose.disconnect();

// Para entornos sin servidor: las peticiones comparten una sola conexión, y si el
// intento falla la siguiente petición vuelve a probar
let conexion;
const conectarUnaVez = (uri) => {
  conexion ??= conectarDB(uri).catch((err) => {
    conexion = undefined;
    throw err;
  });
  return conexion;
};

module.exports = { conectarDB, conectarUnaVez, desconectarDB };
