'use strict';

const { Router } = require('express');
const { reglasTipoCambio } = require('../middleware/validaciones');
const { consultar } = require('../controllers/tipoCambio.controller');

const router = Router();

// Público, igual que la consulta del inventario: solo expone tasas de cambio
router.get('/', reglasTipoCambio, consultar);

module.exports = router;
