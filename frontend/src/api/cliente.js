// Comunicación con la API y almacenamiento de la sesión en el navegador.
// El frontend se publica en el mismo origen que la API, así que basta la ruta relativa.
const URL_API = '/api';
const CLAVE_TOKEN = 'finca.token';
const CLAVE_USUARIO = 'finca.usuario';

// localStorage puede no existir o lanzar error (modo privado, sitio bloqueado)
export const almacen = {
  leer() {
    try {
      const token = localStorage.getItem(CLAVE_TOKEN);
      const usuario = JSON.parse(localStorage.getItem(CLAVE_USUARIO));
      return token && usuario ? { token, usuario } : null;
    } catch {
      return null;
    }
  },
  guardar({ token, usuario }) {
    try {
      localStorage.setItem(CLAVE_TOKEN, token);
      localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    } catch {
      // Sin almacenamiento la sesión dura lo que dure la pestaña
    }
  },
  borrar() {
    try {
      localStorage.removeItem(CLAVE_TOKEN);
      localStorage.removeItem(CLAVE_USUARIO);
    } catch {
      // Nada que borrar
    }
  },
  token() {
    return this.leer()?.token ?? null;
  },
};

// Error de la API con su código HTTP y, si los hay, los errores por campo
export class ErrorApi extends Error {
  constructor(status, mensaje, detalles = []) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.status = status;
    this.detalles = detalles;
  }
}

// El proveedor de sesión registra aquí qué hacer cuando el servidor rechaza el token
let alRechazarToken = () => {};
export const cuandoSeRechaceElToken = (funcion) => {
  alRechazarToken = funcion;
};

export const pedir = async (ruta, { metodo = 'GET', cuerpo } = {}) => {
  const token = almacen.token();
  const encabezados = { Accept: 'application/json' };
  if (cuerpo) encabezados['Content-Type'] = 'application/json';
  if (token) encabezados.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${URL_API}${ruta}`, {
      method: metodo,
      headers: encabezados,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
  }

  if (respuesta.status === 204) return null;

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    // Un 401 con token significa que la sesión venció o la cuenta ya no existe.
    // Sin token es otra cosa (por ejemplo, contraseña incorrecta en el login).
    if (respuesta.status === 401 && token) alRechazarToken();
    throw new ErrorApi(respuesta.status, datos.error || 'Ocurrió un error inesperado.', datos.detalles);
  }
  return datos;
};
