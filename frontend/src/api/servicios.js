import { pedir } from './cliente.js';

// Quita los parámetros vacíos para no mandar ?buscar=&estado=
const consulta = (parametros = {}) => {
  const limpios = Object.entries(parametros).filter(([, valor]) => valor !== '' && valor !== undefined && valor !== null);
  return limpios.length ? `?${new URLSearchParams(limpios)}` : '';
};

export const authApi = {
  login: (datos) => pedir('/auth/login', { metodo: 'POST', cuerpo: datos }),
  registro: (datos) => pedir('/auth/registro', { metodo: 'POST', cuerpo: datos }),
  perfil: () => pedir('/auth/perfil'),
};

export const lotesApi = {
  listar: (parametros) => pedir(`/lotes${consulta(parametros)}`),
  resumen: () => pedir('/lotes/resumen'),
  obtener: (id) => pedir(`/lotes/${id}`),
  crear: (lote) => pedir('/lotes', { metodo: 'POST', cuerpo: lote }),
  actualizar: (id, lote) => pedir(`/lotes/${id}`, { metodo: 'PUT', cuerpo: lote }),
  eliminar: (id) => pedir(`/lotes/${id}`, { metodo: 'DELETE' }),
};

export const usuariosApi = {
  listar: (parametros) => pedir(`/usuarios${consulta(parametros)}`),
  cambiarRol: (id, rol) => pedir(`/usuarios/${id}/rol`, { metodo: 'PATCH', cuerpo: { rol } }),
  eliminar: (id) => pedir(`/usuarios/${id}`, { metodo: 'DELETE' }),
};

export const tipoCambioApi = {
  consultar: () => pedir('/tipo-cambio'),
};
