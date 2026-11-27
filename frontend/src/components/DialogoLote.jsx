import { useState } from 'react';
import Campo from './Campo.jsx';
import Dialogo from './Dialogo.jsx';
import { lotesApi } from '../api/servicios.js';
import { ESTADOS, PROCESOS, VARIEDADES } from '../utils/catalogos.js';

const VACIO = {
  codigo: '', parcela: '', variedad: '', proceso: '', estado: 'En secado',
  fechaCosecha: '', kilos: '', precioKg: '', puntaje: '', notas: '',
};

const desdeLote = (lote) => (lote ? {
  ...VACIO,
  ...Object.fromEntries(Object.keys(VACIO).map((campo) => [campo, lote[campo] ?? ''])),
  fechaCosecha: lote.fechaCosecha.slice(0, 10),
} : VACIO);

// Sin puntaje, el lote queda "sin catar"; el resto de los campos va tal cual y lo valida el servidor
const aCuerpo = ({ puntaje, ...datos }) => (puntaje === '' ? datos : { ...datos, puntaje });

// Formulario para crear (lote = null) o editar un lote
function FormularioLote({ lote, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState(() => desdeLote(lote));
  const [errores, setErrores] = useState({});
  const [avisoGeneral, setAvisoGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cambiar = ({ target }) => {
    setDatos((previos) => ({ ...previos, [target.name]: target.value }));
    setErrores((previos) => ({ ...previos, [target.name]: undefined }));
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setErrores({});
    setAvisoGeneral('');
    setGuardando(true);
    try {
      const { lote: guardado } = lote
        ? await lotesApi.actualizar(lote._id, aCuerpo(datos))
        : await lotesApi.crear(aCuerpo(datos));
      alGuardar(guardado, Boolean(lote));
    } catch (err) {
      if (err.detalles?.length) {
        setErrores(Object.fromEntries(err.detalles.map(({ campo, mensaje }) => [campo, mensaje])));
        document.getElementById(err.detalles[0].campo)?.focus();
      } else {
        setAvisoGeneral(err.message);
      }
      setGuardando(false);
    }
  };

  const opciones = (lista) => lista.map((opcion) => <option key={opcion}>{opcion}</option>);

  return (
    <form onSubmit={enviar} noValidate>
      <header className="dialogo-encabezado">
        <h2 id="titulo-lote">{lote ? `Editar lote ${lote.codigo}` : 'Nuevo lote'}</h2>
        <button className="boton-cerrar" type="button" onClick={alCerrar} aria-label="Cerrar">×</button>
      </header>

      {avisoGeneral && <div className="aviso aviso-error" role="alert">{avisoGeneral}</div>}

      <div className="rejilla-campos">
        <Campo nombre="codigo" etiqueta="Código" error={errores.codigo}>
          <input type="text" placeholder="MN-2026-009" autoComplete="off" value={datos.codigo} onChange={cambiar} />
        </Campo>
        <Campo nombre="parcela" etiqueta="Parcela" error={errores.parcela}>
          <input type="text" maxLength={60} autoComplete="off" value={datos.parcela} onChange={cambiar} />
        </Campo>
        <Campo nombre="variedad" etiqueta="Variedad" error={errores.variedad}>
          <select value={datos.variedad} onChange={cambiar}>
            <option value="">Elige una</option>
            {opciones(VARIEDADES)}
          </select>
        </Campo>
        <Campo nombre="proceso" etiqueta="Proceso" error={errores.proceso}>
          <select value={datos.proceso} onChange={cambiar}>
            <option value="">Elige uno</option>
            {opciones(PROCESOS)}
          </select>
        </Campo>
        <Campo nombre="estado" etiqueta="Estado" error={errores.estado}>
          <select value={datos.estado} onChange={cambiar}>{opciones(ESTADOS)}</select>
        </Campo>
        <Campo nombre="fechaCosecha" etiqueta="Fecha de cosecha" error={errores.fechaCosecha}>
          <input type="date" value={datos.fechaCosecha} onChange={cambiar} />
        </Campo>
        <Campo nombre="kilos" etiqueta="Kilos" error={errores.kilos}>
          <input type="number" min="0" step="any" inputMode="decimal" value={datos.kilos} onChange={cambiar} />
        </Campo>
        <Campo nombre="precioKg" etiqueta="Precio por kilo (MXN)" error={errores.precioKg}>
          <input type="number" min="0" step="any" inputMode="decimal" value={datos.precioKg} onChange={cambiar} />
        </Campo>
        <Campo nombre="puntaje" etiqueta="Puntaje de catación" error={errores.puntaje} opcional>
          <input type="number" min="0" max="100" step="0.25" inputMode="decimal" value={datos.puntaje} onChange={cambiar} />
        </Campo>
        <Campo nombre="notas" etiqueta="Notas" error={errores.notas} opcional ancho>
          <textarea rows={2} maxLength={300} value={datos.notas} onChange={cambiar} />
        </Campo>
      </div>

      <footer className="dialogo-pie">
        <button className="boton boton-secundario" type="button" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-primario" type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar lote'}
        </button>
      </footer>
    </form>
  );
}

export default function DialogoLote({ abierto, lote, alCerrar, alGuardar }) {
  return (
    <Dialogo abierto={abierto} alCerrar={alCerrar} idTitulo="titulo-lote">
      {/* key: al abrir otro lote, el formulario empieza de cero */}
      <FormularioLote key={lote?._id ?? 'nuevo'} lote={lote} alCerrar={alCerrar} alGuardar={alGuardar} />
    </Dialogo>
  );
}
