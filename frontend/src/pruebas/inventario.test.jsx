import { describe, expect, test } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN, LOTES, OPERADOR, conSesion, renderizarEn, simularApi } from './utilidades.jsx';

const llamadasA = (fetchSimulado, ruta) => fetchSimulado.mock.calls.filter(([url]) => String(url).startsWith(ruta));

describe('inventario', () => {
  test('sin sesión muestra los lotes de la base de datos en modo consulta', async () => {
    simularApi();
    renderizarEn('/');
    expect(await screen.findByText('La Neblina')).toBeInTheDocument();
    expect(screen.getByText(/modo consulta/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Nuevo lote/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
  });

  test('el texto de un usuario se muestra como texto, nunca como HTML', async () => {
    simularApi();
    renderizarEn('/');
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  test('un operador puede editar pero no eliminar; el admin puede ambas', async () => {
    simularApi();
    conSesion(OPERADOR);
    const { unmount } = renderizarEn('/');
    expect(await screen.findByRole('button', { name: 'Editar lote MN-2026-001' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar lote MN-2026-001' })).not.toBeInTheDocument();
    unmount();

    conSesion(ADMIN);
    renderizarEn('/');
    expect(await screen.findByRole('button', { name: 'Eliminar lote MN-2026-001' })).toBeInTheDocument();
  });

  test('los filtros y la paginación viajan a la API', async () => {
    const fetchSimulado = simularApi({
      'GET /api/lotes': { lotes: LOTES, total: 20, pagina: 1, paginas: 3, limite: 9 },
    });
    renderizarEn('/');
    await screen.findByText('La Neblina');

    await userEvent.click(screen.getByRole('button', { name: 'Vendido' }));
    await userEvent.selectOptions(screen.getByLabelText('Ordenar por'), 'precio');
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => {
      const ultima = new URL(llamadasA(fetchSimulado, '/api/lotes?').at(-1)[0], 'http://x').searchParams;
      expect(Object.fromEntries(ultima)).toMatchObject({ estado: 'Vendido', orden: 'precio', pagina: '2' });
    });
  });

  test('la búsqueda espera a que se deje de escribir', async () => {
    const fetchSimulado = simularApi();
    renderizarEn('/');
    await screen.findByText('La Neblina');
    const antes = llamadasA(fetchSimulado, '/api/lotes?').length;

    await userEvent.type(screen.getByLabelText('Buscar'), 'neblina');
    await waitFor(() => {
      const busquedas = llamadasA(fetchSimulado, '/api/lotes?').slice(antes);
      expect(busquedas.some(([url]) => url.includes('buscar=neblina'))).toBe(true);
    });
    // Una consulta por la búsqueda completa, no una por cada letra
    expect(llamadasA(fetchSimulado, '/api/lotes?').length - antes).toBeLessThan(3);
  });

  test('crear un lote muestra los errores del servidor junto a cada campo', async () => {
    simularApi({
      'POST /api/lotes': () => [{ error: 'Los datos enviados no son válidos.', detalles: [{ campo: 'codigo', mensaje: 'Usa el formato MN-2026-001.' }] }, 400],
    });
    conSesion(OPERADOR);
    renderizarEn('/');
    await userEvent.click(await screen.findByRole('button', { name: /Nuevo lote/ }));
    await userEvent.type(screen.getByLabelText('Código'), 'X1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar lote' }));

    expect(await screen.findByText('Usa el formato MN-2026-001.')).toBeInTheDocument();
    expect(screen.getByLabelText('Código')).toHaveAttribute('aria-invalid', 'true');
  });

  test('eliminar pide confirmación y luego llama a DELETE', async () => {
    const fetchSimulado = simularApi({ 'DELETE /api/lotes/l1': () => [null, 204] });
    conSesion(ADMIN);
    renderizarEn('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar lote MN-2026-001' }));

    const dialogo = screen.getByRole('dialog', { name: '¿Eliminar este lote?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar lote' }));

    await waitFor(() => expect(fetchSimulado.mock.calls.some(([url, op]) => url === '/api/lotes/l1' && op.method === 'DELETE')).toBe(true));
    expect(await screen.findByText('Lote MN-2026-001 eliminado.')).toBeInTheDocument();
  });

  test('si la API falla, se ofrece reintentar', async () => {
    simularApi({ 'GET /api/lotes': new TypeError('Failed to fetch') });
    renderizarEn('/');
    expect(await screen.findByText('No se pudo cargar el inventario')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('el valor del inventario también se muestra en dólares (API externa)', async () => {
    simularApi();
    renderizarEn('/');
    // 249,600 MXN × 0.05 = 12,480 USD
    expect(await screen.findByText(/USD\s12,480 al tipo de cambio de hoy/)).toBeInTheDocument();
  });

  test('si la API externa falla, el inventario sigue funcionando y lo avisa', async () => {
    simularApi({ 'GET /api/tipo-cambio': () => [{ error: 'No se pudo consultar el tipo de cambio.' }, 502] });
    renderizarEn('/');
    expect(await screen.findByText('La Neblina')).toBeInTheDocument();
    expect(await screen.findByText('Equivalente en USD no disponible por ahora')).toBeInTheDocument();
  });
});
