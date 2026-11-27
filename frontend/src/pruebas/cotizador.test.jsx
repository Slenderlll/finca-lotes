import { describe, expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OPERADOR, conSesion, renderizarEn, simularApi } from './utilidades.jsx';

describe('cotizador con tipo de cambio', () => {
  test('solo ofrece lotes que no se han vendido', async () => {
    simularApi();
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    const lote = await screen.findByLabelText('Lote');
    expect(await screen.findByRole('option', { name: /MN-2026-001/ })).toBeInTheDocument();
    expect(lote).not.toHaveTextContent('MN-2026-004');
  });

  test('calcula el total en la moneda del comprador', async () => {
    simularApi();
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    await screen.findByRole('option', { name: /MN-2026-001/ });

    await userEvent.selectOptions(screen.getByLabelText('Lote'), 'l1');
    const kilos = screen.getByLabelText('Kilos a vender');
    await userEvent.clear(kilos);
    await userEvent.type(kilos, '100');
    await userEvent.selectOptions(screen.getByLabelText('Moneda del comprador'), 'EUR');

    // 100 kg × 780 MXN = 78,000 MXN; × 0.046 = 3,588 EUR
    expect(await screen.findByText(/3,588\.00/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Precio para Europa' })).toBeInTheDocument();
  });

  test('no deja cotizar más kilos de los que tiene el lote', async () => {
    simularApi();
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    await screen.findByRole('option', { name: /MN-2026-001/ });
    await userEvent.selectOptions(screen.getByLabelText('Lote'), 'l1');
    const kilos = screen.getByLabelText('Kilos a vender');
    await userEvent.clear(kilos);
    await userEvent.type(kilos, '5000');
    expect(screen.getByText(/solo tiene 320 kg disponibles/)).toBeInTheDocument();
  });

  test('si la API externa no responde, lo explica y permite reintentar', async () => {
    simularApi({ 'GET /api/tipo-cambio': () => [{ error: 'El servicio de tipo de cambio tardó demasiado en responder.' }, 504] });
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    expect(await screen.findByText('El servicio de tipo de cambio tardó demasiado en responder.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('avisa cuando las tasas son las últimas conocidas', async () => {
    simularApi({ 'GET /api/tipo-cambio': { base: 'MXN', fecha: '2026-11-26', tasas: { USD: 0.05, EUR: 0.046, JPY: 8 }, fuente: 'Frankfurter', desactualizado: true } });
    conSesion(OPERADOR);
    renderizarEn('/cotizador');
    expect(await screen.findByText(/se muestran las últimas tasas conocidas/)).toBeInTheDocument();
  });
});
