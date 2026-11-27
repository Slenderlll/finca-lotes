const formatoKilos = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const formatoPuntaje = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const formatoFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'UTC' });
const formatosDinero = new Map();

export const numero = (valor) => formatoKilos.format(valor);

export const kilos = (valor) => `${formatoKilos.format(valor)} kg`;

export const puntaje = (valor) => (valor === undefined || valor === null ? 'Sin catar' : formatoPuntaje.format(valor));

// Las fechas se guardan a medianoche UTC; mostrarlas en UTC evita que salgan un día antes
export const fecha = (valor) => formatoFecha.format(new Date(valor));

// El yen no usa decimales; el resto, dos (o ninguno si se pide un total redondo)
export const dinero = (valor, moneda = 'MXN', { redondo = false } = {}) => {
  const decimales = moneda === 'JPY' || redondo ? 0 : 2;
  const clave = `${moneda}-${decimales}`;
  if (!formatosDinero.has(clave)) {
    formatosDinero.set(clave, new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: moneda, minimumFractionDigits: decimales, maximumFractionDigits: decimales,
    }));
  }
  return formatosDinero.get(clave).format(valor);
};

// Convierte pesos a otra moneda con la tasa "1 MXN = tasa moneda"
export const convertir = (pesos, tasa) => pesos * tasa;

// Tasa con suficientes decimales para que se lea (0.0513, 8.18)
export const tasa = (valor) => new Intl.NumberFormat('es-MX', { maximumSignificantDigits: 4 }).format(valor);
