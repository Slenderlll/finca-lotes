'use strict';

// Middleware general de la aplicación: errores, CORS, frontend, cabeceras de seguridad y salud
const fs = require('node:fs');
const path = require('node:path');
const {
  app, request, PASSWORD, conectar, desconectar, reiniciarDatos,
} = require('./helpers/api');

beforeAll(conectar);
afterAll(desconectar);
beforeEach(reiniciarDatos);

describe('Manejo de errores', () => {
  test('ruta inexistente de la API responde 404 en JSON', async () => {
    const res = await request(app).get('/api/inexistente');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error).toMatch(/No existe la ruta/);
  });

  test('JSON roto responde 400 y un cuerpo demasiado grande 413', async () => {
    const roto = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"correo":');
    expect(roto.status).toBe(400);

    const grande = await request(app).post('/api/auth/login').send({ correo: 'a@b.mx', password: 'x'.repeat(30000) });
    expect(grande.status).toBe(413);
  });
});

describe('CORS', () => {
  test('permite los orígenes configurados, incluido el preflight, y bloquea los demás', async () => {
    const preflight = await request(app).options('/api/lotes')
      .set('Origin', 'http://permitido.test').set('Access-Control-Request-Method', 'POST');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('http://permitido.test');

    const bloqueado = await request(app).get('/api/lotes').set('Origin', 'http://ajeno.test');
    expect(bloqueado.status).toBe(403);
  });

  test('permite el mismo origen aunque no esté en la lista, como el POST del frontend desplegado', async () => {
    const servidor = app.listen(0);
    try {
      const { port } = servidor.address();
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${port}` },
        body: JSON.stringify({ correo: 'op@test.mx', password: PASSWORD }),
      });
      expect(res.status).toBe(200);
    } finally {
      servidor.close();
    }
  });
});

describe('Frontend de React', () => {
  const hayCompilacion = fs.existsSync(path.join(__dirname, '..', '..', 'frontend', 'dist', 'index.html'));

  // Requiere "npm run build" antes; en CI el paso de compilación corre primero
  (hayCompilacion ? test : test.skip)('las rutas de React Router devuelven index.html', async () => {
    for (const ruta of ['/', '/lotes/123', '/usuarios', '/login']) {
      const res = await request(app).get(ruta).set('Accept', 'text/html');
      expect(res.status).toBe(200);
      expect(res.text).toContain('<div id="raiz">');
    }
  });

  test('un archivo que no existe responde 404, no la página de React', async () => {
    const res = await request(app).get('/img/no-existe.png');
    expect(res.status).toBe(404);
  });
});

describe('Seguridad y salud', () => {
  test('las respuestas llevan cabeceras de seguridad y no revelan Express', async () => {
    const res = await request(app).get('/api/lotes');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('salud informa el estado de la base de datos', async () => {
    const { status, body } = await request(app).get('/api/salud');
    expect(status).toBe(200);
    expect(body.estado).toBe('ok');
  });
});
