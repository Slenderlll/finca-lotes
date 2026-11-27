import { describe, expect, test, vi } from 'vitest';
import { ErrorApi, cuandoSeRechaceElToken, pedir } from '../api/cliente.js';

const respuesta = (cuerpo, status) => new Response(JSON.stringify(cuerpo), { status });

describe('cliente de la API', () => {
  test('manda el token en Authorization cuando hay sesión', async () => {
    localStorage.setItem('finca.token', 'abc');
    localStorage.setItem('finca.usuario', '{"rol":"admin"}');
    const fetchSimulado = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ok: true }, 200));
    await pedir('/lotes');
    expect(fetchSimulado.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
  });

  test('convierte la respuesta de error en ErrorApi con el detalle por campo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ error: 'Datos malos', detalles: [{ campo: 'kilos', mensaje: 'x' }] }, 400));
    const error = await pedir('/lotes', { metodo: 'POST', cuerpo: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: 400, message: 'Datos malos', detalles: [{ campo: 'kilos', mensaje: 'x' }] });
  });

  test('sin red lanza un error con status 0 y un mensaje para el usuario', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(pedir('/lotes')).rejects.toMatchObject({ status: 0, message: expect.stringMatching(/No se pudo conectar/) });
  });

  test('un 401 con token avisa que la sesión venció; sin token no', async () => {
    const alRechazar = vi.fn();
    cuandoSeRechaceElToken(alRechazar);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ error: 'no' }, 401));

    await pedir('/auth/login', { metodo: 'POST', cuerpo: {} }).catch(() => {});
    expect(alRechazar).not.toHaveBeenCalled();

    localStorage.setItem('finca.token', 'vencido');
    localStorage.setItem('finca.usuario', '{"rol":"operador"}');
    await pedir('/lotes', { metodo: 'POST', cuerpo: {} }).catch(() => {});
    expect(alRechazar).toHaveBeenCalledTimes(1);
  });
});
