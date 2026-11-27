// Mismos catálogos que valida el backend (backend/src/models/Lote.js)
export const VARIEDADES = ['Typica', 'Bourbon', 'Geisha', 'Caturra', 'Marsellesa'];
export const PROCESOS = ['Lavado', 'Honey', 'Natural'];
export const ESTADOS = ['En secado', 'En bodega', 'Vendido'];

export const ORDENES = [
  { valor: 'recientes', texto: 'Cosecha más reciente' },
  { valor: 'precio', texto: 'Mayor precio por kilo' },
  { valor: 'puntaje', texto: 'Mejor puntaje' },
  { valor: 'kilos', texto: 'Más kilos' },
];

// Monedas de los mercados de exportación de la finca
export const MONEDAS = [
  { codigo: 'USD', nombre: 'Dólar estadounidense', mercado: 'Estados Unidos' },
  { codigo: 'EUR', nombre: 'Euro', mercado: 'Europa' },
  { codigo: 'JPY', nombre: 'Yen japonés', mercado: 'Japón' },
];

export const NOMBRE_ROL = { admin: 'Administración', operador: 'Operación' };

export const LOTES_POR_PAGINA = 9;
