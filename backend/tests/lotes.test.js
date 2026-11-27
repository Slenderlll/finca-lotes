'use strict';

const {
  app, request, Lote, LOTE, conectar, desconectar, reiniciarDatos, conToken,
} = require('./helpers/api');

let sesion;

beforeAll(conectar);
afterAll(desconectar);
beforeEach(async () => {
  sesion = await reiniciarDatos();
});

describe('CRUD de lotes', () => {
  test('flujo completo: crear, leer, actualizar y eliminar', async () => {
    const creado = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador).send(LOTE);
    expect(creado.status).toBe(201);
    const { _id: id } = creado.body.lote;

    const leido = await request(app).get(`/api/lotes/${id}`);
    expect(leido.status).toBe(200);
    expect(leido.body.lote.codigo).toBe(LOTE.codigo);
    // El detalle muestra quién lo registró, sin exponer su correo
    expect(leido.body.lote.creadoPor).toEqual({ _id: sesion.operador.id, nombre: 'Operador' });

    const actualizado = await conToken(request(app).put(`/api/lotes/${id}`), sesion.tokenOperador)
      .send({ ...LOTE, kilos: 80, estado: 'Vendido' });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body.lote.kilos).toBe(80);
    expect((await Lote.findById(id)).estado).toBe('Vendido');

    const eliminado = await conToken(request(app).delete(`/api/lotes/${id}`), sesion.tokenAdmin);
    expect(eliminado.status).toBe(204);
    expect((await request(app).get(`/api/lotes/${id}`)).status).toBe(404);
  });

  test('actualizar sin puntaje borra la catación anterior', async () => {
    const { body } = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador).send(LOTE);
    const { puntaje, ...sinPuntaje } = LOTE;
    const res = await conToken(request(app).put(`/api/lotes/${body.lote._id}`), sesion.tokenOperador).send(sinPuntaje);
    expect(res.status).toBe(200);
    expect(res.body.lote.puntaje).toBeUndefined();
  });

  test('crear valida cada campo y no acepta campos ajenos', async () => {
    const invalido = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador)
      .send({ ...LOTE, codigo: 'X1', kilos: -5, puntaje: 101, variedad: 'Robusta', fechaCosecha: '2999-01-01' });
    expect(invalido.status).toBe(400);
    expect(invalido.body.detalles.map((d) => d.campo).sort())
      .toEqual(['codigo', 'fechaCosecha', 'kilos', 'puntaje', 'variedad']);

    const ajeno = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador)
      .send({ ...LOTE, creadoPor: '507f1f77bcf86cd799439011' });
    expect(ajeno.body.lote.creadoPor).toBe(sesion.operador.id);
  });

  test('código repetido responde 409, también al editar', async () => {
    await conToken(request(app).post('/api/lotes'), sesion.tokenOperador).send(LOTE);
    const repetido = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador).send(LOTE);
    expect(repetido.status).toBe(409);

    const otro = await conToken(request(app).post('/api/lotes'), sesion.tokenOperador).send({ ...LOTE, codigo: 'MN-2026-101' });
    const edicion = await conToken(request(app).put(`/api/lotes/${otro.body.lote._id}`), sesion.tokenOperador).send(LOTE);
    expect(edicion.status).toBe(409);
  });

  test('id mal formado responde 400 e id inexistente responde 404', async () => {
    expect((await request(app).get('/api/lotes/no-es-un-id')).status).toBe(400);
    expect((await request(app).get('/api/lotes/507f1f77bcf86cd799439011')).status).toBe(404);
  });
});

describe('Permisos sobre lotes', () => {
  test('leer es público, escribir pide sesión y eliminar pide rol admin', async () => {
    const lote = await Lote.create(LOTE);

    expect((await request(app).get('/api/lotes')).status).toBe(200);
    expect((await request(app).post('/api/lotes').send(LOTE)).status).toBe(401);
    expect((await request(app).put(`/api/lotes/${lote.id}`).send(LOTE)).status).toBe(401);
    expect((await request(app).delete(`/api/lotes/${lote.id}`)).status).toBe(401);

    const comoOperador = await conToken(request(app).delete(`/api/lotes/${lote.id}`), sesion.tokenOperador);
    expect(comoOperador.status).toBe(403);
    expect(await Lote.findById(lote.id)).not.toBeNull();
  });
});

describe('Filtros, orden y paginación', () => {
  beforeEach(async () => {
    await Lote.create([
      LOTE,
      { ...LOTE, codigo: 'MN-2026-101', variedad: 'Bourbon', estado: 'Vendido', parcela: 'El Mirador', precioKg: 900, kilos: 10 },
      { ...LOTE, codigo: 'MN-2026-102', variedad: 'Typica', parcela: 'Los (Encinos)', precioKg: 200, kilos: 3000, puntaje: undefined },
    ]);
  });

  test('filtra por estado y variedad, y busca por texto', async () => {
    expect((await request(app).get('/api/lotes?estado=Vendido')).body.total).toBe(1);
    expect((await request(app).get('/api/lotes?variedad=Typica')).body.total).toBe(1);
    expect((await request(app).get('/api/lotes?buscar=mirador')).body.total).toBe(1);
  });

  test('busca los caracteres especiales como texto, no como expresión regular', async () => {
    expect((await request(app).get('/api/lotes?buscar=(Encinos')).body.total).toBe(1);
    expect((await request(app).get('/api/lotes?buscar=.*')).body.total).toBe(0);
  });

  test('rechaza filtros con valores fuera del catálogo', async () => {
    expect((await request(app).get('/api/lotes?estado=Inventado')).status).toBe(400);
    expect((await request(app).get('/api/lotes?orden=nombre')).status).toBe(400);
    expect((await request(app).get('/api/lotes?limite=1000')).status).toBe(400);
    expect((await request(app).get('/api/lotes?pagina=0')).status).toBe(400);
  });

  test('ordena por precio, kilos y puntaje', async () => {
    const codigos = async (orden) => (await request(app).get(`/api/lotes?orden=${orden}`)).body.lotes.map((l) => l.codigo);
    expect(await codigos('precio')).toEqual(['MN-2026-101', 'MN-2026-100', 'MN-2026-102']);
    expect(await codigos('kilos')).toEqual(['MN-2026-102', 'MN-2026-100', 'MN-2026-101']);
    // Los lotes sin catación quedan al final
    expect((await codigos('puntaje')).at(-1)).toBe('MN-2026-102');
  });

  test('pagina e informa el total de páginas', async () => {
    const res = await request(app).get('/api/lotes?limite=2&pagina=2');
    expect(res.body).toMatchObject({ total: 3, pagina: 2, limite: 2, paginas: 2 });
    expect(res.body.lotes).toHaveLength(1);
  });
});

describe('Resumen', () => {
  test('excluye lo vendido de los kilos y del valor', async () => {
    await Lote.create([LOTE, { ...LOTE, codigo: 'MN-2026-101', estado: 'Vendido', puntaje: 84 }]);
    const { body } = await request(app).get('/api/lotes/resumen');
    expect(body).toEqual({ lotes: 2, kilosDisponibles: 100, valorDisponible: 50000, puntajePromedio: 86 });
  });

  test('con el inventario vacío responde en ceros', async () => {
    const { body } = await request(app).get('/api/lotes/resumen');
    expect(body).toEqual({ lotes: 0, kilosDisponibles: 0, valorDisponible: 0, puntajePromedio: null });
  });
});
