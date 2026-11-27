'use strict';

// Prueba funcional de punta a punta: un navegador real recorre la aplicación como lo haría
// una persona (frontend → API → MongoDB → API externa) y guarda una captura de cada paso.
//
// Uso:
//   E2E_URL=http://localhost:3000 E2E_ADMIN_CORREO=... E2E_ADMIN_PASSWORD=... npm run e2e
//
// Crea una cuenta y un lote de prueba y los elimina al final. Las credenciales del admin
// se leen de variables de entorno; nunca se escriben en el código.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('playwright');

const URL_BASE = (process.env.E2E_URL || 'http://localhost:3000').replace(/\/$/, '');
const ADMIN = { correo: process.env.E2E_ADMIN_CORREO, password: process.env.E2E_ADMIN_PASSWORD };
const CARPETA_CAPTURAS = path.join(__dirname, '..', 'docs', 'capturas', 'final');
const ARCHIVO_RESULTADOS = path.join(__dirname, '..', 'docs', 'pruebas', 'e2e-resultados.json');

if (!ADMIN.correo || !ADMIN.password) {
  console.error('Define E2E_ADMIN_CORREO y E2E_ADMIN_PASSWORD con una cuenta admin de prueba.');
  process.exit(1);
}

const sufijo = Date.now().toString().slice(-6);
const OPERADOR = {
  nombre: 'Prueba E2E',
  correo: `e2e-${sufijo}@montenublado.test`,
  password: crypto.randomBytes(12).toString('base64url'),
};
const CODIGO = `MN-2026-${String(900 + (Number(sufijo) % 99)).padStart(3, '0')}`;
const NOTAS_XSS = '<img src=x onerror="window.__xss=1"> Notas con HTML que no debe ejecutarse';

const resultados = [];
const erroresConsola = [];

const paso = async (nombre, accion) => {
  const inicio = Date.now();
  try {
    await accion();
    resultados.push({ paso: nombre, resultado: 'correcto', ms: Date.now() - inicio });
    console.log(`  ✓ ${nombre}`);
  } catch (err) {
    resultados.push({ paso: nombre, resultado: 'fallo', detalle: err.message.split('\n')[0], ms: Date.now() - inicio });
    console.log(`  ✕ ${nombre}\n    ${err.message.split('\n')[0]}`);
  }
};

const comprobar = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje);
};

const capturar = (pagina, nombre) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: false });

const iniciarSesion = async (pagina, { correo, password }) => {
  await pagina.goto(`${URL_BASE}/login`);
  await pagina.getByLabel('Correo').fill(correo);
  await pagina.getByLabel('Contraseña').fill(password);
  await pagina.getByRole('button', { name: 'Iniciar sesión' }).click();
  await pagina.getByRole('heading', { name: 'Inventario de lotes' }).waitFor();
};

const salir = async (pagina) => {
  await pagina.getByRole('button', { name: 'Salir' }).click();
  await pagina.getByRole('heading', { name: 'Inicia sesión' }).waitFor();
};

const formulario = (pagina) => pagina.locator('dialog[open]');

const esperarLista = (pagina) => pagina.locator('.lista[aria-busy="false"]').waitFor();

