import { describe, expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OPERADOR, renderizarEn, simularApi } from './utilidades.jsx';

describe('inicio de sesión', () => {
  test('valida en el navegador antes de llamar al servidor', async () => {
    const fetchSimulado = simularApi();
    renderizarEn('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByText('Escribe tu correo.')).toBeInTheDocument();
    expect(screen.getByText('Escribe tu contraseña.')).toBeInTheDocument();
    expect(fetchSimulado.mock.calls.some(([url]) => String(url).includes('/auth/login'))).toBe(false);
  });

  test('con credenciales correctas guarda la sesión y entra al inventario', async () => {
    simularApi({ 'POST /api/auth/login': { token: 'nuevo-token', usuario: OPERADOR } });
    renderizarEn('/login');
    await userEvent.type(await screen.findByLabelText('Correo'), 'diego@test.mx');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una-contrasena');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('heading', { name: 'Inventario de lotes' })).toBeInTheDocument();
    expect(screen.getByText(OPERADOR.nombre)).toBeInTheDocument();
    expect(localStorage.getItem('finca.token')).toBe('nuevo-token');
  });

  test('muestra el error del servidor cuando la contraseña es incorrecta', async () => {
    simularApi({ 'POST /api/auth/login': () => [{ error: 'Correo o contraseña incorrectos.' }, 401] });
    renderizarEn('/login');
    await userEvent.type(await screen.findByLabelText('Correo'), 'diego@test.mx');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');
  });

  test('el registro pide nombre y contraseña de al menos 8 caracteres', async () => {
    simularApi();
    renderizarEn('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Crear una cuenta' }));
    await userEvent.type(screen.getByLabelText('Correo'), 'nuevo@test.mx');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'corta');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Escribe tu nombre.')).toBeInTheDocument();
    expect(screen.getByText(/al menos 8 caracteres/)).toBeInTheDocument();
  });

  test('cerrar sesión borra el token y regresa al login', async () => {
    simularApi({ 'POST /api/auth/login': { token: 't', usuario: OPERADOR } });
    renderizarEn('/login');
    await userEvent.type(await screen.findByLabelText('Correo'), 'diego@test.mx');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una-contrasena');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Salir' }));
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
    expect(localStorage.getItem('finca.token')).toBeNull();
  });
});
