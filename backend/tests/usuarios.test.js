'use strict';

const {
  app, request, Usuario, Lote, LOTE, conectar, desconectar, reiniciarDatos, conToken,
} = require('./helpers/api');

let sesion;

beforeAll(conectar);
afterAll(desconectar);
beforeEach(async () => {
  sesion = await reiniciarDatos();
});

describe('Administración de usuarios', () => {
  test('solo el admin puede verla: sin sesión 401 y como operador 403', async () => {
    expect((await request(app).get('/api/usuarios')).status).toBe(401);
    expect((await conToken(request(app).get('/api/usuarios'), sesion.tokenOperador)).status).toBe(403);
    expect((await conToken(request(app).patch(`/api/usuarios/${sesion.admin.id}/rol`), sesion.tokenOperador)
      .send({ rol: 'operador' })).status).toBe(403);
    expect((await conToken(request(app).delete(`/api/usuarios/${sesion.admin.id}`), sesion.tokenOperador)).status).toBe(403);
  });

  test('lista las cuentas sin exponer las contraseñas, y filtra por rol y texto', async () => {
    const res = await conToken(request(app).get('/api/usuarios'), sesion.tokenAdmin);
    expect(res.status).toBe(200);
    expect(res.body.usuarios).toHaveLength(2);
    res.body.usuarios.forEach((usuario) => expect(usuario.password).toBeUndefined());

    const admins = await conToken(request(app).get('/api/usuarios?rol=admin'), sesion.tokenAdmin);
    expect(admins.body.usuarios.map((u) => u.correo)).toEqual(['admin@test.mx']);

    const porTexto = await conToken(request(app).get('/api/usuarios?buscar=OP@'), sesion.tokenAdmin);
    expect(porTexto.body.usuarios.map((u) => u.correo)).toEqual(['op@test.mx']);
  });

  test('el admin promueve a un operador y el cambio aplica en su siguiente petición', async () => {
    const res = await conToken(request(app).patch(`/api/usuarios/${sesion.operador.id}/rol`), sesion.tokenAdmin)
      .send({ rol: 'admin' });
    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe('admin');

    // Con el mismo token de antes, el ahora admin ya puede eliminar
    const lote = await Lote.create(LOTE);
    expect((await conToken(request(app).delete(`/api/lotes/${lote.id}`), sesion.tokenOperador)).status).toBe(204);
  });

  test('rechaza roles inventados', async () => {
    const res = await conToken(request(app).patch(`/api/usuarios/${sesion.operador.id}/rol`), sesion.tokenAdmin)
      .send({ rol: 'superusuario' });
    expect(res.status).toBe(400);
  });

  test('el admin no puede quitarse su propio rol ni borrar su propia cuenta', async () => {
    const rol = await conToken(request(app).patch(`/api/usuarios/${sesion.admin.id}/rol`), sesion.tokenAdmin)
      .send({ rol: 'operador' });
    const borrar = await conToken(request(app).delete(`/api/usuarios/${sesion.admin.id}`), sesion.tokenAdmin);
    expect(rol.status).toBe(409);
    expect(borrar.status).toBe(409);
    expect((await Usuario.findById(sesion.admin.id)).rol).toBe('admin');
  });

  test('elimina una cuenta y su token deja de servir; los lotes que registró se conservan', async () => {
    const lote = await Lote.create({ ...LOTE, creadoPor: sesion.operador.id });
    const res = await conToken(request(app).delete(`/api/usuarios/${sesion.operador.id}`), sesion.tokenAdmin);
    expect(res.status).toBe(204);
    expect((await conToken(request(app).get('/api/auth/perfil'), sesion.tokenOperador)).status).toBe(401);
    expect(await Lote.findById(lote.id)).not.toBeNull();
  });

  test('id inexistente responde 404 y mal formado 400', async () => {
    expect((await conToken(request(app).delete('/api/usuarios/507f1f77bcf86cd799439011'), sesion.tokenAdmin)).status).toBe(404);
    expect((await conToken(request(app).delete('/api/usuarios/abc'), sesion.tokenAdmin)).status).toBe(400);
  });
});