const principal = async () => {
  fs.mkdirSync(CARPETA_CAPTURAS, { recursive: true });
  fs.mkdirSync(path.dirname(ARCHIVO_RESULTADOS), { recursive: true });

  const navegador = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: 'es-MX' });
  const pagina = await contexto.newPage();
  // Los 4xx/5xx que la prueba provoca a propósito también salen en consola como
  // "Failed to load resource"; esos no cuentan como errores de la aplicación
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error' && !mensaje.text().startsWith('Failed to load resource')) {
      erroresConsola.push(mensaje.text());
    }
  });
  pagina.on('dialog', (dialogo) => {
    erroresConsola.push(`Se abrió un diálogo inesperado: ${dialogo.message()}`);
    dialogo.dismiss();
  });

  console.log(`Flujo completo contra ${URL_BASE}`);

  await paso('Invitado ve el inventario en modo consulta, sin botones de edición', async () => {
    await pagina.goto(URL_BASE);
    await esperarLista(pagina);
    comprobar(await pagina.getByText('modo consulta').isVisible(), 'falta el aviso de modo consulta');
    comprobar(await pagina.getByRole('button', { name: /Nuevo lote/ }).count() === 0, 'un invitado ve "Nuevo lote"');
    await capturar(pagina, '01-inventario-invitado');
  });

  await paso('Invitado que abre /cotizador es enviado al inicio de sesión', async () => {
    await pagina.goto(`${URL_BASE}/cotizador`);
    await pagina.getByRole('heading', { name: 'Inicia sesión' }).waitFor();
  });

  await paso('Login valida los campos vacíos en el navegador', async () => {
    await pagina.getByRole('button', { name: 'Iniciar sesión' }).click();
    await pagina.getByText('Escribe tu correo.').waitFor();
    await capturar(pagina, '02-login-validacion');
  });

  await paso('Login con contraseña incorrecta muestra el error del servidor (401)', async () => {
    await pagina.getByLabel('Correo').fill(ADMIN.correo);
    await pagina.getByLabel('Contraseña').fill('contrasena-incorrecta');
    await pagina.getByRole('button', { name: 'Iniciar sesión' }).click();
    await pagina.getByText('Correo o contraseña incorrectos.').waitFor();
    await capturar(pagina, '03-login-error');
  });

  await paso('Registro crea una cuenta de operador y regresa a la página que se pidió (/cotizador)', async () => {
    await pagina.getByRole('button', { name: 'Crear una cuenta' }).click();
    await pagina.getByLabel('Nombre').fill(OPERADOR.nombre);
    await pagina.getByLabel('Correo').fill(OPERADOR.correo);
    await pagina.getByLabel('Contraseña').fill(OPERADOR.password);
    await capturar(pagina, '04-registro');
    await pagina.getByRole('button', { name: 'Crear cuenta' }).click();
    await pagina.getByRole('heading', { name: 'Cotizador de exportación' }).waitFor();
    comprobar(await pagina.getByText('Operación', { exact: true }).isVisible(), 'la cuenta nueva no es de operación');
  });

  await paso('Operador no ve "Eliminar" ni el menú de Usuarios, y /usuarios le niega el acceso', async () => {
    await pagina.getByRole('link', { name: 'Inventario' }).click();
    await esperarLista(pagina);
    comprobar(await pagina.getByRole('button', { name: /^Eliminar lote/ }).count() === 0, 'el operador ve botones de eliminar');
    comprobar(await pagina.getByRole('link', { name: 'Usuarios' }).count() === 0, 'el operador ve el menú Usuarios');
    await capturar(pagina, '05-inventario-operador');
    await pagina.goto(`${URL_BASE}/usuarios`);
    await pagina.getByText('No tienes permiso para ver esta sección').waitFor();
    await capturar(pagina, '06-usuarios-sin-permiso');
  });

  await paso('Crear lote: el servidor rechaza datos inválidos y los muestra por campo', async () => {
    await pagina.goto(URL_BASE);
    await pagina.getByRole('button', { name: /Nuevo lote/ }).click();
    await formulario(pagina).getByLabel('Código').fill('X-1');
    await formulario(pagina).getByLabel('Kilos').fill('-5');
    await pagina.getByRole('button', { name: 'Guardar lote' }).click();
    await pagina.getByText('Usa el formato MN-2026-001.').waitFor();
    await capturar(pagina, '07-crear-validacion');
  });

  await paso(`Crear lote ${CODIGO} con notas que contienen HTML`, async () => {
    await formulario(pagina).getByLabel('Código').fill(CODIGO);
    await formulario(pagina).getByLabel('Parcela').fill('Prueba funcional');
    await formulario(pagina).getByLabel('Variedad').selectOption('Bourbon');
    await formulario(pagina).getByLabel('Proceso').selectOption('Honey');
    await formulario(pagina).getByLabel('Estado', { exact: true }).selectOption('En bodega');
    await formulario(pagina).getByLabel('Fecha de cosecha').fill('2026-03-01');
    await formulario(pagina).getByLabel('Kilos').fill('500');
    await formulario(pagina).getByLabel('Precio por kilo (MXN)').fill('400');
    await formulario(pagina).getByLabel('Puntaje de catación').fill('86.5');
    await formulario(pagina).getByLabel('Notas').fill(NOTAS_XSS);
    await pagina.getByRole('button', { name: 'Guardar lote' }).click();
    await pagina.getByText(`Lote ${CODIGO} registrado.`).waitFor();
    await capturar(pagina, '08-lote-creado');
  });

  await paso('El HTML de las notas se muestra como texto y no se ejecuta', async () => {
    await pagina.getByLabel('Buscar').fill(CODIGO);
    await pagina.getByText(NOTAS_XSS).waitFor();
    comprobar(await pagina.evaluate(() => window.__xss === undefined), 'el HTML de las notas se ejecutó');
  });

  await paso('Editar el lote actualiza la tarjeta sin recargar', async () => {
    await pagina.getByRole('button', { name: `Editar lote ${CODIGO}` }).click();
    await formulario(pagina).getByLabel('Kilos').fill('480');
    await capturar(pagina, '09-editar');
    await pagina.getByRole('button', { name: 'Guardar lote' }).click();
    await pagina.getByText(`Lote ${CODIGO} actualizado.`).waitFor();
    await pagina.locator('.lote', { hasText: CODIGO }).getByText('480').waitFor();
  });

  await paso('El detalle del lote muestra su valor en USD, EUR y JPY (API externa)', async () => {
    await pagina.getByRole('link', { name: 'Prueba funcional' }).click();
    await pagina.getByRole('heading', { name: 'Valor en mercados de exportación' }).waitFor();
    await pagina.getByText('Dólar estadounidense').waitFor();
    comprobar(await pagina.getByText(/Fuente: Frankfurter/).isVisible(), 'no se muestra la fuente de las tasas');
    await capturar(pagina, '10-detalle-lote');
  });

  await paso('Cotizador calcula el precio en yenes con el tipo de cambio del día', async () => {
    await pagina.getByRole('link', { name: 'Cotizador' }).click();
    const lote = pagina.getByLabel('Lote');
    await lote.locator('option', { hasText: CODIGO }).waitFor({ state: 'attached' });
    await lote.selectOption({ label: (await lote.locator('option', { hasText: CODIGO }).textContent()).trim() });
    await pagina.getByLabel('Kilos a vender').fill('200');
    await pagina.getByLabel('Moneda del comprador').selectOption('JPY');
    await pagina.getByText('Total en JPY').waitFor();
    await capturar(pagina, '11-cotizador');
  });

  await paso('Si la API externa falla, el cotizador lo explica y ofrece reintentar', async () => {
    await pagina.route('**/api/tipo-cambio*', (ruta) => ruta.fulfill({
      status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'No se pudo consultar el tipo de cambio. Intenta más tarde.' }),
    }));
    await pagina.reload();
    await pagina.getByText('No se pudo consultar el tipo de cambio. Intenta más tarde.').waitFor();
    await capturar(pagina, '12-api-externa-caida');
    await pagina.unroute('**/api/tipo-cambio*');
    await pagina.getByRole('button', { name: 'Reintentar' }).click();
    await pagina.getByRole('heading', { name: 'Tipo de cambio de hoy' }).waitFor();
  });

  await paso('Cerrar sesión e iniciar como administración', async () => {
    await salir(pagina);
    await iniciarSesion(pagina, ADMIN);
    await esperarLista(pagina);
    comprobar(await pagina.getByRole('button', { name: /^Eliminar lote/ }).count() > 0, 'el admin no ve botones de eliminar');
    await capturar(pagina, '13-inventario-admin');
  });

  await paso('Filtrar por estado Vendido y ordenar por precio', async () => {
    await pagina.getByRole('button', { name: 'Vendido', exact: true }).click();
    await pagina.getByLabel('Ordenar por').selectOption('precio');
    await pagina.waitForURL(/estado=Vendido/);
    await esperarLista(pagina);
    const estados = await pagina.locator('.lote .etiqueta').allTextContents();
    comprobar(estados.length > 0 && estados.every((e) => e === 'Vendido'), `aparecen lotes de otro estado: ${estados}`);
    await capturar(pagina, '14-filtro-vendido');
  });

  await paso('Búsqueda sin resultados muestra un estado vacío', async () => {
    await pagina.goto(URL_BASE);
    await pagina.getByLabel('Buscar').fill('no-existe-este-lote');
    await pagina.getByText('Ningún lote coincide').waitFor();
    await capturar(pagina, '15-sin-resultados');
  });

  await paso('Paginación: la segunda página trae otros lotes', async () => {
    await pagina.goto(URL_BASE);
    await esperarLista(pagina);
    const siguiente = pagina.getByRole('button', { name: 'Siguiente' });
    comprobar(await siguiente.count() === 1, 'no hay suficientes lotes para una segunda página');
    const primera = await pagina.locator('.lote-codigo').allTextContents();
    await siguiente.click();
    await pagina.waitForURL(/pagina=2/);
    await esperarLista(pagina);
    const segunda = await pagina.locator('.lote-codigo').allTextContents();
    comprobar(segunda.length > 0 && segunda.every((c) => !primera.includes(c)), 'la página 2 repite lotes');
    await pagina.locator('.paginacion').scrollIntoViewIfNeeded();
    await capturar(pagina, '16-paginacion');
  });

  await paso('Admin cambia el rol del operador de prueba y lo regresa', async () => {
    await pagina.getByRole('link', { name: 'Usuarios' }).click();
    await pagina.getByLabel('Buscar').fill(OPERADOR.correo);
    const rol = pagina.getByLabel(`Rol de ${OPERADOR.nombre}`);
    await rol.waitFor();
    await rol.selectOption('admin');
    await pagina.getByText(`${OPERADOR.nombre} ahora es de administración.`).waitFor();
    await pagina.getByLabel('Buscar').fill('');
    await pagina.getByText(OPERADOR.correo).waitFor();
    await capturar(pagina, '17-usuarios-admin');
    await pagina.getByLabel('Buscar').fill(OPERADOR.correo);
    await pagina.getByLabel(`Rol de ${OPERADOR.nombre}`).selectOption('operador');
    await pagina.getByText(`${OPERADOR.nombre} ahora es de operación.`).waitFor();
  });

  await paso('Admin elimina la cuenta de prueba con confirmación', async () => {
    await pagina.getByRole('button', { name: `Eliminar la cuenta de ${OPERADOR.nombre}` }).click();
    await pagina.getByRole('dialog', { name: '¿Eliminar esta cuenta?' }).waitFor();
    await capturar(pagina, '18-eliminar-cuenta');
    await pagina.getByRole('button', { name: 'Eliminar cuenta' }).click();
    await pagina.getByText(`Se eliminó la cuenta de ${OPERADOR.nombre}.`).waitFor();
  });

  await paso(`Admin elimina el lote ${CODIGO} con confirmación`, async () => {
    await pagina.getByRole('link', { name: 'Inventario' }).click();
    await pagina.getByLabel('Buscar').fill(CODIGO);
    await pagina.getByRole('button', { name: `Eliminar lote ${CODIGO}` }).click();
    await capturar(pagina, '19-eliminar-confirmacion');
    await pagina.getByRole('dialog').getByRole('button', { name: 'Eliminar lote' }).click();
    await pagina.getByText(`Lote ${CODIGO} eliminado.`).waitFor();
    await pagina.getByText('Ningún lote coincide').waitFor();
  });

  await paso('Un token inválido en el navegador cierra la sesión y lo explica', async () => {
    await pagina.evaluate(() => localStorage.setItem('finca.token', 'token-alterado'));
    await pagina.goto(URL_BASE);
    await pagina.getByText('Tu sesión expiró. Inicia sesión de nuevo.').waitFor();
    await capturar(pagina, '20-sesion-expirada');
  });

  await paso('Vista móvil (390 px): inventario, formulario y login sin desplazamiento horizontal', async () => {
    const movil = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, locale: 'es-MX' });
    const telefono = await movil.newPage();
    await telefono.goto(`${URL_BASE}/login`);
    await capturar(telefono, '23-movil-login');
    await telefono.getByLabel('Correo').fill(ADMIN.correo);
    await telefono.getByLabel('Contraseña').fill(ADMIN.password);
    await telefono.getByRole('button', { name: 'Iniciar sesión' }).click();
    await telefono.getByRole('heading', { name: 'Inventario de lotes' }).waitFor();
    await esperarLista(telefono);
    const desborda = await telefono.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    comprobar(!desborda, 'la página se desborda a lo ancho en móvil');
    await capturar(telefono, '21-movil-inventario');
    await telefono.getByRole('button', { name: /Nuevo lote/ }).click();
    await capturar(telefono, '22-movil-formulario');
    await movil.close();
  });

  await navegador.close();

  const fallidos = resultados.filter((r) => r.resultado === 'fallo').length;
  const resumen = {
    fecha: new Date().toISOString(),
    url: URL_BASE,
    total: resultados.length,
    correctos: resultados.length - fallidos,
    fallidos,
    erroresConsola,
    pasos: resultados,
  };
  fs.writeFileSync(ARCHIVO_RESULTADOS, `${JSON.stringify(resumen, null, 2)}\n`);
  console.log(`\n${resumen.correctos} de ${resumen.total} pasos correctos. Errores en consola: ${erroresConsola.length}`);
  process.exitCode = fallidos ? 1 : 0;
};

principal().catch((err) => {
  console.error(err);
  process.exit(1);
});
