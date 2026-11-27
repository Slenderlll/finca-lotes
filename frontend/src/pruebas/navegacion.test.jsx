import { describe, expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN, OPERADOR, conSesion, renderizarEn, simularApi } from './utilidades.jsx';

// Rutas protegidas y menú según el rol (React Router + estado de autenticación)
describe('navegación y rutas protegidas', () => {
  test('sin sesión, /cotizador manda al inicio de sesión', async () => {
    simularApi();
    renderizarEn('/cotizador');
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
  });

  test('un operador no puede entrar a /usuarios ni ve el enlace en el menú', async () => {
    simularApi();
    conSesion(OPERADOR);
    renderizarEn('/usuarios');
    expect(await screen.findByText('No tienes permiso para ver esta sección')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cotizador' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument();
  });

  test('el admin ve la administración de usuarios', async () => {
    simularApi({ 'GET /api/usuarios': { usuarios: [{ ...ADMIN, creadoEn: '2026-11-01' }, { ...OPERADOR, creadoEn: '2026-11-02' }] } });
    conSesion(ADMIN);
    renderizarEn('/usuarios');
    expect(await screen.findByRole('heading', { name: 'Usuarios' })).toBeInTheDocument();
    expect(await screen.findByText('diego@test.mx')).toBeInTheDocument();
    // No puede cambiar su propio rol
    expect(screen.getByLabelText(`Rol de ${ADMIN.nombre}`)).toBeDisabled();
    expect(screen.getByLabelText(`Rol de ${OPERADOR.nombre}`)).toBeEnabled();
  });

  test('una ruta inexistente muestra la página 404', async () => {
    simularApi();
    renderizarEn('/no-existe');
    expect(await screen.findByText('Esta página no existe')).toBeInTheDocument();
  });

  // Regresión encontrada con la prueba de punta a punta: al salir desde una página protegida,
  // la siguiente cuenta que entraba era enviada a esa página
  test('quien sale desde /cotizador no deja esa página como destino al siguiente que entra', async () => {
    simularApi({ 'POST /api/auth/login': { token: 't2', usuario: ADMIN } });
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    await userEvent.click(await screen.findByRole('button', { name: 'Salir' }));

    await userEvent.type(await screen.findByLabelText('Correo'), ADMIN.correo);
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una-contrasena');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Inventario de lotes' })).toBeInTheDocument();
  });

  test('si la sesión vence en una página protegida, se explica y después se regresa a ella', async () => {
    let vencida = false;
    simularApi({
      'GET /api/auth/perfil': () => (vencida ? [{ error: 'expiró' }, 401] : [{ usuario: OPERADOR }, 200]),
      'GET /api/lotes': () => (vencida ? [{ error: 'expiró' }, 401] : [{ lotes: [], total: 0, pagina: 1, paginas: 1 }, 200]),
      'POST /api/auth/login': { token: 't3', usuario: OPERADOR },
    });
    conSesion(OPERADOR);
    vencida = true;
    renderizarEn('/cotizador');

    expect(await screen.findByText('Tu sesión expiró. Inicia sesión de nuevo.')).toBeInTheDocument();
    vencida = false;
    await userEvent.type(screen.getByLabelText('Correo'), OPERADOR.correo);
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una-contrasena');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Cotizador de exportación' })).toBeInTheDocument();
  });

  test('si el servidor rechaza la sesión guardada, se cierra y se explica por qué', async () => {
    simularApi({ 'GET /api/auth/perfil': () => [{ error: 'Tu sesión expiró.' }, 401] });
    conSesion(OPERADOR);
    renderizarEn('/');
    expect(await screen.findByText('Tu sesión expiró. Inicia sesión de nuevo.')).toBeInTheDocument();
    expect(localStorage.getItem('finca.token')).toBeNull();
  });
});
