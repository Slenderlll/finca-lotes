'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { corsOrigenes } = require('./config/env');
const authRoutes = require('./routes/auth.routes');
const lotesRoutes = require('./routes/lotes.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const tipoCambioRoutes = require('./routes/tipoCambio.routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');

// La compilación de React (npm run build) queda en frontend/dist
const CARPETA_FRONTEND = path.join(__dirname, '..', '..', 'frontend', 'dist');
const INDICE_FRONTEND = path.join(CARPETA_FRONTEND, 'index.html');
const ESTADO_CONECTADO = 1;

const app = express();

// Render y otros servicios atienden detrás de un proxy; sin esto el límite de
// intentos vería a todos los clientes con la misma IP
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
      // Sin esto Helmet fuerza HTTPS, y el despliegue local corre en http://localhost
      upgradeInsecureRequests: null,
    },
  },
}));

// El navegador también manda Origin en los POST de nuestro propio frontend, así que el
// mismo origen se permite siempre. Sin Origin (Postman, curl) tampoco aplica CORS.
const esMismoOrigen = (origen, host) => {
  try {
    return new URL(origen).host === host;
  } catch {
    return false;
  }
};

app.use(cors((req, responder) => {
  const { origin: origen, host } = req.headers;
  if (!origen || esMismoOrigen(origen, host) || corsOrigenes.includes(origen)) {
    return responder(null, { origin: true });
  }
  return responder(new Error('Origen no permitido por CORS'));
}));

app.use(express.json({ limit: '20kb' }));

// API
app.get('/api/salud', (_req, res) => {
  const conectada = mongoose.connection.readyState === ESTADO_CONECTADO;
  res.status(conectada ? 200 : 503).json({ estado: conectada ? 'ok' : 'sin base de datos' });
});
app.use('/api/auth', authRoutes);
app.use('/api/lotes', lotesRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/tipo-cambio', tipoCambioRoutes);
app.use('/api', rutaNoEncontrada);

// Frontend (React). Las rutas como /lotes/123 o /usuarios las resuelve React Router en el
// navegador, así que cualquier GET de una página devuelve index.html. Un archivo que no
// existe (con extensión, como /img/x.png) sí responde 404.
app.use(express.static(CARPETA_FRONTEND, { index: false }));
app.get('/{*ruta}', (req, res, next) => {
  const esArchivo = path.extname(req.path) !== '';
  if (esArchivo || !req.accepts('html') || !fs.existsSync(INDICE_FRONTEND)) return next();
  return res.sendFile(INDICE_FRONTEND);
});
app.use(rutaNoEncontrada);

// Siempre al final de la pila
app.use(manejadorErrores);

module.exports = app;
