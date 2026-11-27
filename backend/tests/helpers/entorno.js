'use strict';

// Se carga antes de cada archivo de pruebas (setupFiles en jest.config.js).
// Valores falsos que solo existen durante las pruebas; nunca son los del .env real.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'clave-solo-para-pruebas-automatizadas-0123456789';
process.env.MONGODB_URI = 'mongodb://se-reemplaza-en-cada-prueba';
process.env.CORS_ORIGENES = 'http://permitido.test';
process.env.TIPO_CAMBIO_URL = 'https://tipo-cambio.test/v1/latest';
