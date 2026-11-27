import { useEffect, useState } from 'react';
import { usuariosApi } from '../api/servicios.js';
import { useSesion } from '../context/SesionContext.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import useRetraso from '../hooks/useRetraso.js';
import useTitulo from '../hooks/useTitulo.js';
import DialogoConfirmar from '../components/DialogoConfirmar.jsx';
import EstadoVacio from '../components/EstadoVacio.jsx';
import { NOMBRE_ROL } from '../utils/catalogos.js';
import * as formato from '../utils/formato.js';

// Administración de cuentas (solo admin): cambiar el rol y eliminar cuentas
export default function Usuarios() {
  useTitulo('Usuarios');
  const { usuario: yo } = useSesion();
  const { avisar } = useAvisos();

  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState('');
  const buscar = useRetraso(texto.trim(), 300);
  const [estado, setEstado] = useState({ usuarios: [], cargando: true, error: '' });
  const [version, setVersion] = useState(0);
  const [aEliminar, setAEliminar] = useState(null);

  useEffect(() => {
    let vigente = true;
    usuariosApi.listar({ buscar, rol })
      .then(({ usuarios }) => vigente && setEstado({ usuarios, cargando: false, error: '' }))
      .catch((err) => vigente && setEstado({ usuarios: [], cargando: false, error: err.message }));
    return () => {
      vigente = false;
    };
  }, [buscar, rol, version]);

  const cambiarRol = async (usuario, nuevoRol) => {
    try {
      await usuariosApi.cambiarRol(usuario.id, nuevoRol);
      avisar(`${usuario.nombre} ahora es de ${NOMBRE_ROL[nuevoRol].toLowerCase()}.`);
    } catch (err) {
      avisar(err.message, { error: true });
    }
    setVersion((v) => v + 1);
  };

  const eliminar = async () => {
    try {
      await usuariosApi.eliminar(aEliminar.id);
      avisar(`Se eliminó la cuenta de ${aEliminar.nombre}.`);
      setVersion((v) => v + 1);
    } catch (err) {
      avisar(err.message, { error: true });
    }
    setAEliminar(null);
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Usuarios</h1>
          <p className="encabezado-texto">
            Las cuentas nuevas son de operación. Aquí puedes darles el rol de administración o eliminarlas.
          </p>
        </div>
      </div>

      <form className="filtros" role="search" onSubmit={(evento) => evento.preventDefault()}>
        <div className="filtro-buscar">
          <label htmlFor="buscar-usuario">Buscar</label>
          <input id="buscar-usuario" type="search" placeholder="Nombre o correo" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div>
          <label htmlFor="filtro-rol">Rol</label>
          <select id="filtro-rol" value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="">Todos</option>
            <option value="admin">Administración</option>
            <option value="operador">Operación</option>
          </select>
        </div>
      </form>

      {estado.error && (
        <EstadoVacio titulo="No se pudieron cargar los usuarios" texto={estado.error} accion="Reintentar" alAccionar={() => setVersion((v) => v + 1)} />
      )}
      {!estado.error && !estado.cargando && !estado.usuarios.length && (
        <EstadoVacio titulo="Ninguna cuenta coincide" texto="Prueba con otra búsqueda." />
      )}

      {estado.usuarios.length > 0 && (
        <div className="tabla-contenedor">
          <table className="tabla tabla-usuarios">
            <caption className="conteo">{estado.usuarios.length === 1 ? '1 cuenta' : `${estado.usuarios.length} cuentas`}</caption>
            <thead>
              <tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Alta</th><th scope="col">Rol</th><th scope="col"><span className="solo-lector">Acciones</span></th></tr>
            </thead>
            <tbody>
              {estado.usuarios.map((usuario) => {
                const soyYo = usuario.id === yo.id;
                return (
                  <tr key={usuario.id}>
                    <th scope="row">{usuario.nombre}{soyYo && <span className="etiqueta etiqueta-en-bodega etiqueta-tu">Tú</span>}</th>
                    <td className="celda-correo">{usuario.correo}</td>
                    <td>{formato.fecha(usuario.creadoEn)}</td>
                    <td>
                      <label className="solo-lector" htmlFor={`rol-${usuario.id}`}>Rol de {usuario.nombre}</label>
                      <select
                        id={`rol-${usuario.id}`}
                        value={usuario.rol}
                        disabled={soyYo}
                        title={soyYo ? 'No puedes cambiar tu propio rol' : undefined}
                        onChange={(e) => cambiarRol(usuario, e.target.value)}
                      >
                        <option value="operador">Operación</option>
                        <option value="admin">Administración</option>
                      </select>
                    </td>
                    <td>
                      {!soyYo && (
                        <button className="boton boton-secundario boton-eliminar" type="button" onClick={() => setAEliminar(usuario)} aria-label={`Eliminar la cuenta de ${usuario.nombre}`}>
                          Eliminar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <DialogoConfirmar
        abierto={Boolean(aEliminar)}
        titulo="¿Eliminar esta cuenta?"
        texto={aEliminar ? `${aEliminar.nombre} (${aEliminar.correo}) ya no podrá iniciar sesión. Los lotes que registró se conservan.` : ''}
        accion="Eliminar cuenta"
        alConfirmar={eliminar}
        alCerrar={() => setAEliminar(null)}
      />
    </>
  );
}
