'use strict';

const { matchedData } = require('express-validator');
const { obtenerTipoCambio, MONEDAS } = require('../services/tipoCambio');

// GET /api/tipo-cambio?monedas=USD,EUR
const consultar = async (req, res) => {
  const { monedas } = matchedData(req, { locations: ['query'] });
  const datos = await obtenerTipoCambio(monedas?.length ? monedas : MONEDAS);
  // El navegador puede reutilizar la respuesta unos minutos sin volver a preguntar
  res.set('Cache-Control', 'public, max-age=300');
  res.json(datos);
};

module.exports = { consultar };
