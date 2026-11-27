'use strict';

const { matchedData } = require('express-validator');
const Usuario = require('../models/Usuario');
const { ErrorHttp } = require('../middleware/errores');

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/usuarios?buscar=&rol=
const listar = async (req, res) => {
  const { buscar, rol } = matchedData(req, { locations: ['query'] });
  const filtro = {};
  if (rol) filtro.rol = rol;
  if (buscar) {
    const patron = new RegExp(escaparRegex(buscar), 'i');
    filtro.$or = [{ nombre: patron }, { correo: patron }];
  }
  const usuarios = await Usuario.find(filtro).sort({ rol: 1, nombre: 1 });
  res.json({ usuarios: usuarios.map((usuario) => ({ ...usuario.aPublico(), creadoEn: usuario.createdAt })) });
};

// Busca al usuario por id o responde 404, e impide que el admin se modifique a sí mismo:
// así nunca puede quedarse la finca sin administrador por un clic equivocado
const buscarOtroUsuario = async (req) => {
  if (req.params.id === req.usuario.id) {
    throw new ErrorHttp(409, 'No puedes cambiar tu propio rol ni eliminar tu propia cuenta.');
  }
  const usuario = await Usuario.findById(req.params.id);
  if (!usuario) throw new ErrorHttp(404, 'No se encontró el usuario.');
  return usuario;
};

// PATCH /api/usuarios/:id/rol
const cambiarRol = async (req, res) => {
  const usuario = await buscarOtroUsuario(req);
  usuario.rol = matchedData(req, { locations: ['body'] }).rol;
  await usuario.save();
  res.json({ usuario: usuario.aPublico() });
};

// DELETE /api/usuarios/:id. Los lotes que haya registrado se conservan.
const eliminar = async (req, res) => {
  const usuario = await buscarOtroUsuario(req);
  await usuario.deleteOne();
  res.status(204).end();
};

module.exports = { listar, cambiarRol, eliminar };
