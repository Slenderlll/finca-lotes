import { describe, expect, test } from 'vitest';
import * as formato from '../utils/formato.js';

// Intl usa un espacio duro entre número y moneda; se normaliza para comparar
const limpio = (texto) => texto.replace(/\s/g, ' ');

describe('formato', () => {
  test('dinero respeta los decimales de cada moneda', () => {
    expect(limpio(formato.dinero(1234.5))).toBe('$1,234.50');
    expect(limpio(formato.dinero(1234.5, 'MXN', { redondo: true }))).toBe('$1,235');
    expect(limpio(formato.dinero(19.5, 'USD'))).toBe('USD 19.50');
    expect(limpio(formato.dinero(2040904.4, 'JPY'))).toBe('JPY 2,040,904');
  });

  test('convertir multiplica los pesos por la tasa', () => {
    expect(formato.convertir(1000, 0.05)).toBe(50);
  });

  test('las fechas se muestran en UTC para no correrse un día', () => {
    expect(formato.fecha('2026-02-12T00:00:00.000Z')).toMatch(/12 feb 2026/);
  });

  test('un lote sin catación se marca como tal', () => {
    expect(formato.puntaje(undefined)).toBe('Sin catar');
    expect(formato.puntaje(89.5)).toBe('89.5');
  });
});
