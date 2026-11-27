import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { lotesApi } from '../api/servicios.js';
import { useSesion } from '../context/SesionContext.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import useRetraso from '../hooks/useRetraso.js';
import useTipoCambio from '../hooks/useTipoCambio.js';
import useTitulo from '../hooks/useTitulo.js';
import TarjetasResumen from '../components/TarjetasResumen.jsx';
import Filtros from '../components/Filtros.jsx';
import TarjetaLote from '../components/TarjetaLote.jsx';
import Paginacion from '../components/Paginacion.jsx';
import EstadoVacio from '../components/EstadoVacio.jsx';
import DialogoLote from '../components/DialogoLote.jsx';
import DialogoConfirmar from '../components/DialogoConfirmar.jsx';
import { LOTES_POR_PAGINA } from '../utils/catalogos.js';

const LOTES_DE_CARGA = 6;

// Lee los filtros de la URL, con valores por defecto
const leerFiltros = (parametros) => ({
  buscar: parametros.get('buscar') ?? '',
  variedad: parametros.get('variedad') ?? '',
  estado: parametros.get('estado') ?? '',
  orden: parametros.get('orden') ?? 'recientes',
  pagina: Math.max(Number(parametros.get('pagina')) || 1, 1),
});

export default function Inventario() {
  useTitulo('Inventario de lotes');
  const { usuario, esAdmin } = useSesion();
  const { avisar } = useAvisos();
  const tipoCambio = useTipoCambio();

  const [parametros, setParametros] = useSearchParams();
  const filtros = leerFiltros(parametros);
  const [texto, setTexto] = useState(filtros.buscar);
  const textoRetrasado = useRetraso(texto.trim(), 300);

  const [listado, setListado] = useState({ lotes: [], total: 0, paginas: 1, cargando: true, error: '' });
  const [resumen, setResumen] = useState(null);
  const [version, setVersion] = useState(0); // sube tras cada cambio para volver a consultar

  const [loteEnEdicion, setLoteEnEdicion] = useState(null);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [loteAEliminar, setLoteAEliminar] = useState(null);

  // Cambia uno o más filtros en la URL; cualquier filtro nuevo regresa a la página 1
  const cambiarFiltros = useCallback((cambios) => {
    setParametros((actuales) => {
      const nuevos = new URLSearchParams(actuales);
      if (!('pagina' in cambios)) nuevos.delete('pagina');
      Object.entries(cambios).forEach(([clave, valor]) => {
        const esPorDefecto = !valor || (clave === 'orden' && valor === 'recientes') || (clave === 'pagina' && valor === 1);
        if (esPorDefecto) nuevos.delete(clave);
        else nuevos.set(clave, valor);
      });
      return nuevos;
    }, { replace: !('pagina' in cambios) });
  }, [setParametros]);

  // La búsqueda pasa a la URL solo cuando se deja de escribir
  useEffect(() => {
    if (textoRetrasado !== filtros.buscar) cambiarFiltros({ buscar: textoRetrasado });
  }, [textoRetrasado]); // eslint-disable-line react-hooks/exhaustive-deps

  const { buscar, variedad, estado, orden, pagina } = filtros;

  useEffect(() => {
    // Si llegan respuestas en desorden al cambiar filtros rápido, solo cuenta la última
    let vigente = true;
    setListado((previo) => ({ ...previo, cargando: true, error: '' }));
    lotesApi.listar({ buscar, variedad, estado, orden, pagina, limite: LOTES_POR_PAGINA })
      .then((datos) => {
        if (!vigente) return;
        // Al borrar el último lote de la última página, se regresa a la anterior
        if (!datos.lotes.length && pagina > 1) {
          cambiarFiltros({ pagina: pagina - 1 });
          return;
        }
        setListado({ ...datos, cargando: false, error: '' });
      })
      .catch((err) => vigente && setListado({ lotes: [], total: 0, paginas: 1, cargando: false, error: err.message }));
    return () => {
      vigente = false;
    };
  }, [buscar, variedad, estado, orden, pagina, version, cambiarFiltros]);

  useEffect(() => {
    lotesApi.resumen().then(setResumen).catch(() => setResumen(null));
  }, [version]);

  const abrirNuevo = () => {
    setLoteEnEdicion(null);
    setDialogoAbierto(true);
  };
  const abrirEdicion = (lote) => {
    setLoteEnEdicion(lote);
    setDialogoAbierto(true);
  };

  const alGuardar = (lote, editado) => {
    setDialogoAbierto(false);
    avisar(editado ? `Lote ${lote.codigo} actualizado.` : `Lote ${lote.codigo} registrado.`);
    setVersion((v) => v + 1);
  };

  const eliminar = async () => {
    try {
      await lotesApi.eliminar(loteAEliminar._id);
      avisar(`Lote ${loteAEliminar.codigo} eliminado.`);
      setVersion((v) => v + 1);
    } catch (err) {
      avisar(err.message, { error: true });
    }
    setLoteAEliminar(null);
  };

  const hayFiltros = buscar || variedad || estado;
  let textoRol = 'Estás viendo el inventario en modo consulta. Inicia sesión para hacer cambios.';
  if (usuario) {
    textoRol = esAdmin
      ? 'Puedes registrar, editar y eliminar lotes.'
      : 'Puedes registrar y editar lotes. Solo administración puede eliminarlos.';
  }

  let contenido;
  if (listado.cargando && !listado.lotes.length) {
    contenido = Array.from({ length: LOTES_DE_CARGA }, (_, i) => <div className="lote-cargando" key={i} />);
  } else if (listado.error) {
    contenido = (
      <EstadoVacio titulo="No se pudo cargar el inventario" texto={listado.error} accion="Reintentar" alAccionar={() => setVersion((v) => v + 1)} />
    );
  } else if (!listado.lotes.length) {
    contenido = hayFiltros
      ? <EstadoVacio titulo="Ningún lote coincide" texto="Prueba con otra búsqueda o quita los filtros." />
      : <EstadoVacio titulo="Aún no hay lotes" texto="Cuando se registre el primer lote aparecerá aquí." />;
  } else {
    contenido = listado.lotes.map((lote) => (
      <TarjetaLote
        key={lote._id}
        lote={lote}
        puedeEditar={Boolean(usuario)}
        puedeEliminar={esAdmin}
        alEditar={abrirEdicion}
        alEliminar={setLoteAEliminar}
      />
    ));
  }

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Inventario de lotes</h1>
          <p className="encabezado-texto">{textoRol}</p>
        </div>
        {usuario && (
          <button className="boton boton-primario" id="nuevo-lote" type="button" onClick={abrirNuevo}>
            <span aria-hidden="true">+</span> Nuevo lote
          </button>
        )}
      </div>

      <TarjetasResumen resumen={resumen} tipoCambio={tipoCambio} />

      <section aria-label="Lista de lotes">
        <Filtros
          texto={texto}
          alEscribir={setTexto}
          variedad={variedad}
          estado={estado}
          orden={orden}
          alCambiar={(clave, valor) => cambiarFiltros({ [clave]: valor })}
        />

        <p className="conteo" aria-live="polite">
          {!listado.cargando && !listado.error && (listado.total === 1 ? '1 lote' : `${listado.total} lotes`)}
        </p>

        <div className="lista" aria-busy={listado.cargando}>{contenido}</div>

        <Paginacion pagina={pagina} paginas={listado.paginas} alCambiar={(nueva) => cambiarFiltros({ pagina: nueva })} />
      </section>

      <DialogoLote abierto={dialogoAbierto} lote={loteEnEdicion} alCerrar={() => setDialogoAbierto(false)} alGuardar={alGuardar} />

      <DialogoConfirmar
        abierto={Boolean(loteAEliminar)}
        titulo="¿Eliminar este lote?"
        texto={loteAEliminar ? `El lote ${loteAEliminar.codigo} de la parcela ${loteAEliminar.parcela} se borrará de forma definitiva.` : ''}
        accion="Eliminar lote"
        alConfirmar={eliminar}
        alCerrar={() => setLoteAEliminar(null)}
      />
    </>
  );
}
