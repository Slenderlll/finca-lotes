'use strict';

const { Router } = require('express');
const { autenticar, permitirRoles } = require('../middleware/auth');
const { reglasId, reglasRol, reglasListadoUsuarios } = require('../middleware/validaciones');
const { listar, cambiarRol, eliminar } = require('../controllers/usuarios.controller');

const router = Router();

// Toda la administración de cuentas es exclusiva del rol admin
router.use(autenticar, permitirRoles('admin'));

router.get('/', reglasListadoUsuarios, listar);
router.patch('/:id/rol', reglasId, reglasRol, cambiarRol);
router.delete('/:id', reglasId, eliminar);

module.exports = router;
