import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import App from '../App.jsx';

export const ADMIN = { id: 'a1', nombre: 'Laura Méndez', correo: 'laura@test.mx', rol: 'admin' };
export const OPERADOR = { id: 'o1', nombre: 'Diego Ramírez', correo: 'diego@test.mx', rol: 'operador' };

export const LOTES = [
  {
    _id: 'l1', codigo: 'MN-2026-001', parcela: 'La Neblina', variedad: 'Geisha', proceso: 'Lavado', estado: 'En bodega',
    kilos: 320, precioKg: 780, puntaje: 89.5, fechaCosecha: '2026-02-12T00:00:00.000Z', notas: 'Jazmín y bergamota.',
  },
  {
    _id: 'l2', codigo: 'MN-2026-004', parcela: 'Agua Clara', variedad: 'Marsellesa', proceso: 'Natural', estado: 'Vendido',
    kilos: 900, precioKg: 310, puntaje: 85, fechaCosecha: '2026-01-15T00:00:00.000Z', notas: '<img src=x onerror=alert(1)>',
  },
];

export const TIPO_CAMBIO = {
  base: 'MXN', fecha: '2026-11-27', tasas: { USD: 0.05, EUR: 0.046, JPY: 8 }, fuente: 'Frankfurter', desactualizado: false,
};

const json = (cuerpo, status = 200) => new Response(status === 204 ? null : JSON.stringify(cuerpo), {
  status, headers: { 'Content-Type': 'application/json' },
});

// Simula la API: cada ruta responde lo indicado en "respuestas" o un valor por defecto.
// Un valor que sea función recibe (url, opciones) y devuelve [cuerpo, status].
export const simularApi = (respuestas = {}) => {
  const porDefecto = {
    'GET /api/lotes': { lotes: LOTES, total: LOTES.length, pagina: 1, paginas: 1, limite: 9 },
    'GET /api/lotes/resumen': { lotes: 2, kilosDisponibles: 320, valorDisponible: 249600, puntajePromedio: 87.25 },
    'GET /api/tipo-cambio': TIPO_CAMBIO,
    // El servidor confirma la sesión guardada tal cual
    'GET /api/auth/perfil': () => [{ usuario: JSON.parse(localStorage.getItem('finca.usuario')) }, 200],
  };
  const tabla = { ...porDefecto, ...respuestas };

  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opciones = {}) => {
    const ruta = new URL(url, 'http://localhost').pathname;
    const clave = `${opciones.method ?? 'GET'} ${ruta}`;
    const respuesta = tabla[clave];
    if (respuesta === undefined) return json({ error: `Sin simulación para ${clave}` }, 404);
    if (respuesta instanceof Error) throw respuesta;
    if (typeof respuesta === 'function') {
      const [cuerpo, status] = respuesta(url, opciones);
      return json(cuerpo, status);
    }
    return json(respuesta);
  });
};

// Guarda una sesión como si el usuario ya hubiera entrado
export const conSesion = (usuario) => {
  localStorage.setItem('finca.token', 'token-de-prueba');
  localStorage.setItem('finca.usuario', JSON.stringify(usuario));
};

export const renderizarEn = (ruta) => render(
  <MemoryRouter initialEntries={[ruta]}>
    <App />
  </MemoryRouter>,
);
